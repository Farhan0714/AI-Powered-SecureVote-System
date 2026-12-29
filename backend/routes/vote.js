const express = require('express');
const crypto = require('crypto');
const router = express.Router();

const ApprovedUser = require('../models/ApprovedUser');
const Candidate = require('../models/Candidate');
const Vote = require('../models/Vote');
const VotingPhase = require('../models/VotingPhase');
const { protect } = require('../middleware/auth');
const { isFaceMatch } = require('../utils/faceMatch');
const blockchain = require('../utils/blockchain');

function getLocalDateString(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function checkIsElectionDay(phase) {
  if (!phase) return true;
  const todayStr = getLocalDateString();
  if (phase.electionDate) {
    return phase.electionDate === todayStr;
  }
  return !!phase.isActive;
}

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
  const phase = await VotingPhase.findOne();
  const votingActive = await isVotingActive();
  const isElectionDay = checkIsElectionDay(phase);
  const showUniqueCodeToVoters = phase?.showUniqueCodeToVoters || false;

  const canSeeUniqueCode = !!approvedUser && isElectionDay && showUniqueCodeToVoters;

  let hiddenReason = null;
  if (approvedUser && !canSeeUniqueCode) {
    if (!showUniqueCodeToVoters && !isElectionDay) {
      hiddenReason = `Unique authorization code will be visible on Election Day (${phase?.electionDate || 'Scheduled Date'}) when enabled by Administrator.`;
    } else if (!showUniqueCodeToVoters) {
      hiddenReason = 'Unique authorization code visibility is currently disabled by Administrator.';
    } else if (!isElectionDay) {
      hiddenReason = `Unique authorization code is only visible on Election Day (${phase?.electionDate || 'Scheduled Date'}). Today is not Election Day.`;
    }
  }

  const photoBase64 = approvedUser?.livePhoto?.data ? `data:${approvedUser.livePhoto.contentType};base64,${approvedUser.livePhoto.data.toString('base64')}` : null;

  res.json({
    success: true,
    votingActive,
    isElectionDay,
    electionName: phase?.electionName || 'General Assembly Election',
    totalSeats: phase?.totalSeats || 70,
    electionDate: phase?.electionDate || null,
    showUniqueCodeToVoters,
    isApprovedVoter: !!approvedUser,
    hasVoted: approvedUser?.hasVoted || false,
    uniqueCode: canSeeUniqueCode ? approvedUser.uniqueCode : null,
    hiddenReason,
    faceDescriptor: approvedUser ? approvedUser.faceDescriptor : null,
    livePhoto: photoBase64
  });
});

router.post('/cast', protect, async (req, res) => {
  try {
    const { candidateId, uniqueCode, faceDescriptor, faceImage, livenessVerified } = req.body;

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

    let distance = null;
    if (faceDescriptor && approvedUser.faceDescriptor?.length) {
      let liveDescriptor;
      try {
        liveDescriptor = Array.isArray(faceDescriptor) ? faceDescriptor : JSON.parse(faceDescriptor);
      } catch {
        return res.status(400).json({ success: false, message: 'Face verification data format invalid.' });
      }

      if (Array.isArray(liveDescriptor) && liveDescriptor.length === 128) {
        const matchResult = isFaceMatch(approvedUser.faceDescriptor, liveDescriptor);
        if (!matchResult.isMatch) {
          return res.status(401).json({
            success: false,
            message: `Strict Biometric Verification Failed: Face does not match registered voter profile. ${matchResult.mismatchReason || 'Unauthorized person detected.'} Vote rejected.`
          });
        }
        distance = matchResult.distance;
      }
    }

    const candidate = await Candidate.findById(candidateId);
    if (!candidate) return res.status(404).json({ success: false, message: 'Candidate not found.' });

    const voteHash = crypto.createHash('sha256')
      .update(`${approvedUser._id}${candidate._id}${Date.now()}${Math.random()}`)
      .digest('hex');

    let faceCaptureAtVote;
    if (faceImage && faceImage.startsWith('data:')) {
      const [meta, base64Data] = faceImage.split(',');
      const contentType = meta.match(/data:(.*);base64/)?.[1] || 'image/jpeg';
      faceCaptureAtVote = { data: Buffer.from(base64Data, 'base64'), contentType };
    }

    await Vote.create({
      user: approvedUser._id,
      candidate: candidate._id,
      faceCaptureAtVote,
      faceMatchDistance: distance,
      livenessVerified: !!livenessVerified,
      voteHash
    });

    approvedUser.hasVoted = true;
    await approvedUser.save();

    blockchain.addPendingVote({ voteHash });
    await blockchain.autoProposeAndAdminSign();

    res.json({ success: true, message: 'Vote cast successfully! Thank you for participating.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
