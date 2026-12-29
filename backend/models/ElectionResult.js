const mongoose = require('mongoose');

const electionResultSchema = new mongoose.Schema({
  electionName: { type: String, default: 'General Assembly Election' },
  totalSeats: { type: Number, default: 70 },
  publishedAt: { type: Date, default: Date.now },
  totalVotes: { type: Number, required: true },
  totalApprovedVoters: { type: Number, required: true },
  turnoutPercent: { type: Number, required: true },
  results: [{
    candidateId: mongoose.Schema.Types.ObjectId,
    name: String,
    party: String,
    count: Number,
    votePercent: Number
  }],
  participatingVoters: [{
    name: String,
    voterId: String,
    votedAt: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('ElectionResult', electionResultSchema);
