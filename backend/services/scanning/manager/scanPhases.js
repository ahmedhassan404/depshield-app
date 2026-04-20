/**
 * Scan lifecycle phases (state machine)
 * @readonly
 * @enum {string}
 */
const ScanPhase = {
  INIT: 'INIT',
  PARSING: 'PARSING',
  RESOLVING_DEPENDENCIES: 'RESOLVING_DEPENDENCIES',
  BUILDING_GRAPH: 'BUILDING_GRAPH',
  COLLECTING_METADATA: 'COLLECTING_METADATA',
  SCANNING_VULNERABILITIES: 'SCANNING_VULNERABILITIES',
  ANALYZING: 'ANALYZING',
  COMPLETED: 'COMPLETED',
  ERROR: 'ERROR',
};

/**
 * Phase weight ranges for overall progress (percent 0–100).
 * Parsing 5, Resolving 40, Graph 15, Metadata 10, Scanning 20, Finalizing 9 → 99 + INIT 1 = 100
 */
const PHASE_PROGRESS = [
  [ScanPhase.INIT, 0, 1],
  [ScanPhase.PARSING, 1, 6],
  [ScanPhase.RESOLVING_DEPENDENCIES, 6, 46],
  [ScanPhase.BUILDING_GRAPH, 46, 61],
  [ScanPhase.COLLECTING_METADATA, 61, 71],
  [ScanPhase.SCANNING_VULNERABILITIES, 71, 91],
  [ScanPhase.ANALYZING, 91, 100],
];

/**
 * @param {string} phase
 * @param {number} intraPhase01 - 0..1 within current phase
 * @returns {number} 0-100
 */
function overallProgress(phase, intraPhase01 = 0) {
  const t = Math.max(0, Math.min(1, Number(intraPhase01) || 0));
  const row = PHASE_PROGRESS.find((r) => r[0] === phase);
  if (!row) {
    if (phase === ScanPhase.COMPLETED) return 100;
    if (phase === ScanPhase.ERROR) return Math.min(100, Math.round(t * 100));
    return Math.round(t * 100);
  }
  const start = row[1];
  const end = row[2];
  return Math.min(100, Math.round(start + (end - start) * t));
}

module.exports = {
  ScanPhase,
  PHASE_PROGRESS,
  overallProgress,
};
