const rateLimit = require('express-rate-limit');

/** General API traffic (per IP) */
const apiGeneral = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    data: null,
    error: { code: 'RATE_LIMIT', details: null },
  },
});

/** File upload & heavy parse endpoints */
const uploadAndParse = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many uploads, please try again later.',
    data: null,
    error: { code: 'RATE_LIMIT', details: null },
  },
});

/** Public vulnerability / metadata lookups */
const publicLookup = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    data: null,
    error: { code: 'RATE_LIMIT', details: null },
  },
});

module.exports = {
  apiGeneral,
  uploadAndParse,
  publicLookup,
};
