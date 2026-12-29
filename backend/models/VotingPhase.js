const mongoose = require('mongoose');

const votingPhaseSchema = new mongoose.Schema({
  electionName: { type: String, default: 'General Assembly Election' },
  totalSeats: { type: Number, default: 70 },
  electionNumber: { type: Number, default: 1 },
  isActive: { type: Boolean, default: true },
  startTime: { type: String, default: '08:00' },
  endTime: { type: String, default: '17:00' },
  electionDate: { type: String, default: () => new Date().toISOString().split('T')[0] },
  showUniqueCodeToVoters: { type: Boolean, default: false },
  resultsPublished: { type: Boolean, default: false },
  resultsPublishedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('VotingPhase', votingPhaseSchema);
