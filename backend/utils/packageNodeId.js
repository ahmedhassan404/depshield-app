/**
 * Node ids use the form "name@version" (scoped: "@scope/pkg@1.0.0").
 */
function makePackageNodeId(packageName, version) {
  return `${packageName}@${version}`;
}

/**
 * @param {string} nodeId
 * @returns {{ name: string; version: string } | null}
 */
function parsePackageNodeId(nodeId) {
  if (!nodeId || typeof nodeId !== 'string') return null;
  const last = nodeId.lastIndexOf('@');
  if (last <= 0) return null;
  const name = nodeId.slice(0, last);
  const version = nodeId.slice(last + 1);
  if (!name || !version) return null;
  return { name, version };
}

module.exports = { makePackageNodeId, parsePackageNodeId };
