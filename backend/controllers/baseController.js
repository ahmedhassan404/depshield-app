const apiRes = require('../utils/apiResponse');
const { userOwnsScan } = require('../services/scanning/pipeline');
const { createError } = require('../utils/errorDefinitions');

/**
 * Base controller with common patterns for scan-related operations
 */
class BaseController {
  /**
   * Common validation and authorization for list-by-scan operations
   * @param {Object} req - Express request
   * @param {string} serviceMethod - The service method to call (e.g., 'listDependenciesByScan')
   * @returns {Object} { success: boolean, data?: any, error?: Object }
   */
  async listByScan(req, serviceMethod) {
    const scanId = req.params.scanId || req.params.id;
    if (!scanId || !require('mongoose').Types.ObjectId.isValid(scanId)) {
      return {
        success: false,
        error: createError('INVALID_SCAN_ID')
      };
    }

    const owns = await userOwnsScan(req.user._id, scanId);
    if (!owns) {
      return {
        success: false,
        error: createError('SCAN_NOT_FOUND')
      };
    }

    try {
      const service = this.getService();
      const data = await service[serviceMethod](scanId);
      return { success: true, data };
    } catch (error) {
      console.error(`[${this.constructor.name}.${serviceMethod}]`, error);
      return {
        success: false,
        error: createError('INTERNAL_ERROR', { details: error.message })
      };
    }
  }

  /**
   * Send success response
   * @param {Object} res - Express response
   * @param {string} message - Success message
   * @param {any} data - Response data
   */
  sendSuccess(res, message, data) {
    return apiRes.success(res, { message, data: { scanId: data.scanId || res.locals.scanId, data } });
  }

  /**
   * Send error response
   * @param {Object} res - Express response
   * @param {Object} error - Error object
   */
  sendError(res, error) {
    return apiRes.error(res, error);
  }

  /**
   * Abstract method to be implemented by subclasses
   * @returns {Object} The service instance
   */
  getService() {
    throw new Error('getService() must be implemented by subclass');
  }
}

module.exports = BaseController;