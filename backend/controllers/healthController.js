const mongoose = require('mongoose');
const apiRes = require('../utils/apiResponse');

function health(req, res) {
  const dbConnected = mongoose.connection.readyState === 1;
  return apiRes.success(res, {
    message: 'Service healthy',
    data: {
      status: 'ok',
      database: { connected: dbConnected },
      timestamp: new Date().toISOString(),
    },
  });
}

module.exports = { health };
