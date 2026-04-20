/**
 * Shared utilities for graph operations
 */

/**
 * Generates a unique node ID for a dependency
 * @param {Object} dep - Dependency object with name and version
 * @returns {string} Node ID in format "name@version"
 */
function graphNodeId(dep) {
  return `${dep.name}@${dep.version || ''}`;
}

module.exports = {
  graphNodeId,
};