'use strict';

const historyService = require('../services/history/historyService');
const apiRes = require('../utils/apiResponse');

async function getUserHistory(req, res) {
  try {
    const paramId = String(req.params.userId);
    if (String(req.user._id) !== paramId) {
      return apiRes.error(res, { message: 'Forbidden', statusCode: 403, code: 'FORBIDDEN' });
    }
    const { projects } = await historyService.getUserHistory(req.user._id);
    return apiRes.success(res, { message: 'User history retrieved', data: { projects } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[GET /history/user/:userId]', err);
    return apiRes.error(res, { message: 'Failed to load user history', code: 'INTERNAL_ERROR' });
  }
}

async function getProjectHistory(req, res) {
  try {
    const result = await historyService.getProjectHistory(req.user._id, req.params.projectId);
    if (!result.ok) {
      return apiRes.error(res, { message: 'Project not found', statusCode: 404, code: 'NOT_FOUND' });
    }
    return apiRes.success(res, {
      message: 'Project history retrieved',
      data: { project: result.project, scans: result.scans },
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[GET /history/project/:projectId]', err);
    return apiRes.error(res, { message: 'Failed to load project history', code: 'INTERNAL_ERROR' });
  }
}

async function postLog(req, res) {
  try {
    const { actionType, projectId, scanId, metadata } = req.body || {};
    const result = await historyService.appendClientHistoryLog(req.user._id, {
      actionType,
      projectId,
      scanId,
      metadata,
    });
    if (!result.ok && result.code === 'INVALID_SCAN_ID') {
      return apiRes.error(res, { message: 'Invalid scanId', statusCode: 400, code: 'VALIDATION_ERROR' });
    }
    return apiRes.success(res, { message: 'Log created', statusCode: 201, data: { log: result.log } });
  } catch (err) {
    const msg = err?.message || 'Failed to log action';
    const status = msg.includes('Invalid actionType') ? 400 : 500;
    // eslint-disable-next-line no-console
    console.error('[POST /history/log]', err);
    return apiRes.error(res, { message: msg, statusCode: status, code: 'INTERNAL_ERROR' });
  }
}

module.exports = {
  getUserHistory,
  getProjectHistory,
  postLog,
};
