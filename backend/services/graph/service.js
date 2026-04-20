'use strict';

const DependencyGraph = require('../../models/Graph');
const HistoryLog = require('../../models/HistoryLog');
const { saveGraphDocument } = require('./graphPersistence');
const { recordCompletedScan, appendHistoryLog } = require('../scanning/history');
const historyLogger = require('../history/historyLogger');
const { deleteScansForGraphKey } = require('../scanning/pipeline');

async function createGraphForUser(userId, body) {
  const { projectId, mongoProjectId, projectName, fileType, version, nodes, edges, summary, metadata } =
    body;

  const finalProjectId = await saveGraphDocument({
    ownerId: userId,
    projectId,
    projectName,
    fileType,
    version,
    graph: { nodes, edges },
    summary,
    metadata,
  });

  if (!finalProjectId) {
    return { ok: false, code: 'DB_UNAVAILABLE' };
  }

  const savedGraph = await DependencyGraph.findOne({
    projectId: finalProjectId,
    ownerId: userId,
  }).lean();

  try {
    const scanDoc = await recordCompletedScan({
      userId,
      projectId: finalProjectId,
      mongoProjectId: mongoProjectId || null,
      clientScanId: null,
      projectName: savedGraph.projectName,
      sourceFilename: null,
      fileType: savedGraph.fileType,
      graph: { nodes: savedGraph.nodes, edges: savedGraph.edges },
      summary: savedGraph.summary,
      status: 'completed',
    });
    if (scanDoc) {
      await historyLogger.logScan({
        userId,
        projectId: finalProjectId,
        scanId: scanDoc._id,
      });
    }
  } catch (histErr) {
    // eslint-disable-next-line no-console
    console.error('[graphService.create] scan history:', histErr.message);
  }

  return { ok: true, graph: savedGraph };
}

async function listGraphsForUser(userId, { limit, skip }) {
  const lim = Math.min(200, Math.max(1, Number(limit) || 50));
  const sk = Math.max(0, Number(skip) || 0);

  const [graphs, total] = await Promise.all([
    DependencyGraph.find({ ownerId: userId })
      .select('projectId projectName fileType summary createdAt')
      .sort({ createdAt: -1 })
      .skip(sk)
      .limit(lim)
      .lean(),
    DependencyGraph.countDocuments({ ownerId: userId }),
  ]);

  return { graphs, total, limit: lim, skip: sk };
}

async function getGraphCsvForUser(userId, projectId) {
  const graph = await DependencyGraph.findOne({
    projectId,
    ownerId: userId,
  }).lean();

  if (!graph) {
    return { ok: false, code: 'NOT_FOUND' };
  }

  const rows = [['package', 'version', 'status']];
  for (const n of graph.nodes || []) {
    if (n.type === 'root') continue;
    rows.push([
      String(n.id || '').replace(/"/g, '""'),
      String(n.version || '').replace(/"/g, '""'),
      String(n.status || 'unknown').replace(/"/g, '""'),
    ]);
  }

  const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\r\n');
  return { ok: true, csv, filename: `deps-${projectId}.csv` };
}

async function getGraphByProjectId(userId, projectId) {
  const graph = await DependencyGraph.findOne({
    projectId,
    ownerId: userId,
  }).lean();

  if (!graph) {
    return { ok: false, code: 'NOT_FOUND' };
  }

  return {
    ok: true,
    payload: {
      graph: { nodes: graph.nodes, edges: graph.edges },
      summary: graph.summary,
      projectName: graph.projectName,
      fileType: graph.fileType,
      createdAt: graph.createdAt,
    },
  };
}

async function updateGraphProjectName(userId, projectId, body) {
  const { projectName } = body || {};
  const update = {};
  if (projectName != null && String(projectName).trim() !== '') {
    update.projectName = String(projectName).trim();
  }

  if (Object.keys(update).length === 0) {
    return { ok: false, code: 'NO_VALID_FIELDS' };
  }

  const graph = await DependencyGraph.findOneAndUpdate(
    { projectId, ownerId: userId },
    { $set: update },
    { new: true, runValidators: true }
  ).lean();

  if (!graph) {
    return { ok: false, code: 'NOT_FOUND' };
  }

  return { ok: true, graph };
}

async function deleteGraphForUser(userId, projectId) {
  const result = await DependencyGraph.deleteOne({
    projectId,
    ownerId: userId,
  });

  if (result.deletedCount === 0) {
    return { ok: false, code: 'NOT_FOUND' };
  }

  await deleteScansForGraphKey(userId, projectId);
  await HistoryLog.deleteMany({ projectId, userId });

  return { ok: true };
}

module.exports = {
  createGraphForUser,
  listGraphsForUser,
  getGraphCsvForUser,
  getGraphByProjectId,
  updateGraphProjectName,
  deleteGraphForUser,
};
