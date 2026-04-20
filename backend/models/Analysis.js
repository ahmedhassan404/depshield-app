const mongoose = require('mongoose');

const AnalysisSchema = new mongoose.Schema({
  dependencyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dependency' },

  anomalyScore: { type: Number, default: 0 },

  signals: {
    maintainerRisk: { type: Number, default: 0 },
    versionRisk: { type: Number, default: 0 },
    typosquattingRisk: { type: Number, default: 0 },
    popularityRisk: { type: Number, default: 0 },
  },

  flags: {
    suspiciousMaintainer: { type: Boolean, default: false },
    versionSpike: { type: Boolean, default: false },
    typosquatting: { type: Boolean, default: false },
  },
});

AnalysisSchema.index({ dependencyId: 1 }, { unique: true });

module.exports = mongoose.models.Analysis || mongoose.model('Analysis', AnalysisSchema);
