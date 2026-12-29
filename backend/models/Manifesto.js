const mongoose = require('mongoose');

const manifestoSchema = new mongoose.Schema({
  party: { type: String, required: true, trim: true },
  state: { type: String, required: true, default: 'All India', trim: true },
  electionType: { type: String, enum: ['general', 'state'], default: 'general' },
  year: { type: Number, required: true },
  keyPromises: [{ type: String }],
  focusSectors: [{ type: String }],
  summary: { type: String, required: true }
}, { timestamps: true });

manifestoSchema.index({ party: 1, state: 1, year: 1 }, { unique: true });

module.exports = mongoose.model('Manifesto', manifestoSchema);
