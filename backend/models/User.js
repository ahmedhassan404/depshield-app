const mongoose = require('mongoose');

const ProviderSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['google', 'github'], required: true },
    providerId: { type: String, required: true },
    email: { type: String },
    username: { type: String },
  },
  { _id: false }
);

const UserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    role: { type: String, enum: ['admin', 'developer', 'viewer'], default: 'developer' },
    passwordHash: { type: String, default: null },
    providers: { type: [ProviderSchema], default: [] },
  },
  { timestamps: true }
);

UserSchema.index({ 'providers.provider': 1, 'providers.providerId': 1 });

module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
