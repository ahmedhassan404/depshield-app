const env = require('../config/env');

function errorHandler(err, _req, res, _next) {
  // eslint-disable-next-line no-console
  console.error('Error:', err);

  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'File size exceeds limit (5MB)',
      data: null,
      error: { code: 'LIMIT_FILE_SIZE', details: null },
    });
  }

  if (err && err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({
      success: false,
      message: 'Too many files',
      data: null,
      error: { code: 'LIMIT_FILE_COUNT', details: null },
    });
  }

  if (err && err.message === 'Only JSON files are allowed') {
    return res.status(400).json({
      success: false,
      message: err.message,
      data: null,
      error: { code: 'INVALID_FILE_TYPE', details: null },
    });
  }

  if (err && err.message && err.message.includes('Unsupported file type')) {
    return res.status(400).json({
      success: false,
      message: err.message,
      data: null,
      error: { code: 'UNSUPPORTED_FILE_TYPE', details: null },
    });
  }

  if (err && err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      data: null,
      error: { code: 'VALIDATION_ERROR', details: messages },
    });
  }

  const exposeMessage = !env.isProduction;
  const message = exposeMessage && err && err.message ? err.message : 'Server error';

  return res.status(500).json({
    success: false,
    message,
    data: null,
    error: { code: 'INTERNAL_ERROR', details: null },
  });
}

module.exports = { errorHandler };
