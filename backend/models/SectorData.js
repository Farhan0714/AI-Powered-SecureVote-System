const mongoose = require('mongoose');

const sectorDataSchema = new mongoose.Schema({
  year: { type: Number, required: true },
  state: { type: String, required: true, default: 'All India' },
  sector: { type: String, required: true },
  indicatorName: { type: String, required: true },
  value: { type: Number, required: true },
  unit: { type: String, default: '%' },
  rulingParty: { type: String }
}, { timestamps: true });

sectorDataSchema.index({ year: 1, state: 1, sector: 1 });

module.exports = mongoose.model('SectorData', sectorDataSchema);
