const projectService = require('../services/projectService');
const apiRes = require('../utils/apiResponse');

async function createProject(req, res) {
  try {
    const result = await projectService.createProject(req.user._id, req.body || {});
    if (!result.ok) {
      return apiRes.error(res, { message: 'name is required', statusCode: 400, code: 'VALIDATION_ERROR' });
    }
    return apiRes.success(res, { message: 'Project created', statusCode: 201, data: { project: result.project } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[projectController.create]', err);
    return apiRes.error(res, { message: 'Failed to create project', code: 'INTERNAL_ERROR' });
  }
}

async function listProjects(req, res) {
  try {
    const { projects } = await projectService.listProjectsForUser(req.user._id);
    return apiRes.success(res, { message: 'Projects retrieved', data: { projects } });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[projectController.list]', err);
    return apiRes.error(res, { message: 'Failed to list projects', code: 'INTERNAL_ERROR' });
  }
}

module.exports = {
  createProject,
  listProjects,
};
