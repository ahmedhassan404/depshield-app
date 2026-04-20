const jwt = require('jsonwebtoken');
const env = require('../config/env');

function getJwtSecret() {
  return env.JWT_SECRET;
}

function signUserToken(user) {
  const payload = {
    sub: String(user._id),
    role: user.role,
    email: user.email,
    username: user.username,
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: env.JWT_EXPIRES_IN || '7d' });
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = { signUserToken, verifyToken };

