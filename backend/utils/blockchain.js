const crypto = require('crypto');
const Block = require('../models/Block');
const PendingBlock = require('../models/PendingBlock');

let chain = [];
let pendingVotes = [];

function calculateHash(index, prevHash, timestamp, txType, txData, nonce) {
  const payload = `${index}${prevHash}${timestamp}${txType}${JSON.stringify(txData)}${nonce}`;
  return crypto.createHash('sha256').update(payload).digest('hex');
}

function proofOfWork(index, prevHash, timestamp, txType, txData, difficulty = 3) {
  let nonce = 0;
  const target = '0'.repeat(difficulty);
  let hash = calculateHash(index, prevHash, timestamp, txType, txData, nonce);
  while (!hash.startsWith(target)) {
    nonce++;
    hash = calculateHash(index, prevHash, timestamp, txType, txData, nonce);
  }
  return { nonce, hash };
}

async function createGenesisBlock() {
  const timestamp = new Date().toISOString();
  const txData = { message: 'Genesis Block - SecureVote Blockchain Initialized' };
  const { nonce, hash } = proofOfWork(0, '0', timestamp, 'genesis', txData);
  const genesis = { index: 0, prevHash: '0', txType: 'genesis', txData, nonce, hash, timestamp };
  chain.push(genesis);
  await Block.create(genesis);
  return genesis;
}

async function initBlockchain() {
  const stored = await Block.find().sort({ index: 1 }).lean();
  if (stored.length) {
    chain = stored.map(b => ({
      index: b.index, prevHash: b.prevHash, txType: b.txType,
      txData: b.txData, nonce: b.nonce, hash: b.hash, timestamp: b.timestamp
    }));
    console.log(`🔗 Blockchain loaded from DB: ${chain.length} finalized block(s)`);
  } else {
    await createGenesisBlock();
    console.log('🔗 Genesis block created');
  }

  // Repair and heal any broken continuity or stale pending blocks
  await repairAndSyncBlockchain();
}

async function repairAndSyncBlockchain() {
  try {
    if (chain.length === 0) return;

    // 1. Check for duplicate indices in finalized Block collection
    const allBlocks = await Block.find().sort({ index: 1 }).lean();
    const seenIndices = new Set();
    const duplicatesToDelete = [];
    const cleanChain = [];

    for (const b of allBlocks) {
      if (seenIndices.has(b.index)) {
        duplicatesToDelete.push(b._id);
      } else {
        seenIndices.add(b.index);
        cleanChain.push({
          index: b.index, prevHash: b.prevHash, txType: b.txType,
          txData: b.txData, nonce: b.nonce, hash: b.hash, timestamp: b.timestamp
        });
      }
    }

    if (duplicatesToDelete.length > 0) {
      await Block.deleteMany({ _id: { $in: duplicatesToDelete } });
      console.log(`🧹 Cleaned up ${duplicatesToDelete.length} duplicate finalized block(s) from DB.`);
    }

    // 2. Validate and restore chain continuity
    chain = cleanChain;
    let chainBroken = false;
    for (let i = 1; i < chain.length; i++) {
      if (chain[i].index !== i || chain[i].prevHash !== chain[i - 1].hash) {
        chainBroken = true;
        break;
      }
    }

    if (chainBroken) {
      console.log('⚠️ Blockchain continuity mismatch detected, reconstructing clean chain hashes...');
      for (let i = 1; i < chain.length; i++) {
        chain[i].index = i;
        chain[i].prevHash = chain[i - 1].hash;
        const { nonce, hash } = proofOfWork(
          chain[i].index,
          chain[i].prevHash,
          chain[i].timestamp,
          chain[i].txType,
          chain[i].txData
        );
        chain[i].nonce = nonce;
        chain[i].hash = hash;
        await Block.findOneAndUpdate(
          { index: i },
          { prevHash: chain[i].prevHash, nonce, hash }
        );
      }
      console.log('✅ Blockchain continuity successfully healed.');
    }

    // 3. Collect all vote hashes already safely inside finalized blocks
    const finalizedVoteHashes = new Set();
    for (const b of chain) {
      if (b.txType === 'vote_batch' && Array.isArray(b.txData?.votes)) {
        for (const v of b.txData.votes) {
          if (v.voteHash) finalizedVoteHashes.add(v.voteHash);
        }
      }
    }

    // 4. Inspect Pending Blocks: heal stale or duplicate pending blocks
    const currentLast = chain[chain.length - 1];
    const pendingBlocks = await PendingBlock.find({ status: 'pending_signatures' }).sort({ createdAt: 1 });

    const validPendingBlocks = [];
    for (const pb of pendingBlocks) {
      // If pending block index is <= currentLast.index, or another valid pending block is already ahead of it:
      if (pb.index <= currentLast.index || validPendingBlocks.length > 0) {
        // Recover any unfinalized votes into pendingVotes mempool
        if (Array.isArray(pb.txData?.votes)) {
          for (const v of pb.txData.votes) {
            if (v.voteHash && !finalizedVoteHashes.has(v.voteHash)) {
              if (!pendingVotes.some(pv => pv.voteHash === v.voteHash)) {
                pendingVotes.push({ ...v, addedAt: new Date().toISOString() });
              }
            }
          }
        }
        await PendingBlock.deleteOne({ _id: pb._id });
        console.log(`🧹 Removed orphaned/stale pending block #${pb.index} and recovered unrecorded votes.`);
      } else {
        // Ensure this single active pending block aligns with currentLast
        if (pb.prevHash !== currentLast.hash || pb.index !== currentLast.index + 1) {
          pb.index = currentLast.index + 1;
          pb.prevHash = currentLast.hash;
          const { nonce, hash } = proofOfWork(pb.index, pb.prevHash, pb.timestamp, pb.txType, pb.txData);
          pb.nonce = nonce;
          pb.hash = hash;
          pb.signatures = [];
          await pb.save();
          await autoSignPendingBlock(pb);
        }
        validPendingBlocks.push(pb);
      }
    }

    // 5. If votes exist in mempool and no pending block is currently awaiting signatures, propose one!
    if (pendingVotes.length > 0 && validPendingBlocks.length === 0) {
      await autoProposeAndAdminSign();
    }
  } catch (err) {
    console.error('Blockchain repair error:', err.message);
  }
}

