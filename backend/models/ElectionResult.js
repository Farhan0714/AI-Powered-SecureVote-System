const mongoose = require('mongoose');

const electionResultSchema = new mongoose.Schema({
  publishedAt: { type: Date, default: Date.now },
  totalVotes: { type: Number, required: true },
  totalApprovedVoters: { type: Number, required: true },
  turnoutPercent: { type: Number, required: true },
  results: [{
    candidateId: mongoose.Schema.Types.ObjectId,
    name: String,
    party: String,
    count: Number
  }]
}, { timestamps: true });

module.exports = mongoose.model('ElectionResult', electionResultSchema);
