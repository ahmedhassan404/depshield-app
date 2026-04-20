const mongoose = require('mongoose');

const ReportLinksSchema = new mongoose.Schema(
  {
    graphJson: { type: String, trim: true },
    sbom: { type: String, trim: true },
    exportCsv: { type: String, trim: true },
  },
  { _id: false }
);

const ScanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', index: true },

    /** UUID key matching the Graph document projectId */
    graphKey: { type: String, default: null, index: true },

    status: { type: String, enum: ['processing', 'completed', 'failed'], default: 'processing' },

    /** Indicates whether scan came from a lockfile or was resolved from package.json */
    scanType: {
      type: String,
      enum: ['lock', 'resolved-from-package-json'],
      default: null,
    },

    /** Resolution strategy used: 'lock-direct' for lock files, 'npm-resolve' for package.json */
    resolutionStrategy: {
      type: String,
      enum: ['lock-direct', 'npm-resolve'],
      default: null,
    },

    /** Resolution method: 'lock-file' or 'npm-registry' */
    resolutionMethod: { type: String, default: null },

    /** Original uploaded file type (e.g. 'package-lock.json', 'yarn.lock') */
    fileType: { type: String, default: null },

    /** Maximum depth in dependency tree */
    dependencyDepth: { type: Number, default: 0 },

    /** Total unique dependencies analyzed in this scan */
    totalDependencies: { type: Number, default: 0 },

    dependencyCount: { type: Number, default: 0 },
    highRiskCount: { type: Number, default: 0 },
    mediumRiskCount: { type: Number, default: 0 },
    lowRiskCount: { type: Number, default: 0 },

    overallScore: { type: Number, default: 100 },

    reportLinks: { type: ReportLinksSchema, default: () => ({}) },
  },
  { timestamps: true }
);

ScanSchema.index({ userId: 1, projectId: 1, createdAt: -1 });
ScanSchema.index({ projectId: 1, createdAt: -1 });

module.exports = mongoose.models.Scan || mongoose.model('Scan', ScanSchema);
