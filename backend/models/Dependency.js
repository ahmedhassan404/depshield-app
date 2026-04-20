const mongoose = require('mongoose');

const DependencySchema = new mongoose.Schema(
  {
    scanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Scan', index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', index: true },

    name: { type: String, required: true, trim: true },
    version: { type: String, required: true, trim: true },

    type: { type: String, enum: ['direct', 'transitive'] },
    depth: { type: Number, default: 0 },

    parent: { type: mongoose.Schema.Types.ObjectId, ref: 'Dependency', default: null },
  },
  { timestamps: true }
);

DependencySchema.index({ scanId: 1, name: 1, version: 1 });

module.exports = mongoose.models.Dependency || mongoose.model('Dependency', DependencySchema);
