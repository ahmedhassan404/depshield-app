'use strict';

const graphService = require('../services/graph');
const apiRes = require('../utils/apiResponse');

async function create(req, res) {
  try {
    const result = await graphService.createGraphForUser(req.user._id, req.body);
    if (!result.ok && result.code === 'DB_UNAVAILABLE') {
      return apiRes.error(res, {
        message: 'Database unavailable; graph was not saved',
        statusCode: 503,
        code: 'DB_UNAVAILABLE',
      });
    }
    return apiRes.success(res, { message: 'Graph created', statusCode: 201, data: { graph: result.graph } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[POST /graphs]', err);
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return apiRes.error(res, { message: 'Validation failed', statusCode: 400, code: 'VALIDATION_ERROR', details: messages });
    }
    return apiRes.error(res, { message: 'Server error storing graph', code: 'INTERNAL_ERROR', details: err.message });
  }
}

async function list(req, res) {
  try {
    const { graphs, total, limit, skip } = await graphService.listGraphsForUser(req.user._id, {
      limit: req.query.limit,
      skip: req.query.skip,
    });
    return apiRes.success(res, { message: 'Graphs retrieved', data: { graphs, total, limit, skip } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[GET /graphs]', err);
    return apiRes.error(res, { message: 'Server error retrieving graphs', code: 'INTERNAL_ERROR' });
  }
}

async function exportCsv(req, res) {
  try {
    const result = await graphService.getGraphCsvForUser(req.user._id, req.params.projectId);
    if (!result.ok) {
      return apiRes.error(res, { message: 'Graph not found', statusCode: 404, code: 'NOT_FOUND' });
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    return res.send(result.csv);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[GET /graphs/:projectId/export/csv]', err);
    return apiRes.error(res, { message: 'Export failed', code: 'INTERNAL_ERROR' });
  }
}

async function getByProjectId(req, res) {
  try {
    const result = await graphService.getGraphByProjectId(req.user._id, req.params.projectId);
    if (!result.ok) {
      return apiRes.error(res, { message: 'Graph not found', statusCode: 404, code: 'NOT_FOUND' });
    }
    return apiRes.success(res, { message: 'Graph retrieved', data: result.payload });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[GET /graphs/:projectId]', err);
    return apiRes.error(res, { message: 'Server error retrieving graph', code: 'INTERNAL_ERROR' });
  }
}

async function update(req, res) {
  try {
    const result = await graphService.updateGraphProjectName(req.user._id, req.params.projectId, req.body);
    if (!result.ok && result.code === 'NO_VALID_FIELDS') {
      return apiRes.error(res, { message: 'No valid fields to update', statusCode: 400, code: 'VALIDATION_ERROR' });
    }
    if (!result.ok) {
      return apiRes.error(res, { message: 'Graph not found', statusCode: 404, code: 'NOT_FOUND' });
    }
    return apiRes.success(res, { message: 'Graph updated', data: { graph: result.graph } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[PUT /graphs/:projectId]', err);
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map((e) => e.message);
      return apiRes.error(res, { message: 'Validation failed', statusCode: 400, code: 'VALIDATION_ERROR', details: messages });
    }
    return apiRes.error(res, { message: 'Server error updating graph', code: 'INTERNAL_ERROR' });
  }
}

async function remove(req, res) {
  try {
    const result = await graphService.deleteGraphForUser(req.user._id, req.params.projectId);
    if (!result.ok) {
      return apiRes.error(res, { message: 'Graph not found', statusCode: 404, code: 'NOT_FOUND' });
    }
    return apiRes.success(res, { message: 'Graph deleted successfully' });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[DELETE /graphs/:projectId]', err);
    return apiRes.error(res, { message: 'Server error deleting graph', code: 'INTERNAL_ERROR' });
  }
}

module.exports = {
  create,
  list,
  exportCsv,
  getByProjectId,
  update,
  remove,
};
