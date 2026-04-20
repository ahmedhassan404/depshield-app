const mongoose = require('mongoose');

const ProjectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    lastScanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Scan', default: null },
  },
  { timestamps: true }
);

ProjectSchema.index({ userId: 1, name: 1 }, { unique: true });

module.exports = mongoose.models.Project || mongoose.model('Project', ProjectSchema);
