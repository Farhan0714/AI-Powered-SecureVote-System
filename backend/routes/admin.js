const express = require('express');
const router = express.Router();

const Registration = require('../models/Registration');
const ApprovedUser = require('../models/ApprovedUser');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const VotingPhase = require('../models/VotingPhase');
const ElectionResult = require('../models/ElectionResult');
const { protect, adminOnly } = require('../middleware/auth');
const { sendApprovalEmail } = require('../utils/email');
const { logAction } = require('../utils/audit');

router.use(protect, adminOnly);

const { generateUnusedCode } = require('../utils/codeGenerator');

router.get('/registrations', async (req, res) => {
  try {
    const { status, type } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    const registrations = await Registration.find(filter)
      .select('-livePhoto -identityProof -faceDescriptor')
      .populate('account', 'username email')
      .sort({ createdAt: -1 });

    const pendingNew = await Registration.countDocuments({ status: 'pending', type: 'new' });
    const pendingCorrection = await Registration.countDocuments({ status: 'pending', type: 'correction' });
    const pendingDeletion = await Registration.countDocuments({ status: 'pending', type: 'deletion' });

    res.json({
      success: true,
      registrations,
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

router.get('/registrations/:id', async (req, res) => {
  try {
    const registration = await Registration.findById(req.params.id).populate('account', 'username email');
    if (!registration) return res.status(404).json({ success: false, message: 'Not found.' });

    const toBase64 = (img) => img?.data ? `data:${img.contentType};base64,${img.data.toString('base64')}` : null;
    const obj = registration.toObject();
    delete obj.faceDescriptor;
    res.json({
      success: true,
      registration: {
        ...obj,
        livePhoto: toBase64(registration.livePhoto),
        identityProof: toBase64(registration.identityProof)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/registrations/:id/decision', async (req, res) => {
  try {
    const { decision, comment } = req.body;
    const registration = await Registration.findById(req.params.id).populate('account', 'username email');
    if (!registration) return res.status(404).json({ success: false, message: 'Not found.' });
    if (registration.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Registration already processed.' });
    }

    if (decision === 'approved') {
      registration.status = 'admin_approved';
      registration.adminComment = comment || '';
      registration.adminApprovedAt = new Date();
      registration.adminApprovedBy = req.user._id;
      await registration.save();

      await logAction(req.user, 'registration_admin_approved', {
        targetType: 'Registration', targetId: registration._id, metadata: { voterId: registration.voterId, type: registration.type }
      });

      return res.json({
        success: true,
        message: 'Registration approved by Admin and forwarded to Verifiers for final authorization.'
      });
    } else {
      registration.status = 'rejected';
      registration.adminComment = comment || '';
      await registration.save();

      const { sendRejectionEmail } = require('../utils/email');
      await sendRejectionEmail(registration.account.email, registration.account.username, comment, registration.type);

      await logAction(req.user, 'registration_rejected', {
        targetType: 'Registration', targetId: registration._id, metadata: { voterId: registration.voterId, type: registration.type }
      });

      return res.json({ success: true, message: 'Registration rejected.' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/results/status', async (req, res) => {
  const phase = await VotingPhase.findOne();
  res.json({
    success: true,
    votingActive: phase?.isActive ?? true,
    resultsPublished: phase?.resultsPublished ?? false,
    resultsPublishedAt: phase?.resultsPublishedAt ?? null
  });
});

router.post('/results/publish', async (req, res) => {
  try {
    const phase = await VotingPhase.findOne();
    if (!phase) return res.status(400).json({ success: false, message: 'Voting phase not configured.' });
    if (phase.isActive) {
      return res.status(400).json({ success: false, message: 'Turn voting OFF (end the voting phase) before publishing results.' });
    }
    if (phase.resultsPublished) {
      return res.status(400).json({ success: false, message: 'Results have already been published.' });
    }

    const tally = await Vote.aggregate([
      { $group: { _id: '$candidate', count: { $sum: 1 } } },
      { $lookup: { from: 'candidates', localField: '_id', foreignField: '_id', as: 'candidate' } },
      { $unwind: '$candidate' },
      { $project: { _id: 0, candidateId: '$candidate._id', name: '$candidate.name', party: '$candidate.party', count: 1 } },
      { $sort: { count: -1 } }
    ]);
    const totalVotes = tally.reduce((s, r) => s + r.count, 0);
    const totalApprovedVoters = await ApprovedUser.countDocuments();

    const votesWithUsers = await Vote.find()
      .populate('user', 'name voterId')
      .sort({ createdAt: 1 })
      .lean();

    const participatingVoters = votesWithUsers
      .filter(v => v.user)
      .map(v => ({
        name: v.user.name,
        voterId: v.user.voterId,
        votedAt: v.createdAt || new Date()
      }));

    await ElectionResult.create({
      electionName: phase.electionName || 'General Assembly Election',
      totalSeats: phase.totalSeats || 70,
      totalVotes,
      totalApprovedVoters,
      turnoutPercent: totalApprovedVoters ? Number(((totalVotes / totalApprovedVoters) * 100).toFixed(2)) : 0,
      results: tally.map(r => ({
        ...r,
        votePercent: totalVotes > 0 ? Number(((r.count / totalVotes) * 100).toFixed(2)) : 0
      })),
      participatingVoters
    });

    phase.resultsPublished = true;
    phase.resultsPublishedAt = new Date();
    await phase.save();

    await logAction(req.user, 'results_published', { targetType: 'ElectionResult' });

    res.json({ success: true, message: 'Results published. Voters can now view the results on their dashboard.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/blockchain/verify', async (req, res) => {
  try {
    const bc = require('../utils/blockchain');
    const stats = bc.getStats();
    res.json({
      success: true,
      valid: stats.isValid,
      totalVotes: stats.totalVotes
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/voting-phase', async (req, res) => {
  let phase = await VotingPhase.findOne();
  if (!phase) phase = await VotingPhase.create({});
  const candidates = await Candidate.find().sort({ createdAt: 1 });
  const totalApprovedVoters = await ApprovedUser.countDocuments();
  const totalVotesCast = await Vote.countDocuments();
  res.json({ success: true, phase, candidates, totalApprovedVoters, totalVotesCast });
});

router.put('/voting-phase', async (req, res) => {
  try {
    const { isActive, startTime, endTime, electionDate, showUniqueCodeToVoters, electionName, totalSeats } = req.body;
    let phase = await VotingPhase.findOne();
    if (!phase) phase = new VotingPhase();
    if (electionName) phase.electionName = electionName.trim();
    if (totalSeats !== undefined) phase.totalSeats = Number(totalSeats);
    if (isActive !== undefined) phase.isActive = isActive;
    if (startTime) phase.startTime = startTime;
    if (endTime) phase.endTime = endTime;
    if (electionDate !== undefined) phase.electionDate = electionDate;
    if (showUniqueCodeToVoters !== undefined) phase.showUniqueCodeToVoters = showUniqueCodeToVoters;
    await phase.save();
    await logAction(req.user, 'voting_phase_updated', {
      targetType: 'VotingPhase',
      metadata: {
        electionName: phase.electionName,
        totalSeats: phase.totalSeats,
        isActive: phase.isActive,
        startTime: phase.startTime,
        endTime: phase.endTime,
        electionDate: phase.electionDate,
        showUniqueCodeToVoters: phase.showUniqueCodeToVoters
      }
    });
    res.json({ success: true, message: 'Voting phase and election settings updated.', phase });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Start a brand-new election with dynamic candidates, flush blockchain to 0, and reassign new unique codes
router.post('/elections/new', async (req, res) => {
  try {
    const { electionName, totalSeats, electionDate, startTime, endTime, candidates } = req.body;
    if (!electionName || !electionName.trim()) {
      return res.status(400).json({ success: false, message: 'Election name / purpose is required (e.g. State Assembly Elections).' });
    }
    if (!totalSeats || Number(totalSeats) < 1) {
      return res.status(400).json({ success: false, message: 'Total number of seats must be at least 1.' });
    }
    if (!Array.isArray(candidates) || candidates.length < 2) {
      return res.status(400).json({ success: false, message: 'Please provide at least 2 candidates standing for election.' });
    }

    for (const c of candidates) {
      if (!c.name || !c.name.trim()) {
        return res.status(400).json({ success: false, message: 'Every candidate must have a name.' });
      }
      if (!c.party || !c.party.trim()) {
        return res.status(400).json({ success: false, message: 'Every candidate must have a party affiliation.' });
      }
    }

    // 1. Snapshot previous election data if votes existed and not yet published
    const previousVoteCount = await Vote.countDocuments();
    let phase = await VotingPhase.findOne();
    if (!phase) phase = new VotingPhase();

    if (previousVoteCount > 0 && !phase.resultsPublished) {
      const tally = await Vote.aggregate([
        { $group: { _id: '$candidate', count: { $sum: 1 } } },
        { $lookup: { from: 'candidates', localField: '_id', foreignField: '_id', as: 'candidate' } },
        { $unwind: '$candidate' },
        { $project: { _id: 0, candidateId: '$candidate._id', name: '$candidate.name', party: '$candidate.party', count: 1 } },
        { $sort: { count: -1 } }
      ]);
      const totalVotes = tally.reduce((s, r) => s + r.count, 0);
      const totalApprovedVoters = await ApprovedUser.countDocuments();

      const votesWithUsers = await Vote.find().populate('user', 'name voterId').sort({ createdAt: 1 }).lean();
      const participatingVoters = votesWithUsers.filter(v => v.user).map(v => ({
        name: v.user.name,
        voterId: v.user.voterId,
        votedAt: v.createdAt || new Date()
      }));

      await ElectionResult.create({
        electionName: phase.electionName || 'Previous Election',
        totalSeats: phase.totalSeats || 70,
        totalVotes,
        totalApprovedVoters,
        turnoutPercent: totalApprovedVoters ? Number(((totalVotes / totalApprovedVoters) * 100).toFixed(2)) : 0,
        results: tally.map(r => ({
          ...r,
          votePercent: totalVotes > 0 ? Number(((r.count / totalVotes) * 100).toFixed(2)) : 0
        })),
        participatingVoters
      });
    }

    // 2. Flush votes to 0 from blockchain & database
    const blockchain = require('../utils/blockchain');
    await blockchain.resetBlockchain();
    await Vote.deleteMany({});

    // 3. Register new candidates dynamically
    await Candidate.deleteMany({});
    const createdCandidates = await Candidate.insertMany(
      candidates.map(c => ({
        name: c.name.trim(),
        party: c.party.trim(),
        symbol: c.symbol?.trim() || '🏛️',
        manifestoSummary: c.manifestoSummary?.trim() || `Candidate standing with ${c.party.trim()}`
      }))
    );

    // 4. Flush unique code of each approved voter and assign new unique codes
    const { generateUnusedCode } = require('../utils/codeGenerator');
    const approvedVoters = await ApprovedUser.find();
    let updatedVotersCount = 0;

    for (const voter of approvedVoters) {
      const newCode = await generateUnusedCode();
      voter.uniqueCode = newCode;
      voter.hasVoted = false;
      await voter.save();
      updatedVotersCount++;
    }

    // 5. Update VotingPhase configuration
    phase.electionName = electionName.trim();
    phase.totalSeats = Number(totalSeats);
    phase.electionNumber = (phase.electionNumber || 1) + 1;
    if (electionDate) phase.electionDate = electionDate;
    if (startTime) phase.startTime = startTime;
    if (endTime) phase.endTime = endTime;
    phase.isActive = true;
    phase.resultsPublished = false;
    phase.resultsPublishedAt = null;
    phase.showUniqueCodeToVoters = true;
    await phase.save();

    await logAction(req.user, 'new_election_launched', {
      targetType: 'VotingPhase',
      metadata: {
        electionName: phase.electionName,
        totalSeats: phase.totalSeats,
        candidatesCount: createdCandidates.length,
        votersResetCount: updatedVotersCount
      }
    });

    res.json({
      success: true,
      message: `New election "${phase.electionName}" successfully launched! Blockchain reset to 0 votes, and ${updatedVotersCount} approved voters assigned new unique codes.`,
      phase,
      candidates: createdCandidates
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Flush votes to 0 on blockchain and reassign new unique codes to all approved voters
router.post('/elections/flush-and-reset', async (req, res) => {
  try {
    const blockchain = require('../utils/blockchain');
    await blockchain.resetBlockchain();
    await Vote.deleteMany({});

    const { generateUnusedCode } = require('../utils/codeGenerator');
    const approvedVoters = await ApprovedUser.find();
    for (const voter of approvedVoters) {
      voter.uniqueCode = await generateUnusedCode();
      voter.hasVoted = false;
      await voter.save();
    }

    let phase = await VotingPhase.findOne();
    if (phase) {
      phase.resultsPublished = false;
      phase.resultsPublishedAt = null;
      await phase.save();
    }

    await logAction(req.user, 'blockchain_and_codes_flushed', {
      targetType: 'VotingPhase',
      metadata: { votersReset: approvedVoters.length }
    });

    res.json({
      success: true,
      message: `Blockchain votes flushed to 0. All ${approvedVoters.length} approved voters have been assigned new unique codes.`
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Export Election Data in CSV format (Results + Secret-Ballot Voter Audit)
router.get('/elections/export-csv', async (req, res) => {
  try {
    const phase = await VotingPhase.findOne();
    const electionName = phase?.electionName || 'General Assembly Election';
    const totalSeats = phase?.totalSeats || 70;

    const publishedResult = await ElectionResult.findOne().sort({ publishedAt: -1 });
    const totalApprovedVoters = await ApprovedUser.countDocuments();

    let candidateResults = [];
    let participatingVoters = [];
    let totalVotes = 0;

    const currentVoteCount = await Vote.countDocuments();

    if (currentVoteCount > 0) {
      const tally = await Vote.aggregate([
        { $group: { _id: '$candidate', count: { $sum: 1 } } },
        { $lookup: { from: 'candidates', localField: '_id', foreignField: '_id', as: 'candidate' } },
        { $unwind: '$candidate' },
        { $project: { _id: 0, candidateId: '$candidate._id', name: '$candidate.name', party: '$candidate.party', count: 1 } },
        { $sort: { count: -1 } }
      ]);
      totalVotes = tally.reduce((s, r) => s + r.count, 0);
      candidateResults = tally.map(r => ({
        name: r.name,
        party: r.party,
        count: r.count,
        votePercent: totalVotes > 0 ? Number(((r.count / totalVotes) * 100).toFixed(2)) : 0
      }));

      const votesWithUsers = await Vote.find()
        .populate('user', 'name voterId')
        .sort({ createdAt: 1 })
        .lean();

      participatingVoters = votesWithUsers
        .filter(v => v.user)
        .map(v => ({
          name: v.user.name,
          voterId: v.user.voterId,
          votedAt: v.createdAt || new Date()
        }));
    } else if (publishedResult) {
      totalVotes = publishedResult.totalVotes;
      candidateResults = publishedResult.results.map(r => ({
        name: r.name,
        party: r.party,
        count: r.count,
        votePercent: publishedResult.totalVotes > 0 ? Number(((r.count / publishedResult.totalVotes) * 100).toFixed(2)) : 0
      }));
      participatingVoters = publishedResult.participatingVoters || [];
    } else {
      const candidates = await Candidate.find();
      candidateResults = candidates.map(c => ({
        name: c.name,
        party: c.party,
        count: 0,
        votePercent: 0
      }));
    }

    const turnout = totalApprovedVoters > 0 ? ((totalVotes / totalApprovedVoters) * 100).toFixed(2) : '0.00';
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 19);

    const escapeCsv = (str) => {
      if (str === null || str === undefined) return '""';
      const s = String(str).replace(/"/g, '""');
      return `"${s}"`;
    };

    let csv = '';
    csv += '================================================================================\r\n';
    csv += 'OFFICIAL ELECTION AUDIT & PARTICIPATION REPORT\r\n';
    csv += '================================================================================\r\n';
    csv += `Election Name,${escapeCsv(electionName)}\r\n`;
    csv += `Total Seats,${totalSeats}\r\n`;
    csv += `Total Registered Voters,${totalApprovedVoters}\r\n`;
    csv += `Total Votes Cast,${totalVotes}\r\n`;
    csv += `Voter Turnout (%),${turnout}%\r\n`;
    csv += `Report Generated Date (UTC),${escapeCsv(nowStr)}\r\n`;
    csv += '\r\n';

    csv += '================================================================================\r\n';
    csv += 'SECTION 1: CANDIDATE RESULTS SUMMARY\r\n';
    csv += '================================================================================\r\n';
    csv += 'Serial No,Candidate Name,Party Affiliation,Votes Received,Vote Share (%)\r\n';
    if (candidateResults.length === 0) {
      csv += '—,No candidates registered,—,0,0%\r\n';
    } else {
      candidateResults.forEach((c, idx) => {
        csv += `${idx + 1},${escapeCsv(c.name)},${escapeCsv(c.party)},${c.count},${c.votePercent}%\r\n`;
      });
    }
    csv += '\r\n';

    csv += '================================================================================\r\n';
    csv += 'SECTION 2: PARTICIPATING VOTERS ROSTER (CONFIDENTIAL - SECRET BALLOT MAINTAINED)\r\n';
    csv += '================================================================================\r\n';
    csv += 'Serial No,Voter Full Name,Voter ID Number,Voting Timestamp (UTC/Local)\r\n';
    if (participatingVoters.length === 0) {
      csv += '—,No voters have cast a ballot yet,—,—\r\n';
    } else {
      participatingVoters.forEach((v, idx) => {
        const timeStr = v.votedAt ? new Date(v.votedAt).toISOString().replace('T', ' ').substring(0, 19) : '—';
        csv += `${idx + 1},${escapeCsv(v.name)},${escapeCsv(v.voterId)},${escapeCsv(timeStr)}\r\n`;
      });
    }

    const safeFilename = `Election_Report_${electionName.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    return res.status(200).send(csv);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to generate CSV export: ' + err.message });
  }
});

router.post('/candidates', async (req, res) => {
  const { name, party, symbol, manifestoSummary } = req.body;
  const candidate = await Candidate.create({ name, party, symbol, manifestoSummary });
  await logAction(req.user, 'candidate_added', { targetType: 'Candidate', targetId: candidate._id, metadata: { name, party } });
  res.status(201).json({ success: true, candidate });
});

router.put('/candidates/update-all', async (req, res) => {
  try {
    const { candidates } = req.body;
    if (!Array.isArray(candidates) || candidates.length < 2) {
      return res.status(400).json({ success: false, message: 'Please provide at least 2 candidates for the ballot.' });
    }
    for (const c of candidates) {
      if (!c.name || !c.name.trim() || !c.party || !c.party.trim()) {
        return res.status(400).json({ success: false, message: 'Every candidate must have a name and a party.' });
      }
    }
    await Candidate.deleteMany({});
    const created = await Candidate.insertMany(candidates.map(c => ({
      name: c.name.trim(),
      party: c.party.trim(),
      symbol: c.symbol?.trim() || '🗳️',
      manifestoSummary: c.manifestoSummary?.trim() || ''
    })));
    await logAction(req.user, 'candidates_bulk_updated', {
      targetType: 'Candidate',
      metadata: { count: created.length }
    });
    res.json({ success: true, message: `Successfully updated ${created.length} candidates on the ballot.`, candidates: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.delete('/candidates/:id', async (req, res) => {
  await Candidate.findByIdAndDelete(req.params.id);
  await logAction(req.user, 'candidate_removed', { targetType: 'Candidate', targetId: req.params.id });
  res.json({ success: true, message: 'Candidate removed.' });
});

router.get('/approved-voters/:id', async (req, res) => {
  try {
    const voter = await ApprovedUser.findById(req.params.id);
    if (!voter) return res.status(404).json({ success: false, message: 'Approved voter not found.' });

    const toBase64 = (img) => img?.data ? `data:${img.contentType || 'image/jpeg'};base64,${img.data.toString('base64')}` : null;
    res.json({
      success: true,
      voter: {
        ...voter.toObject(),
        livePhoto: toBase64(voter.livePhoto)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/cast-vote-for-voter', async (req, res) => {
  try {
    const { voterId, candidateId, uniqueCode } = req.body;
    const approvedUser = await ApprovedUser.findById(voterId);
    if (!approvedUser) return res.status(404).json({ success: false, message: 'Approved voter not found.' });
    if (approvedUser.hasVoted) return res.status(400).json({ success: false, message: 'This voter has already voted.' });

    if (uniqueCode.trim().toUpperCase() !== approvedUser.uniqueCode) {
      return res.status(400).json({ success: false, message: 'Incorrect unique code.' });
    }

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found.' });

    const crypto = require('crypto');
    const Vote = require('../models/Vote');

    const voteHash = crypto.createHash('sha256')
      .update(`${approvedUser._id}${candidate._id}${Date.now()}${Math.random()}`)
      .digest('hex');

    await Vote.create({
      user: approvedUser._id,
      candidate: candidate._id,
      voteHash
    });

    approvedUser.hasVoted = true;
    await approvedUser.save();

    res.json({ success: true, message: 'Vote successfully cast on behalf of voter.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
