const passport = require('passport');
const authService = require('../services/authService');
const { signUserToken } = require('../utils/jwt');
const apiRes = require('../utils/apiResponse');

async function register(req, res) {
  try {
    const result = await authService.register(req.body || {});
    if (!result.ok) {
      return apiRes.error(res, { message: result.error, statusCode: result.status, code: 'AUTH_ERROR' });
    }
    return apiRes.success(res, { message: 'Registration successful', data: { user: result.user, token: result.token } });
  } catch (e) {
    if (e && e.code === 11000) {
      return apiRes.error(res, { message: 'Email or username already taken', statusCode: 409, code: 'DUPLICATE' });
    }
    // eslint-disable-next-line no-console
    console.error('[auth/register]', e);
    return apiRes.error(res, { message: 'Failed to register', code: 'AUTH_ERROR' });
  }
}

async function login(req, res) {
  try {
    const result = await authService.login(req.body || {});
    if (!result.ok) {
      return apiRes.error(res, { message: result.error, statusCode: result.status, code: 'AUTH_ERROR' });
    }
    return apiRes.success(res, { message: 'Login successful', data: { user: result.user, token: result.token } });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('[auth/login]', e);
    return apiRes.error(res, { message: 'Failed to login', code: 'AUTH_ERROR' });
  }
}

function me(req, res) {
  return apiRes.success(res, {
    message: 'User retrieved',
    data: { user: authService.toFrontendUser(req.user) },
  });
}

function ensureGoogleOAuth(req, res, next) {
  if (!authService.isGoogleOAuthConfigured()) {
    return apiRes.error(res, { message: 'Google OAuth not configured', statusCode: 500, code: 'OAUTH_NOT_CONFIGURED' });
  }
  return next();
}

function ensureGitHubOAuth(req, res, next) {
  if (!authService.isGitHubOAuthConfigured()) {
    return apiRes.error(res, { message: 'GitHub OAuth not configured', statusCode: 500, code: 'OAUTH_NOT_CONFIGURED' });
  }
  return next();
}

function googleCallbackAuthenticate(req, res, next) {
  passport.authenticate('google', {
    failureRedirect: authService.getOAuthFailureRedirect(req),
    session: true,
  })(req, res, next);
}

function githubCallbackAuthenticate(req, res, next) {
  passport.authenticate('github', {
    failureRedirect: authService.getOAuthFailureRedirect(req),
    session: true,
  })(req, res, next);
}

function oauthCallbackRedirect(req, res) {
  const token = signUserToken(req.user);
  return res.redirect(302, authService.getOAuthSuccessRedirect(req, token));
}

module.exports = {
  register,
  login,
  me,
  ensureGoogleOAuth,
  ensureGitHubOAuth,
  googleCallbackAuthenticate,
  githubCallbackAuthenticate,
  oauthCallbackRedirect,
};
