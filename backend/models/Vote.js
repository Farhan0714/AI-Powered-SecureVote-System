const mongoose = require('mongoose');

const voteSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'ApprovedUser', required: true },
  candidate: { type: mongoose.Schema.Types.ObjectId, ref: 'Candidate', required: true },
  faceCaptureAtVote: { data: Buffer, contentType: String },
  faceMatchDistance: { type: Number },
  livenessVerified: { type: Boolean, default: false },
  voteHash: { type: String, required: true, unique: true }
}, { timestamps: true });

module.exports = mongoose.model('Vote', voteSchema);