function addPendingVote(voteData) {
  pendingVotes.push({ ...voteData, addedAt: new Date().toISOString() });
}

async function proposeBlock(requiredSignatures = 2) {
  // If there is already an active pending block awaiting signatures, DO NOT create a conflicting one!
  const activePending = await PendingBlock.findOne({ status: 'pending_signatures' });
  if (activePending) {
    console.log(`⏳ Block #${activePending.index} is already awaiting signatures. Queuing votes in mempool.`);
    return null;
  }

  if (pendingVotes.length === 0) return null;
  const lastBlock = chain[chain.length - 1];
  const index = lastBlock.index + 1;
  const timestamp = new Date().toISOString();
  const txData = { votes: [...pendingVotes] };
  const { nonce, hash } = proofOfWork(index, lastBlock.hash, timestamp, 'vote_batch', txData);

  const pendingBlock = await PendingBlock.create({
    index, prevHash: lastBlock.hash, txType: 'vote_batch', txData, nonce, hash, timestamp,
    requiredSignatures
  });
  pendingVotes = [];
  return pendingBlock;
}

async function getPendingBlocks() {
  return PendingBlock.find({ status: 'pending_signatures' }).sort({ index: 1 }).lean();
}

async function addSignature(pendingBlockId, verifierUser, signatureBase64, privateKeyPem = null) {
  const pendingBlock = await PendingBlock.findById(pendingBlockId);
  if (!pendingBlock || pendingBlock.status !== 'pending_signatures') {
    throw new Error('Pending block not found or already finalized.');
  }

  // If user has no publicKeyPem registered yet, but provided privateKeyPem, derive and store it
  if (!verifierUser.publicKeyPem && privateKeyPem) {
    try {
      const priv = crypto.createPrivateKey(privateKeyPem.trim());
      verifierUser.publicKeyPem = crypto.createPublicKey(priv).export({ type: 'spki', format: 'pem' });
      await verifierUser.save();
    } catch (e) {
      // ignore, validation below will catch invalid key
    }
  }

  if (!verifierUser.publicKeyPem && !privateKeyPem) {
    throw new Error('Your account has no signing key. Generate or load one first.');
  }
  if (pendingBlock.signatures.some(s => String(s.verifier) === String(verifierUser._id))) {
    throw new Error('You have already signed this block.');
  }

  let isValid = false;
  if (verifierUser.publicKeyPem) {
    try {
      isValid = crypto.verify(
        'RSA-SHA256',
        Buffer.from(pendingBlock.hash),
        { key: verifierUser.publicKeyPem, padding: crypto.constants.RSA_PKCS1_PADDING },
        Buffer.from(signatureBase64, 'base64')
      );
    } catch (e) {
      isValid = false;
    }
  }

  // Self-heal: If DB key didn't match (e.g. keypair was refreshed or DB re-seeded),
  // but the private key matches the signature and block hash, update user's publicKeyPem in DB!
  if (!isValid && privateKeyPem) {
    try {
      const priv = crypto.createPrivateKey(privateKeyPem.trim());
      const derivedPub = crypto.createPublicKey(priv).export({ type: 'spki', format: 'pem' });
      const matchesProvided = crypto.verify(
        'RSA-SHA256',
        Buffer.from(pendingBlock.hash),
        { key: derivedPub, padding: crypto.constants.RSA_PKCS1_PADDING },
        Buffer.from(signatureBase64, 'base64')
      );
      if (matchesProvided) {
        verifierUser.publicKeyPem = derivedPub;
        await verifierUser.save();
        isValid = true;
      }
    } catch (e) {
      isValid = false;
    }
  }

  if (!isValid) throw new Error('Signature verification failed - this signature does not match your key or this block.');

  pendingBlock.signatures.push({ verifier: verifierUser._id, verifierUsername: verifierUser.username, signatureBase64 });

  let finalized = false;
  if (pendingBlock.signatures.length >= pendingBlock.requiredSignatures) {
    const lastBlock = chain[chain.length - 1];
    const targetIndex = lastBlock.index + 1;

    const finalBlockData = {
      index: targetIndex,
      prevHash: lastBlock.hash,
      txType: pendingBlock.txType,
      txData: pendingBlock.txData,
      nonce: pendingBlock.nonce,
      hash: pendingBlock.hash,
      timestamp: pendingBlock.timestamp
    };

    // If block index or prevHash needed realignment with latest finalized block:
    if (pendingBlock.index !== targetIndex || pendingBlock.prevHash !== lastBlock.hash) {
      finalBlockData.index = targetIndex;
      finalBlockData.prevHash = lastBlock.hash;
      const { nonce, hash } = proofOfWork(
        finalBlockData.index,
        finalBlockData.prevHash,
        finalBlockData.timestamp,
        finalBlockData.txType,
        finalBlockData.txData
      );
      finalBlockData.nonce = nonce;
      finalBlockData.hash = hash;
    }

    // Persist to MongoDB FIRST to guarantee database integrity
    const existingBlock = await Block.findOne({ index: finalBlockData.index });
    if (existingBlock) {
      await Block.findOneAndUpdate({ index: finalBlockData.index }, finalBlockData);
    } else {
      await Block.create(finalBlockData);
    }

    // Now safely update the in-memory chain (preventing duplicate entries)
    const existingChainIdx = chain.findIndex(b => b.index === finalBlockData.index);
    if (existingChainIdx >= 0) {
      chain[existingChainIdx] = finalBlockData;
    } else {
      chain.push(finalBlockData);
    }

    pendingBlock.status = 'finalized';
    finalized = true;
  }
  await pendingBlock.save();

  // If finalized and more unproposed votes are queued in mempool, automatically propose the next batch!
  if (finalized && pendingVotes.length > 0) {
    setTimeout(async () => {
      try {
        await autoProposeAndAdminSign();
      } catch (err) {
        console.error('Error auto-proposing next block after finalization:', err.message);
      }
    }, 150);
  }

  return { pendingBlock, finalized };
}

