const BaseController = require('./baseController');
const { getAnalysisByScan } = require('../services/dependencyService');

class AnalysisController extends BaseController {
  getService() {
    return { getAnalysisByScan };
  }

  async listByScan(req, res) {
    const result = await this.listByScan(req, 'getAnalysisByScan');
    if (!result.success) {
      return this.sendError(res, result.error);
    }
    return this.sendSuccess(res, 'Analysis retrieved', { analysis: result.data });
  }
}

const controller = new AnalysisController();

module.exports = { listByScan: controller.listByScan.bind(controller) };
