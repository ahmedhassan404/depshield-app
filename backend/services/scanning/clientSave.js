'use strict';

const Graph = require('../../models/Graph');
const { recordCompletedScan } = require('./history');

async function saveClientScan(userId, body) {
  const {
    projectId,
    mongoProjectId,
    clientScanId,
    projectName,
    fileType,
    graph,
    summary,
    status,
    errorMessage,
    sourceFilename,
  } = body || {};

  if (!projectId || String(projectId).trim() === '') {
    return { ok: false, code: 'MISSING_PROJECT_ID' };
  }

  const st = status === 'failed' || status === 'processing' ? status : 'completed';
  if (st === 'completed' && (!graph || !Array.isArray(graph.nodes))) {
    return { ok: false, code: 'MISSING_GRAPH' };
  }

  const owns = await Graph.exists({ projectId, ownerId: userId });
  if (!owns) {
    return { ok: false, code: 'FORBIDDEN' };
  }

  const safeGraph =
    st === 'failed' ? (graph && Array.isArray(graph.nodes) ? graph : { nodes: [], edges: [] }) : graph;

  const scan = await recordCompletedScan({
    userId,
    projectId: String(projectId).trim(),
    mongoProjectId: mongoProjectId || null,
    clientScanId: clientScanId ? String(clientScanId).trim() : null,
    projectName,
    sourceFilename,
    fileType,
    graph: safeGraph || { nodes: [], edges: [] },
    summary: summary || {},
    status: st,
    errorMessage: st === 'failed' ? errorMessage || 'Scan failed' : null,
  });

  return {
    ok: true,
    scan,
    responseScan: {
      scanId: scan._id.toString(),
      projectId: String(scan.projectId),
      status: scan.status,
      overallScore: scan.overallScore,
      reportLinks: scan.reportLinks,
    },
  };
}

module.exports = {
  saveClientScan,
};
