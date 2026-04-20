require('dotenv').config();

function required(name) {
  const v = process.env[name];
  if (v == null || String(v).trim() === '') return null;
  return String(v);
}

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

const PORT = Number(process.env.PORT || 5000);

const JWT_SECRET_VALUE = required('JWT_SECRET') || 'dev-secret-change-me';

const env = {
  NODE_ENV,
  isProduction,
  PORT,
  FRONTEND_URL: process.env.FRONTEND_URL ? String(process.env.FRONTEND_URL).replace(/\/$/, '') : '',
  /** Public base URL of this API (no trailing slash). Used for OAuth callback URLs. */
  API_PUBLIC_URL: required('API_PUBLIC_URL'),
  MONGODB_URI: process.env.MONGODB_URI ? String(process.env.MONGODB_URI) : 'mongodb://localhost:27017/dependency-graph',
  JWT_SECRET: JWT_SECRET_VALUE,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN ? String(process.env.JWT_EXPIRES_IN) : '7d',
  SESSION_SECRET:
    required('SESSION_SECRET') || required('JWT_SECRET') || 'dev-session-secret-change-me',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ? String(process.env.GOOGLE_CLIENT_ID) : '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? String(process.env.GOOGLE_CLIENT_SECRET) : '',
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID ? String(process.env.GITHUB_CLIENT_ID) : '',
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET ? String(process.env.GITHUB_CLIENT_SECRET) : '',
  /** Optional: GitHub PAT for GraphQL security advisory enrichment. Never commit a default. */
  GH_TOKEN: required('GH_TOKEN') || '',
};

function getApiPublicUrl() {
  if (env.API_PUBLIC_URL) return env.API_PUBLIC_URL.replace(/\/$/, '');
  return `http://localhost:${env.PORT}`;
}

function getFrontendBaseUrl() {
  return env.FRONTEND_URL || 'http://localhost:5173';
}

if (isProduction) {
  if (!required('JWT_SECRET')) {
    throw new Error('[env] JWT_SECRET is required in production');
  }
  // S3 FIX: Reject obvious weak secrets in production
  const weakSecrets = ['dev-secret-change-me', 'change-me', 'secret', 'changeme', ''];
  if (weakSecrets.includes(JWT_SECRET_VALUE)) {
    throw new Error('[env] JWT_SECRET must be a strong random string in production — refusing to start');
  }
  if (!env.FRONTEND_URL) {
    throw new Error('[env] FRONTEND_URL is required in production (for CORS and OAuth redirects)');
  }
} else {
  // S3: Warn in dev if using the default weak secret
  const weakSecrets = ['dev-secret-change-me', 'dev-jwt-secret-change-me', 'change-me', 'secret'];
  if (weakSecrets.includes(JWT_SECRET_VALUE)) {
    console.warn('[env] WARNING: Using weak JWT_SECRET. Set a strong value in .env before deploying.');
  }
}

module.exports = {
  ...env,
  getApiPublicUrl,
  getFrontendBaseUrl,
};
