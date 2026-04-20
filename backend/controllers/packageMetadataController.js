const { getPackageMetadataSummary } = require('../services/npm/metadata');
const { isLikelyTyposquat } = require('../utils/riskScoring');
const apiRes = require('../utils/apiResponse');

async function getByName(req, res) {
  const rawParam = req.params.name;
  const name = decodeURIComponent(String(rawParam || '').trim());

  const result = await getPackageMetadataSummary(name);
  if (!result.ok) {
    return apiRes.error(res, { message: result.error, statusCode: result.status, code: 'LOOKUP_FAILED' });
  }

  return apiRes.success(res, {
    message: 'Package metadata retrieved',
    data: {
      metadata: result.metadata,
      cached: result.cached,
      database: result.database,
    },
  });
}

async function checkTyposquat(req, res) {
  const rawParam = req.params.name;
  const name = decodeURIComponent(String(rawParam || '').trim());

  if (!name) {
    return apiRes.error(res, { message: 'Package name missing', statusCode: 400, code: 'VALIDATION_ERROR' });
  }

  // C2 fix: isLikelyTyposquat is now properly exported from riskScoring
  const result = isLikelyTyposquat(name);

  return apiRes.success(res, {
    message: 'Typosquat check complete',
    data: { isTyposquat: !!result, name },
  });
}

module.exports = {
  getByName,
  checkTyposquat,
};