function isChainValid() {
  for (let i = 1; i < chain.length; i++) {
    const current = chain[i];
    const prev = chain[i - 1];
    const recalculated = calculateHash(current.index, current.prevHash, current.timestamp, current.txType, current.txData, current.nonce);
    if (recalculated !== current.hash) return false;
    if (current.prevHash !== prev.hash) return false;
  }
  return true;
}

function getStats() {
  let totalVotes = 0;
  const recordedVoteHashes = new Set();

  for (const block of chain) {
    if (block.txType === 'vote_batch' && block.txData && Array.isArray(block.txData.votes)) {
      for (const tx of block.txData.votes) {
        if (tx.voteHash && !recordedVoteHashes.has(tx.voteHash)) {
          recordedVoteHashes.add(tx.voteHash);
          totalVotes++;
        }
      }
    }
  }

  return {
    totalBlocks: chain.length,
    totalVotes,
    pendingVotes: pendingVotes.length,
    isValid: isChainValid(),
    lastBlockHash: chain[chain.length - 1]?.hash || null
  };
}

function getPublicChainMeta() {
  return chain.map(b => ({ index: b.index, timestamp: b.timestamp, txType: b.txType }));
}

async function resetBlockchain() {
  chain = [];
  pendingVotes = [];
  await Block.deleteMany({});
  await PendingBlock.deleteMany({});
  await createGenesisBlock();
}

async function autoSignPendingBlock(pendingBlock) {
  if (!pendingBlock) return;
  const User = require('../models/User');
  const adminUser = await User.findOne({ role: 'admin' });
  if (!adminUser || !adminUser.privateKeyPem) return;

  if (pendingBlock.signatures.some(s => String(s.verifier) === String(adminUser._id))) return;

  try {
    const sign = crypto.createSign('RSA-SHA256');
    sign.update(pendingBlock.hash);
    const signatureBase64 = sign.sign(adminUser.privateKeyPem, 'base64');
    await addSignature(pendingBlock._id, adminUser, signatureBase64);
  } catch (err) {
    console.error('Auto-sign admin error:', err.message);
  }
}

async function autoProposeAndAdminSign() {
  const pendingBlock = await proposeBlock(2);
  if (!pendingBlock) return null;
  await autoSignPendingBlock(pendingBlock);
  return pendingBlock;
}

module.exports = {
  initBlockchain, repairAndSyncBlockchain, addPendingVote, proposeBlock, getPendingBlocks, addSignature,
  isChainValid, getStats, getPublicChainMeta, resetBlockchain, autoProposeAndAdminSign
};
