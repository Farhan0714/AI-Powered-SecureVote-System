const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const AuditLog = require('../models/AuditLog');
const blockchain = require('../utils/blockchain');

router.get('/chain', protect, (req, res) => {
  res.json({ success: true, chain: blockchain.getPublicChainMeta() });
});

router.get('/chain/verify', protect, (req, res) => {
  const stats = blockchain.getStats();
  res.json({
    success: true,
    valid: stats.isValid,
    totalBlocks: stats.totalBlocks,
    totalVotes: stats.totalVotes,
    pendingVotesQueued: stats.pendingVotes
  });
});

router.get('/audit-log', protect, async (req, res) => {
  if (req.user.role === 'user') {
    return res.status(403).json({ success: false, message: 'Access denied. Only administrators and verifiers can audit logs.' });
  }
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, logs });
});

module.exports = router;
