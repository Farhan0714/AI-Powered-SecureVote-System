const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const User = require('../models/User');
const Registration = require('../models/Registration');
const ApprovedUser = require('../models/ApprovedUser');
const { protect, verifierOrAdmin, adminOnly } = require('../middleware/auth');
const { logAction } = require('../utils/audit');
const blockchain = require('../utils/blockchain');
const { generateUnusedCode } = require('../utils/codeGenerator');
const {
  sendApprovalEmail,
  sendCorrectionApprovalEmail,
  sendDeletionApprovalEmail,
  sendRejectionEmail
} = require('../utils/email');

router.use(protect, verifierOrAdmin);

router.post('/generate-key', async (req, res) => {
  try {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
    });

    req.user.publicKeyPem = publicKey;
    await req.user.save();
    await logAction(req.user, 'verifier_key_generated', { targetType: 'User', targetId: req.user._id });

    res.json({
      success: true,
      message: 'Signing key generated. Save your private key now - it will not be shown again.',
      publicKeyPem: publicKey,
      privateKeyPem: privateKey
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/set-key', async (req, res) => {
  try {
    let { publicKeyPem, privateKeyPem } = req.body;
    if (!publicKeyPem && !privateKeyPem) {
      return res.status(400).json({ success: false, message: 'Private key PEM or public key PEM is required.' });
    }

    if (privateKeyPem && !publicKeyPem) {
      const priv = crypto.createPrivateKey(privateKeyPem.trim());
      publicKeyPem = crypto.createPublicKey(priv).export({ type: 'spki', format: 'pem' });
    }

    // Validate key
    crypto.createPublicKey(publicKeyPem);

    req.user.publicKeyPem = publicKeyPem;
    await req.user.save();
    await logAction(req.user, 'verifier_key_updated', { targetType: 'User', targetId: req.user._id });

    res.json({
      success: true,
      message: 'Signing key successfully registered and synchronized with your account.',
      publicKeyPem
    });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Invalid PEM key: ' + err.message });
  }
});

router.get('/me', (req, res) => {
  res.json({ success: true, hasSigningKey: !!req.user.publicKeyPem });
});

router.get('/status', async (req, res) => {
  try {
    const stats = blockchain.getStats();
    const pendingBlocks = await blockchain.getPendingBlocks();
    const awaitingMySign = pendingBlocks.filter(b =>
      !b.signatures.some(s => String(s.verifier) === String(req.user._id))
    );

    res.json({
      success: true,
      totalVotes: stats.totalVotes,
      chainValid: stats.isValid,
      pendingVotesQueued: stats.pendingVotes,
      totalFinalizedBlocks: stats.totalBlocks,
      pendingBlocksCount: pendingBlocks.length,
      blocksAwaitingMySignature: awaitingMySign.length,
      pendingBlocksList: awaitingMySign.map(b => ({
        _id: b._id,
        index: b.index,
        hash: b.hash,
        signatureCount: b.signatures.length,
        requiredSignatures: b.requiredSignatures,
        votesCount: Array.isArray(b.txData?.votes) ? b.txData.votes.length : 0,
        timestamp: b.timestamp
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/roster', adminOnly, async (req, res) => {
  const roster = await User.find({ role: { $in: ['admin', 'verifier'] } })
    .select('username role publicKeyPem');
  res.json({
    success: true,
    roster: roster.map(u => ({ username: u.username, role: u.role, hasKey: !!u.publicKeyPem }))
  });
});

// Voter Applications for Verifier Review & Final Approval
router.get('/voter-applications', async (req, res) => {
  try {
    const { status, type } = req.query;
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    } else if (status === undefined) {
      filter.status = 'admin_approved';
    }
    if (type && type !== 'all') {
      filter.type = type;
    }

    const [applications, pendingNew, pendingCorrection, pendingDeletion] = await Promise.all([
      Registration.find(filter)
        .select('-livePhoto -identityProof -faceDescriptor')
        .populate('account', 'username email')
        .populate('adminApprovedBy', 'username')
        .sort({ updatedAt: -1 }),
      Registration.countDocuments({ status: 'admin_approved', type: 'new' }),
      Registration.countDocuments({ status: 'admin_approved', type: 'correction' }),
      Registration.countDocuments({ status: 'admin_approved', type: 'deletion' })
    ]);

    res.json({
      success: true,
      applications,
      pendingCounts: {
        new: pendingNew,
        correction: pendingCorrection,
        deletion: pendingDeletion
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/voter-applications/:id', async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id)
      .populate('account', 'username email')
      .populate('adminApprovedBy', 'username');
    if (!registration) return res.status(404).json({ success: false, message: 'Not found.' });

    const toBase64 = (img) => img?.data ? `data:${img.contentType};base64,${img.data.toString('base64')}` : null;
    const obj = registration.toObject();
    delete obj.faceDescriptor;
    res.json({
      success: true,
      application: {
        ...obj,
        livePhoto: toBase64(registration.livePhoto),
        identityProof: toBase64(registration.identityProof)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/voter-applications/:id/decision', async (req, res) => {
  try {
    const { decision, comment } = req.body;
    const registration = await Registration.findById(req.params.id).populate('account', 'username email');
    if (!registration) return res.status(404).json({ success: false, message: 'Not found.' });
    if (registration.status !== 'admin_approved') {
      return res.status(400).json({ success: false, message: 'Only admin-approved applications can be finalized by verifiers.' });
    }

    if (decision === 'approved') {
      registration.status = 'approved';
      registration.verifierApprovedBy = req.user._id;
      registration.verifierApprovedAt = new Date();
      registration.verifierComment = comment || '';
      await registration.save();

      if (registration.type === 'new') {
        const uniqueCode = await generateUnusedCode();
        const approvedUser = await ApprovedUser.create({
          account: registration.account._id,
          name: registration.name,
          fatherName: registration.fatherName,
          motherName: registration.motherName,
          address: registration.address,
          phone: registration.phone,
          age: registration.age,
          voterId: registration.voterId,
          uniqueCode,
          livePhoto: registration.livePhoto,
          faceDescriptor: registration.faceDescriptor || []
        });

        await sendApprovalEmail(registration.account.email, registration.account.username, uniqueCode, approvedUser._id, registration.voterId);
      } else if (registration.type === 'correction') {
        const updateData = {
          name: registration.name,
          fatherName: registration.fatherName,
          motherName: registration.motherName,
          address: registration.address,
          phone: registration.phone,
          age: registration.age,
          voterId: registration.voterId
        };
        if (registration.livePhoto) updateData.livePhoto = registration.livePhoto;
        if (registration.faceDescriptor?.length) updateData.faceDescriptor = registration.faceDescriptor;

        await ApprovedUser.findOneAndUpdate(
          { account: registration.account._id },
          updateData,
          { new: true, upsert: true }
        );

        await sendCorrectionApprovalEmail(registration.account.email, registration.account.username);
      } else if (registration.type === 'deletion') {
        await ApprovedUser.deleteOne({ account: registration.account._id });
        await sendDeletionApprovalEmail(registration.account.email, registration.account.username);
      }

      await logAction(req.user, 'registration_verifier_approved', {
        targetType: 'Registration', targetId: registration._id, metadata: { voterId: registration.voterId, type: registration.type }
      });

      return res.json({ success: true, message: 'Voter application granted final approval and added to registered voters.' });
    } else {
      registration.status = 'rejected';
      registration.verifierApprovedBy = req.user._id;
      registration.verifierApprovedAt = new Date();
      registration.verifierComment = comment || '';
      await registration.save();

      await sendRejectionEmail(registration.account.email, registration.account.username, comment, registration.type);

      await logAction(req.user, 'registration_verifier_rejected', {
        targetType: 'Registration', targetId: registration._id, metadata: { voterId: registration.voterId, type: registration.type }
      });

      return res.json({ success: true, message: 'Application rejected by Verifier.' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Block Proposing & Signing
router.post('/blocks/propose', async (req, res) => {
  try {
    const requiredSignatures = Number(req.body?.requiredSignatures) || 2;
    const pendingBlock = await blockchain.proposeBlock(requiredSignatures);
    if (!pendingBlock) return res.status(400).json({ success: false, message: 'No pending transactions to propose.' });
    await logAction(req.user, 'block_proposed', { targetType: 'PendingBlock', targetId: pendingBlock._id, metadata: { index: pendingBlock.index, requiredSignatures } });
    res.json({ success: true, message: 'Block proposed. Awaiting verifier signatures.', pendingBlockId: pendingBlock._id, index: pendingBlock.index });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/blocks/pending', async (req, res) => {
  try {
    const pending = await blockchain.getPendingBlocks();
    res.json({
      success: true,
      pending: pending.map(b => ({
        _id: b._id,
        index: b.index,
        hash: b.hash,
        timestamp: b.timestamp,
        signatureCount: b.signatures.length,
        requiredSignatures: b.requiredSignatures,
        signedBy: b.signatures.map(s => s.verifierUsername),
        alreadySignedByMe: b.signatures.some(s => String(s.verifier) === String(req.user._id))
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/blocks/:id/sign', async (req, res) => {
  try {
    const { signatureBase64, privateKeyPem } = req.body;
    if (!signatureBase64) return res.status(400).json({ success: false, message: 'Signature is required.' });

    const { pendingBlock, finalized } = await blockchain.addSignature(req.params.id, req.user, signatureBase64, privateKeyPem);
    await logAction(req.user, finalized ? 'block_finalized' : 'block_signed', {
      targetType: 'Block', targetId: pendingBlock._id,
      metadata: { index: pendingBlock.index, signatureCount: pendingBlock.signatures.length }
    });
    res.json({ success: true, message: finalized ? 'Block fully signed and finalized into the chain!' : 'Signature recorded. Awaiting more signatures.', finalized });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
