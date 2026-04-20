const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const User = require('../models/User');
const env = require('./env');

async function pickUniqueUsername(base) {
  const raw = (base || 'user').toString().trim().slice(0, 36) || 'user';
  for (let i = 0; i < 100; i++) {
    const candidate = (i === 0 ? raw : `${raw}-${i}`).slice(0, 40);
    const exists = await User.exists({ username: candidate });
    if (!exists) return candidate;
  }
  return `user-${Date.now()}`.slice(0, 40);
}

async function upsertOAuthUser({ provider, providerId, email, username, displayName }) {
  const normalizedEmail = (email || '').trim().toLowerCase();
  const existingByProvider = await User.findOne({
    providers: { $elemMatch: { provider, providerId } },
  });
  if (existingByProvider) return existingByProvider;

  let user = normalizedEmail ? await User.findOne({ email: normalizedEmail }) : null;
  if (!user) {
    const baseUsername =
      (username || displayName || (normalizedEmail ? normalizedEmail.split('@')[0] : 'user'))
        .toString()
        .trim()
        .slice(0, 40) || 'user';
    const uniqueName = await pickUniqueUsername(baseUsername);
    user = await User.create({
      username: uniqueName,
      email: normalizedEmail || `${providerId}@${provider}.oauth.local`,
      role: 'developer',
      passwordHash: null,
      providers: [],
    });
  }

  const hasLink = (user.providers || []).some((p) => p.provider === provider && p.providerId === providerId);
  if (!hasLink) {
    user.providers.push({
      provider,
      providerId,
      email: normalizedEmail || undefined,
      username: username || undefined,
    });
    await user.save();
  }

  return user;
}

function initPassport() {
  const apiBase = env.getApiPublicUrl();
  const googleClientId = env.GOOGLE_CLIENT_ID;
  const googleClientSecret = env.GOOGLE_CLIENT_SECRET;
  const githubClientId = env.GITHUB_CLIENT_ID;
  const githubClientSecret = env.GITHUB_CLIENT_SECRET;

  if (googleClientId && googleClientSecret) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: googleClientId,
          clientSecret: googleClientSecret,
          callbackURL: `${apiBase}/api/auth/google/callback`,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            const user = await upsertOAuthUser({
              provider: 'google',
              providerId: profile.id,
              email,
              username: profile.username,
              displayName: profile.displayName,
            });
            return done(null, user);
          } catch (e) {
            return done(e);
          }
        }
      )
    );
  }

  if (githubClientId && githubClientSecret) {
    passport.use(
      new GitHubStrategy(
        {
          clientID: githubClientId,
          clientSecret: githubClientSecret,
          callbackURL: `${apiBase}/api/auth/github/callback`,
          scope: ['user:email'],
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const primaryEmail =
              profile.emails?.find((e) => e.primary)?.value || profile.emails?.[0]?.value;
            const user = await upsertOAuthUser({
              provider: 'github',
              providerId: profile.id,
              email: primaryEmail,
              username: profile.username,
              displayName: profile.displayName,
            });
            return done(null, user);
          } catch (e) {
            return done(e);
          }
        }
      )
    );
  }

  passport.serializeUser((user, done) => done(null, String(user._id)));
  passport.deserializeUser(async (id, done) => {
    try {
      const user = await User.findById(id);
      return done(null, user || false);
    } catch (e) {
      return done(e);
    }
  });
}

module.exports = { initPassport };
