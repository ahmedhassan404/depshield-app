/**
 * Unified Graph Builder
 * Takes a ResolvedDependencyTree and converts it to vis.js compatible graph format
 * This is the SINGLE implementation used for all dependency sources
 */

const { ResolvedDependencyTree } = require('../resolvers/index');

class UnifiedGraphBuilder {
  /**
   * Build vis.js graph from unified dependency tree
   * Used for ALL inputs (package.json, package-lock.json, yarn.lock, pnpm-lock.yaml)
   *
   * @param {ResolvedDependencyTree} resolvedTree
   * @returns {object} { nodes: [], edges: [] }
   */
  static buildVisGraph(resolvedTree) {
    if (!(resolvedTree instanceof ResolvedDependencyTree)) {
      throw new Error('Input must be a ResolvedDependencyTree');
    }

    // Validate tree before building
    const validation = resolvedTree.validate();
    if (!validation.valid) {
      throw new Error(`Invalid dependency tree: ${validation.errors.join('; ')}`);
    }

    const nodes = [];
    const edges = [];

    // 1. Create root node
    nodes.push({
      id: resolvedTree.projectName,
      label: resolvedTree.projectName,
      name: resolvedTree.projectName,
      type: 'root',
      version: resolvedTree.projectVersion,
      status: 'unknown',
      color: '#748FFC',
      size: 40,
      font: { color: '#fff', size: 16 },
      metadata: {
        isRoot: true,
        resolutionStrategy: resolvedTree.resolutionStrategy,
        resolvedAt: resolvedTree.resolvedAt
      }
    });

    // 2. Create nodes for all dependencies
    for (const dep of resolvedTree.dependencies.values()) {
      const node = {
        id: dep.id,
        label: dep.name,
        name: dep.name,
        type: 'dependency',
        version: dep.version,
        status: 'unknown', // Will be updated after vulnerability scan
        color: '#FFD93D', // Default unknown color
        size: 30,
        font: { color: '#fff', size: 14 },
        metadata: {
          isDevDependency: dep.isDevDependency,
          resolutionMethod: dep.resolutionMethod,
          resolvedAt: dep.resolvedAt,
          name: dep.name,
          version: dep.version,
          type: dep.type,
          depth: dep.depth,
          ...dep.metadata
        }
      };

      nodes.push(node);
    }

    // 3. Create edges
    const adjacency = resolvedTree.buildAdjacencyMap();

    // Edges from root to direct dependencies
    const directDeps = resolvedTree.getDirect();
    for (const dep of directDeps) {
      edges.push({
        from: resolvedTree.projectName,
        to: dep.id,
        label: dep.version,
        arrows: 'to',
        color: { color: '#666' },
        width: 4,
        type: 'direct',
        isDevDependency: dep.isDevDependency,
        dependencyKind: 'direct'
      });
    }

    // Edges between dependencies
    for (const dep of resolvedTree.dependencies.values()) {
      if (dep.parentIds && dep.parentIds.length > 0 && dep.type !== 'direct') {
        for (const parentId of dep.parentIds) {
          edges.push({
            from: parentId,
            to: dep.id,
            label: dep.version,
            arrows: 'to',
            color: { color: '#999' },
            width: 1.5,
            type: 'transitive',
            isDevDependency: dep.isDevDependency,
            dependencyKind: 'transitive'
          });
        }
      }
    }

    return { nodes, edges };
  }

  /**
   * Build a graph summary for comparison
   * Useful for detecting if two graphs are identical
   *
   * @param {object} graph - vis.js graph { nodes, edges }
   * @returns {object} summary
   */
  static getGraphSignature(graph) {
    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
      throw new Error('Invalid graph format');
    }

    // Build dependency list sorted for deterministic comparison
    const deps = graph.nodes
      .filter(n => n.type !== 'root')
      .map(n => `${n.name}@${n.version}`)
      .sort();

    // Build edge list sorted
    const edgeList = graph.edges
      .filter(e => e.from !== graph.nodes[0].id || graph.nodes[0].type === 'root')
      .map(e => `${e.from}->${e.to}`)
      .sort();

    return {
      nodeCount: graph.nodes.length,
      edgeCount: graph.edges.length,
      directDependencies: graph.edges.filter(e => e.type === 'direct').length,
      transitiveDependencies: graph.edges.filter(e => e.type === 'transitive').length,
      devDependencies: graph.edges.filter(e => e.isDevDependency).length,
      dependencies: deps,
      edges: edgeList,
      checksum: this._hashGraphSignature(deps, edgeList)
    };
  }

  /**
   * Compare two graphs for equality
   * @returns {boolean}
   */
  static graphsEqual(graph1, graph2) {
    const sig1 = this.getGraphSignature(graph1);
    const sig2 = this.getGraphSignature(graph2);

    return (
      sig1.nodeCount === sig2.nodeCount &&
      sig1.edgeCount === sig2.edgeCount &&
      sig1.directDependencies === sig2.directDependencies &&
      sig1.checksum === sig2.checksum
    );
  }

  /**
   * Simple hash for graph signature
   * @private
   */
  static _hashGraphSignature(deps, edges) {
    const crypto = require('crypto');
    const combined = deps.join('|') + '||' + edges.join('|');
    return crypto
      .createHash('sha256')
      .update(combined)
      .digest('hex')
      .substring(0, 16);
  }
}

module.exports = { UnifiedGraphBuilder };
