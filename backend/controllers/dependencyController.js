const BaseController = require('./baseController');
const { listDependenciesByScan } = require('../services/dependencyService');

class DependencyController extends BaseController {
  getService() {
    return { listDependenciesByScan };
  }

  async listByScan(req, res) {
    const result = await this.listByScan(req, 'listDependenciesByScan');
    if (!result.success) {
      return this.sendError(res, result.error);
    }
    return this.sendSuccess(res, 'Dependencies retrieved', { dependencies: result.data });
  }
}

const controller = new DependencyController();

module.exports = { listByScan: controller.listByScan.bind(controller) };
