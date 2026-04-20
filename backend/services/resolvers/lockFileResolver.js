/**
 * Lock File Resolver
 * Adapts existing lock file parsers (PackageLockJsonParser, YarnLockParser, PnpmLockParser)
 * to produce unified ResolvedDependencyTree
 */

const { ResolvedDependencyNode, ResolvedDependencyTree } = require('./index');
const PackageLockJsonParser = require('../graphBuilding/parsers/PackageLockJsonParser');
const YarnLockParser = require('../graphBuilding/parsers/YarnLockParser');
const PnpmLockParser = require('../graphBuilding/parsers/PnpmLockParser');

class LockFileResolver {
  constructor() {
    this.parsers = {
      'package-lock.json': new PackageLockJsonParser(),
      'yarn.lock': new YarnLockParser(),
      'pnpm-lock.yaml': new PnpmLockParser()
    };
  }

  /**
   * Resolve lock file to unified dependency tree
   * @param {string} filePath - Path to lock file
   * @param {object} options
   * @returns {Promise<ResolvedDependencyTree>}
   */
  async resolve(filePath, options = {}) {
    const fileType = options.originalFileType || this._detectFileType(filePath);
    const parser = this.parsers[fileType];

    if (!parser) {
      throw new Error(`Unsupported lock file type: ${fileType}`);
    }

    // Parse lock file using existing parser
    const parsed = await parser.parse(filePath);

    // Convert to unified schema
    return this._convertToResolvedTree(parsed, fileType);
  }

  /**
   * Convert parsed lock file to unified ResolvedDependencyTree
   * @private
   */
  _convertToResolvedTree(parsed, fileType) {
    const dependencies = new Map();
    const now = new Date();

    // Extract project name and version
    const projectName =
      parsed.projectName ||
      parsed.dependencies?.name ||
      parsed.packages?.['']?.name ||
      'unknown';
    const projectVersion =
      parsed.version ||
      parsed.dependencies?.version ||
      parsed.packages?.['']?.version ||
      '0.0.0';

    // Convert packages to unified nodes
    const packages = parsed.packages || parsed.dependencies || {};

    // Task 2: directDependencies is already an array of names — never call Object.keys on it
    const directDeps = new Set(Array.isArray(parsed.directDependencies)
      ? parsed.directDependencies
      : Object.keys(parsed.directDependencies || {})
    );

    // Build node map from packages
    for (const [pkgKey, pkgData] of Object.entries(packages)) {
      if (pkgKey === '' || !pkgData) continue; // Skip root

      const name = pkgData.name || pkgKey;
      const version = pkgData.version || '0.0.0';
      const id = `${name}@${version}`;

      // Determine if direct or transitive
      const isDirect = directDeps.has(name);
      const type = isDirect ? 'direct' : 'transitive';

      // Create node
      const node = new ResolvedDependencyNode({
        id,
        name,
        version,
        type,
        depth: isDirect ? 1 : 2, // placeholder; corrected by BFS inside _linkParentRelationships
        parentIds: [], // Will be set later from dependency tree
        isDevDependency: Boolean(pkgData.isDev || pkgData.dev),
        resolvedAt: now,
        resolutionMethod: 'lock-file',
        metadata: {
          resolved: pkgData.resolved || null,
          integrity: pkgData.integrity || null,
          homepage: pkgData.homepage || null,
          license: pkgData.license || null,
          description: pkgData.description || null
        }
      });

      dependencies.set(id, node);
    }

    // Build parent relationships from dependency tree
    this._linkParentRelationships(dependencies, parsed.dependencyTree, parsed.packages);

    // Create unified tree
    const tree = new ResolvedDependencyTree({
      projectName,
      projectVersion,
      dependencies,
      resolutionStrategy: 'lock-direct',
      originalFileType: fileType,
      sourceMetadata: {
        lockfileVersion: parsed.lockfileVersion || 0,
        requires: parsed.metadata?.requires || false
      }
    });

    return tree;
  }

  /**
   * Link parent-child relationships AND assign correct BFS depths.
   * Task 5: BFS from direct deps (depth=1) outward; depth[child] = depth[parent] + 1.
   * Task 6: every node gets a parentId so edges can be built correctly.
   * @private
   */
  _linkParentRelationships(dependencies, depTree, packages) {
    if (!depTree) return;

    // --- Step 1: build edge maps ---
    // depTree keys may be either "name@version" (new) or plain "name" (old compat)
    // We need to resolve them to node IDs in the dependencies Map.

    const resolveId = (key) => {
      if (dependencies.has(key)) return key;               // exact id match
      const byName = Array.from(dependencies.values()).find(n => n.name === key);
      return byName ? byName.id : null;
    };

    // Build childId → Set<parentId> map from depTree
    const parentOf = new Map(); // childId → Set<parentId>
    for (const [parentKey, childKeys] of Object.entries(depTree)) {
      if (!Array.isArray(childKeys)) continue;
      const parentId = resolveId(parentKey);
      if (!parentId) continue;
      for (const childKey of childKeys) {
        const childId = resolveId(childKey);
        if (childId) {
          if (!parentOf.has(childId)) {
            parentOf.set(childId, new Set());
          }
          parentOf.get(childId).add(parentId);
        }
      }
    }

    // --- Step 2: assign parentIds to every node ---
    for (const [childId, parentIdsSet] of parentOf) {
      const childNode = dependencies.get(childId);
      if (childNode) {
         childNode.parentIds = Array.from(parentIdsSet);
      }
    }

    // --- Step 3: BFS from direct deps to assign correct depths ---
    // Task 5: depth[direct] = 1 (already set), depth[child] = depth[parent] + 1
    const queue = [];
    for (const node of dependencies.values()) {
      if (node.type === 'direct') {
        node.depth = 1;
        queue.push(node);
      }
    }

    // Build children map for BFS traversal
    const childrenOf = new Map(); // parentId → [childId]
    for (const [childId, pIds] of parentOf) {
      for (const pId of pIds) {
        if (!childrenOf.has(pId)) childrenOf.set(pId, []);
        childrenOf.get(pId).push(childId);
      }
    }

    let head = 0;
    const visitedBfs = new Set();
    while (head < queue.length) {
      const parent = queue[head++];
      const children = childrenOf.get(parent.id) || [];
      for (const childId of children) {
        if (visitedBfs.has(childId)) continue;
        const child = dependencies.get(childId);
        if (child) {
          child.depth = parent.depth + 1;
          visitedBfs.add(childId);
          queue.push(child);
        }
      }
    }
  }

  /**
   * Detect lock file type from filename
   * @private
   */
  _detectFileType(filePath) {
    const basename = require('path').basename(filePath);
    if (basename === 'package-lock.json') return 'package-lock.json';
    if (basename === 'yarn.lock') return 'yarn.lock';
    if (basename === 'pnpm-lock.yaml') return 'pnpm-lock.yaml';
    throw new Error(`Unknown lock file type: ${basename}`);
  }
}

module.exports = { LockFileResolver };
