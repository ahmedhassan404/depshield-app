/**
 * Centralized history logging service
 * Provides consistent logging across the application
 */

const { appendHistoryLog } = require('../scanning/history');

class HistoryLogger {
  /**
   * Log a scan upload event
   * @param {Object} params - Log parameters
   * @param {string} params.userId - User ID
   * @param {string} params.projectId - Project ID
   * @param {string} params.scanId - Scan ID
   * @param {Object} params.metadata - Additional metadata
   */
  async logUpload(params) {
    return appendHistoryLog({
      userId: params.userId,
      actionType: 'UPLOAD',
      projectId: params.projectId,
      scanId: params.scanId,
      metadata: params.metadata || {}
    });
  }

  /**
   * Log a scan completion event
   * @param {Object} params - Log parameters
   * @param {string} params.userId - User ID
   * @param {string} params.projectId - Project ID
   * @param {string} params.scanId - Scan ID
   * @param {Object} params.metadata - Additional metadata
   */
  async logScan(params) {
    return appendHistoryLog({
      userId: params.userId,
      actionType: 'SCAN',
      projectId: params.projectId,
      scanId: params.scanId,
      metadata: params.metadata || {}
    });
  }

  /**
   * Log a graph creation event
   * @param {Object} params - Log parameters
   * @param {string} params.userId - User ID
   * @param {string} params.projectId - Project ID
   * @param {string} params.scanId - Scan ID
   * @param {Object} params.metadata - Additional metadata
   */
  async logGraph(params) {
    return appendHistoryLog({
      userId: params.userId,
      actionType: 'GRAPH',
      projectId: params.projectId,
      scanId: params.scanId,
      metadata: params.metadata || {}
    });
  }
}

const historyLogger = new HistoryLogger();

module.exports = historyLogger;