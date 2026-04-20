const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [, token] = header.split(' ');
    if (!token) return res.status(401).json({ success: false, error: 'Missing Authorization token' });

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.sub).lean();
    if (!user) return res.status(401).json({ success: false, error: 'Invalid token' });

    req.user = user;
    return next();
  } catch (e) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
}

module.exports = { requireAuth };

