const { ScanPhase, overallProgress } = require('./scanPhases');

class ScanEmitter {
  /**
   * @param {import('socket.io').Server} io
   * @param {string} scanId
   */
  constructor(io, scanId) {
    this.io = io;
    this.scanId = String(scanId);
    this.nsp = io.of('/scan');
    /** @type {string} */
    this.phase = ScanPhase.INIT;
    /** @type {number} */
    this.lastProgress = 0;
  }

  start() {
    this.nsp.to(this.scanId).emit('scan:start', {
      scanId: this.scanId,
      phase: ScanPhase.INIT,
      timestamp: new Date().toISOString(),
    });
  }

  /**
   * @param {string} phase
   */
  setPhase(phase) {
    const previousPhase = this.phase;
    this.phase = phase;
    this.nsp.to(this.scanId).emit('scan:phase-change', {
      scanId: this.scanId,
      phase,
      previousPhase,
    });
  }

  /**
   * @param {object} opts
   * @param {number} [opts.intraPhase]
   * @param {string} [opts.message]
   * @param {string|null} [opts.currentPackage]
   * @param {number|null} [opts.totalPackages]
   * @param {number|null} [opts.processedPackages]
   */
  progress(opts = {}) {
    const intra = opts.intraPhase != null ? opts.intraPhase : 0;
    const progressPct = overallProgress(this.phase, intra);
    this.lastProgress = progressPct;
    this.nsp.to(this.scanId).emit('scan:progress', {
      scanId: this.scanId,
      phase: this.phase,
      progress: progressPct,
      message: opts.message != null ? String(opts.message) : '',
      currentPackage: opts.currentPackage ?? null,
      totalPackages: opts.totalPackages ?? null,
      processedPackages: opts.processedPackages ?? null,
    });
  }

  /**
   * @param {object} payload — graph, projectId, summary, vulnerabilities, etc.
   */
  complete(payload) {
    const previousPhase = this.phase;
    this.phase = ScanPhase.COMPLETED;
    this.lastProgress = 100;
    this.nsp.to(this.scanId).emit('scan:phase-change', {
      scanId: this.scanId,
      phase: ScanPhase.COMPLETED,
      previousPhase,
    });
    this.nsp.to(this.scanId).emit('scan:complete', {
      scanId: this.scanId,
      phase: ScanPhase.COMPLETED,
      progress: 100,
      ...payload,
    });
  }

  /**
   * @param {{ phase?: string, message?: string, error?: string, progress?: number, partial?: object }} err
   */
  error(err) {
    const message = err.message || err.error || 'Scan failed';
    const phaseBeforeError = this.phase;
    this.phase = ScanPhase.ERROR;
    this.nsp.to(this.scanId).emit('scan:phase-change', {
      scanId: this.scanId,
      phase: ScanPhase.ERROR,
      previousPhase: phaseBeforeError,
    });
    this.nsp.to(this.scanId).emit('scan:error', {
      scanId: this.scanId,
      phase: err.phase || phaseBeforeError,
      error: message,
      progress: err.progress != null ? err.progress : this.lastProgress,
      partial: err.partial,
    });
  }
}

/** @returns {ScanEmitter|null} */
function createScanEmitter(io, scanId) {
  const id = String(scanId || '').trim();
  if (!id || id.length > 128) return null;
  return new ScanEmitter(io, id);
}

module.exports = {
  ScanEmitter,
  createScanEmitter,
};
