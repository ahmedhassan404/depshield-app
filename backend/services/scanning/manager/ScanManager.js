const { createScanEmitter } = require('./ScanEmitter');

/**
 * Holds Socket.IO reference for scan rooms. Emission is done via ScanEmitter from upload/scan routes.
 */
class ScanManager {
  /** @param {import('socket.io').Server} io */
  constructor(io) {
    this.io = io;
  }

  /** @param {string|null|undefined} scanId */
  createEmitter(scanId) {
    return createScanEmitter(this.io, scanId);
  }
}

module.exports = ScanManager;
