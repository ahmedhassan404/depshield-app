const mongoose = require('mongoose');

const HistoryLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actionType: {
      type: String,
      required: true,
      enum: ['UPLOAD', 'SCAN', 'EXPORT', 'VIEW'],
      uppercase: true,
    },
    projectId: { type: String, trim: true, default: null, index: true },
    scanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Scan', default: null, index: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

HistoryLogSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.models.HistoryLog || mongoose.model('HistoryLog', HistoryLogSchema);
