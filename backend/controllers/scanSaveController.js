'use strict';

const { saveClientScan } = require('../services/scanning/clientSave');
const apiRes = require('../utils/apiResponse');

async function saveScan(req, res) {
  try {
    const result = await saveClientScan(req.user._id, req.body);
    if (!result.ok && result.code === 'MISSING_PROJECT_ID') {
      return apiRes.error(res, { message: 'projectId is required', statusCode: 400, code: 'VALIDATION_ERROR' });
    }
    if (!result.ok && result.code === 'MISSING_GRAPH') {
      return apiRes.error(res, { message: 'graph.nodes is required for completed scans', statusCode: 400, code: 'VALIDATION_ERROR' });
    }
    if (!result.ok && result.code === 'FORBIDDEN') {
      return apiRes.error(res, {
        message: 'projectId not found for this user; save aborted',
        statusCode: 403,
        code: 'FORBIDDEN',
      });
    }
    return apiRes.success(res, {
      message: 'Scan saved',
      statusCode: 201,
      data: { scanId: result.scan._id.toString(), scan: result.responseScan },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[POST /scan/save]', err);
    return apiRes.error(res, { message: 'Failed to save scan', code: 'INTERNAL_ERROR' });
  }
}

module.exports = {
  saveScan,
};
