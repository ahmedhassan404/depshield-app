const mongoose = require('mongoose');

const MaintainerSchema = new mongoose.Schema(
  {
    name: { type: String, default: '' },
    email: { type: String, default: '' },
  },
  { _id: false }
);

const PackageMetadataSchema = new mongoose.Schema({
  dependencyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Dependency' },

  name: { type: String, trim: true },
  version: { type: String, trim: true },

  description: { type: String, default: '' },
  author: { type: String, default: '' },
  license: { type: String, default: '' },

  maintainers: { type: [MaintainerSchema], default: [] },

  downloads: { type: Number, default: null },
  publishDate: { type: Date, default: null },
  size: { type: Number, default: null },

  versions: { type: [String], default: [] },

  fetchedAt: { type: Date, default: Date.now },
});

PackageMetadataSchema.index({ dependencyId: 1 }, { unique: true });

module.exports =
  mongoose.models.PackageMetadata || mongoose.model('PackageMetadata', PackageMetadataSchema);
