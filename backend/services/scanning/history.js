const mongoose = require('mongoose');
const Scan = require('../../models/Scan');
const HistoryLog = require('../../models/HistoryLog');
const Project = require('../../models/Project');
const {
  countVulnerabilitySeverities,
  overallScoreFromBuckets,
  dependencyCountFrom,
  summarizePackageRiskBuckets,
} = require('../scan/riskSummary');

function buildReportLinks(graphProjectKey) {
  return {
    graphJson: `/api/graphs/${graphProjectKey}`,
    exportCsv: `/api/graphs/${graphProjectKey}/export/csv`,
    sbom: null,
  };
}

/**
 * Persist a scan row from an existing client-side graph (legacy /api/graphs POST, /api/scan/save).
 */
async function recordCompletedScan({
  userId,
  projectId: graphProjectKey,
  mongoProjectId,
  clientScanId: _clientScanId,
  projectName,
  sourceFilename: _sourceFilename,
  fileType,
  scanType,
  graph,
  summary,
  status = 'completed',
  errorMessage: _errorMessage,
}) {
  if (!userId || !graphProjectKey) return null;

  let projectDoc = null;
  if (mongoProjectId && mongoose.Types.ObjectId.isValid(mongoProjectId)) {
    projectDoc = await Project.findOne({ _id: mongoProjectId, userId }).exec();
  }
  if (!projectDoc) {
    projectDoc = await Project.findOne({ userId }).sort({ createdAt: 1 }).exec();
  }
  if (!projectDoc) {
    projectDoc = await Project.create({
      userId,
      name: projectName && String(projectName).trim() ? String(projectName).trim() : 'Default',
      description: '',
    });
  }

  const nodes = graph?.nodes || [];
  const pkgBuckets = summarizePackageRiskBuckets(nodes);
  const vulnCounts = countVulnerabilitySeverities(nodes);
  const depCount = dependencyCountFrom(summary, graph);
  const overallScore = overallScoreFromBuckets(
    pkgBuckets.safeCount,
    pkgBuckets.suspiciousCount,
    pkgBuckets.highRiskCount
  );

  const st = status === 'failed' || status === 'processing' ? status : 'completed';

  const doc = await Scan.create({
    userId,
    projectId: projectDoc._id,
    status: st,
    scanType: scanType || null,
    dependencyCount: st === 'completed' ? depCount : 0,
    highRiskCount: vulnCounts.highRiskCount,
    mediumRiskCount: vulnCounts.mediumRiskCount,
    lowRiskCount: vulnCounts.lowRiskCount,
    overallScore: st === 'completed' ? overallScore : 0,
    reportLinks: st === 'completed' ? buildReportLinks(graphProjectKey) : {},
  });

  if (st === 'completed') {
    await Project.findByIdAndUpdate(projectDoc._id, { lastScanId: doc._id });
  }

  return doc;
}

async function appendHistoryLog({ userId, actionType, projectId, scanId, metadata }) {
  const upper = String(actionType || '').toUpperCase();
  const allowed = ['UPLOAD', 'SCAN', 'EXPORT', 'VIEW'];
  if (!allowed.includes(upper)) {
    throw new Error(`Invalid actionType: ${actionType}`);
  }
  return HistoryLog.create({
    userId,
    actionType: upper,
    projectId: projectId || null,
    scanId: scanId || null,
    metadata: metadata && typeof metadata === 'object' ? metadata : {},
  });
}

async function logUploadAndScan(userId, projectId, scanDocId) {
  await appendHistoryLog({ userId, actionType: 'UPLOAD', projectId, scanId: scanDocId });
  await appendHistoryLog({ userId, actionType: 'SCAN', projectId, scanId: scanDocId });
}

module.exports = {
  buildReportLinks,
  recordCompletedScan,
  appendHistoryLog,
  logUploadAndScan,
};
