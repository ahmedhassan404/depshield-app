const express = require('express');
const passport = require('passport');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { registerValidation, loginValidation } = require('../middleware/validation');

const router = express.Router();

router.post('/register', registerValidation, authController.register);
router.post('/login', loginValidation, authController.login);
router.get('/me', requireAuth, authController.me);

router.get(
  '/google',
  authController.ensureGoogleOAuth,
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get('/google/callback', authController.googleCallbackAuthenticate, authController.oauthCallbackRedirect);

router.get(
  '/github',
  authController.ensureGitHubOAuth,
  passport.authenticate('github', { scope: ['user:email'] })
);

router.get('/github/callback', authController.githubCallbackAuthenticate, authController.oauthCallbackRedirect);

module.exports = router;
