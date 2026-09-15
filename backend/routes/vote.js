const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const ApprovedUser = require('../models/ApprovedUser');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const VotingPhase = require('../models/VotingPhase');
const { protect } = require('../middleware/auth');

async function isVotingActive() {
  const phase = await VotingPhase.findOne();
  if (!phase || !phase.isActive) return false;
  const now = new Date();
  const [sh, sm] = phase.startTime.split(':').map(Number);
  const [eh, em] = phase.endTime.split(':').map(Number);
  const start = new Date(now); start.setHours(sh, sm, 0, 0);
  const end = new Date(now); end.setHours(eh, em, 0, 0);
  return now >= start && now <= end;
}

router.get('/candidates', protect, async (req, res) => {
  const candidates = await Candidate.find();
  res.json({ success: true, candidates });
});

router.get('/status', protect, async (req, res) => {
  const approvedUser = await ApprovedUser.findOne({ account: req.user._id });
  const votingActive = await isVotingActive();
  res.json({
    success: true,
    votingActive,
    isApprovedVoter: !!approvedUser,
    hasVoted: approvedUser?.hasVoted || false,
    uniqueCode: approvedUser ? approvedUser.uniqueCode : null
  });
});

router.post('/cast', protect, async (req, res) => {
  try {
    const { candidateId, uniqueCode } = req.body;

    if (!candidateId || !uniqueCode) {
      return res.status(400).json({ success: false, message: 'Candidate and unique code are both required.' });
    }

    const approvedUser = await ApprovedUser.findOne({ account: req.user._id });
    if (!approvedUser) return res.status(403).json({ success: false, message: 'You are not an approved voter.' });
    if (approvedUser.hasVoted) return res.status(400).json({ success: false, message: 'You have already voted.' });
    if (!(await isVotingActive())) return res.status(403).json({ success: false, message: 'Voting is not currently active.' });

    if (uniqueCode.trim().toUpperCase() !== approvedUser.uniqueCode) {
      return res.status(400).json({ success: false, message: 'Incorrect unique code.' });
    }

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found.' });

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

    res.json({ success: true, message: 'Vote cast successfully! Thank you for participating.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
