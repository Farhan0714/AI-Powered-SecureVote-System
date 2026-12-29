const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const blockchain = require('../utils/blockchain');

router.get('/chain', protect, (req, res) => {
  res.json({ success: true, chain: blockchain.getPublicChainMeta() });
});

router.get('/chain/verify', protect, (req, res) => {
  const stats = blockchain.getStats();
  res.json({
    success: true,
    valid: stats.isValid,
    totalVotes: stats.totalVotes
  });
});

module.exports = router;
