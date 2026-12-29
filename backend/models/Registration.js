const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema({
  account: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  fatherName: { type: String, required: true },
  motherName: { type: String, required: true },
  address: { type: String, required: true },
  phone: { type: String, required: true },
  age: { type: Number, required: true },
  voterId: { type: String, required: true },
  regEmail: { type: String, required: true, index: true },
  livePhoto: { data: Buffer, contentType: String },
  identityProof: { data: Buffer, contentType: String },
  identityProofType: { type: String, default: 'Existing Govt. approved Voter ID (Recommended)' },

  faceDescriptor: { type: [Number], default: undefined },
  livenessVerified: { type: Boolean, default: false },
  status: { type: String, enum: ['pending', 'admin_approved', 'approved', 'rejected'], default: 'pending' },
  type: { type: String, enum: ['new', 'correction', 'deletion'], default: 'new' },
  fieldsToUpdate: { type: [String], default: [] },
  reasonForDeletion: { type: String, default: '' },
  adminComment: { type: String, default: '' },
  adminApprovedAt: { type: Date },
  adminApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifierComment: { type: String, default: '' },
  verifierApprovedAt: { type: Date },
  verifierApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('Registration', registrationSchema);
