const crypto = require('crypto');
const mongoose = require('mongoose');
const Graph = require('../../models/Graph');

function createProjectId() {
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return crypto.randomBytes(16).toString('hex');
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

function normalizeGraphArray(value, fieldName) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        console.warn(`[graphPersistence] Parsed stringified ${fieldName} into array`);
        return parsed;
      }
    } catch (parseError) {
      console.warn(`[graphPersistence] Failed to parse ${fieldName} string; storing empty array instead`, parseError.message);
    }
  }

  return [];
}

async function saveGraphDocument({
  projectId,
  projectName,
  fileType,
  version,
  graph,
  summary,
  metadata,
  ownerId = null,
}) {
  if (!isDatabaseConnected()) {
    console.warn('[graphPersistence] MongoDB not connected; skipping graph save');
    return null;
  }

  const nodes = normalizeGraphArray(graph?.nodes, 'nodes');
  const edges = normalizeGraphArray(graph?.edges, 'edges');

  const graphDoc = new Graph({
    projectId: projectId || createProjectId(),
    projectName,
    fileType,
    version,
    nodes,
    edges,
    summary,
    metadata,
    ownerId: ownerId || null,
  });

  await graphDoc.save();
  return graphDoc.projectId;
}

module.exports = {
  createProjectId,
  saveGraphDocument,
  isDatabaseConnected,
};
