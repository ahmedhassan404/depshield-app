const mongoose = require('mongoose');

const DependencyEdgeSchema = new mongoose.Schema({
  scanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Scan', index: true },

  from: { type: mongoose.Schema.Types.ObjectId, ref: 'Dependency' },
  to: { type: mongoose.Schema.Types.ObjectId, ref: 'Dependency' },
});

DependencyEdgeSchema.index({ scanId: 1, from: 1, to: 1 });

module.exports =
  mongoose.models.DependencyEdge || mongoose.model('DependencyEdge', DependencyEdgeSchema);
