const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { signUserToken } = require('../utils/jwt');
const env = require('../config/env');

function getFrontendBaseUrl(req) {
  const url = env.FRONTEND_URL;
  if (url) return url.replace(/\/$/, '');
  const origin = req.headers.origin;
  if (origin) return origin.replace(/\/$/, '');
  return 'http://localhost:5173';
}

function toFrontendUser(user) {
  return {
    userId: String(user._id),
    username: user.username,
    email: user.email,
    role: user.role,
    createdAt: (user.createdAt ? new Date(user.createdAt) : new Date()).toISOString(),
  };
}

function getOAuthFailureRedirect(req) {
  return `${getFrontendBaseUrl(req)}/login`;
}

function getOAuthSuccessRedirect(req, token) {
  const base = getFrontendBaseUrl(req).replace(/\/$/, '');
  return `${base}/auth/callback#token=${encodeURIComponent(token)}`;
}

async function register({ username, email, password }) {
  if (!username || !email || !password) {
    return { ok: false, status: 400, error: 'username, email, password are required' };
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  const normalizedUsername = String(username).trim();
  if (String(password).length < 6) {
    return { ok: false, status: 400, error: 'Password must be at least 6 characters' };
  }

  const existingEmail = await User.findOne({ email: normalizedEmail }).lean();
  if (existingEmail) {
    return { ok: false, status: 409, error: 'Email already exists' };
  }
  const existingUsername = await User.findOne({ username: normalizedUsername }).lean();
  if (existingUsername) {
    return { ok: false, status: 409, error: 'Username already taken' };
  }

  const passwordHash = await bcrypt.hash(String(password), 10);
  const user = await User.create({
    username: normalizedUsername,
    email: normalizedEmail,
    role: 'developer',
    passwordHash,
    providers: [],
  });

  const token = signUserToken(user);
  return { ok: true, user: toFrontendUser(user), token };
}

async function login({ username, password }) {
  if (!username || !password) {
    return { ok: false, status: 400, error: 'username and password are required' };
  }

  const input = String(username).trim();
  const isEmail = input.includes('@');
  const user = await User.findOne(isEmail ? { email: input.toLowerCase() } : { username: input });
  if (!user || !user.passwordHash) {
    return { ok: false, status: 401, error: 'Invalid credentials' };
  }
  const ok = await bcrypt.compare(String(password), user.passwordHash);
  if (!ok) {
    return { ok: false, status: 401, error: 'Invalid credentials' };
  }

  const token = signUserToken(user);
  return { ok: true, user: toFrontendUser(user), token };
}

function isGoogleOAuthConfigured() {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function isGitHubOAuthConfigured() {
  return Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);
}

module.exports = {
  getFrontendBaseUrl,
  toFrontendUser,
  getOAuthFailureRedirect,
  getOAuthSuccessRedirect,
  register,
  login,
  isGoogleOAuthConfigured,
  isGitHubOAuthConfigured,
};
