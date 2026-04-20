/**
 * Unified Dependency Resolution Schema
 * Provides a single internal representation for dependencies from any source
 * (package.json, package-lock.json, yarn.lock, pnpm-lock.yaml)
 */

/**
 * Represents a single resolved dependency with exact version and metadata
 */
class ResolvedDependencyNode {
  constructor({
    id,              // Unique ID: "name@version"
    name,            // Package name
    version,         // Exact resolved version (no ranges)
    type,            // 'root' | 'direct' | 'transitive'
    depth,           // Depth in tree (0 = root, 1+ = others)
    parentIds = [],  // Array of parent node IDs (empty for root and direct deps)
    isDevDependency, // Boolean: is this a dev dependency
    resolvedAt,      // Timestamp of resolution
    resolutionMethod, // 'npm-registry' | 'lock-file' | 'fallback'
    metadata = {}    // Additional metadata from source
  }) {
    this.id = id;
    this.name = name;
    this.version = version;
    this.type = type;
    this.depth = depth;
    this.parentIds = Array.isArray(parentIds) ? parentIds : (parentIds ? [parentIds] : []);
    this.isDevDependency = isDevDependency;
    this.resolvedAt = resolvedAt;
    this.resolutionMethod = resolutionMethod;
    this.metadata = metadata;
  }

  /**
   * Convert to vis.js compatible format
   */
  toVisNode() {
    const statusMap = {
      'vulnerable': '#FF6B6B',
      'safe': '#51CF66',
      'unknown': '#FFD93D'
    };

    return {
      id: this.id,
      label: this.name,
      name: this.name,
      type: this.type === 'root' ? 'root' : 'dependency',
      version: this.version,
      status: 'unknown', // Updated after vulnerability scan
      color: this.type === 'root' ? '#748FFC' : statusMap['unknown'],
      size: this.type === 'root' ? 40 : 30,
      font: {
        color: '#fff',
        size: this.type === 'root' ? 16 : 14
      },
      metadata: {
        isDevDependency: this.isDevDependency,
        resolutionMethod: this.resolutionMethod,
        resolvedAt: this.resolvedAt,
        ...this.metadata
      }
    };
  }
}

/**
 * Unified dependency tree from any source
 * Ensures consistent internal representation before scanning
 */
class ResolvedDependencyTree {
  constructor({
    projectName,
    projectVersion,
    dependencies,        // Map<id: string, ResolvedDependencyNode>
    resolutionStrategy,  // 'npm-resolve' | 'lock-direct'
    originalFileType,    // 'package.json' | 'package-lock.json' | 'yarn.lock' | 'pnpm-lock.yaml'
    sourceMetadata = {}  // Metadata from source file
  }) {
    this.projectName = projectName || 'unknown';
    this.projectVersion = projectVersion || '0.0.0';
    this.dependencies = dependencies instanceof Map ? dependencies : new Map(dependencies || []);
    this.resolutionStrategy = resolutionStrategy;
    this.originalFileType = originalFileType;
    this.sourceMetadata = sourceMetadata;
    this.resolvedAt = new Date();
  }

  /**
   * Get all direct dependencies
   */
  getDirect() {
    return Array.from(this.dependencies.values()).filter(d => d.type === 'direct');
  }

  /**
   * Get all transitive dependencies
   */
  getTransitive() {
    return Array.from(this.dependencies.values()).filter(d => d.type === 'transitive');
  }

  /**
   * Get all dependencies at specific depth
   */
  getByDepth(depth) {
    return Array.from(this.dependencies.values()).filter(d => d.depth === depth);
  }

  /**
   * Get maximum depth in tree
   */
  getMaxDepth() {
    if (this.dependencies.size === 0) return 0;
    return Math.max(...Array.from(this.dependencies.values()).map(d => d.depth));
  }

  /**
   * Build adjacency map for graph construction
   */
  buildAdjacencyMap() {
    const adjacency = new Map();
    for (const dep of this.dependencies.values()) {
      const pIds = dep.parentIds.length > 0 ? dep.parentIds : ['root'];
      for (const pId of pIds) {
        if (!adjacency.has(pId)) {
          adjacency.set(pId, []);
        }
        adjacency.get(pId).push(dep);
      }
    }
    return adjacency;
  }

  /**
   * Validate tree integrity
   */
  validate() {
    const errors = [];

    if (!this.projectName) {
      errors.push('Project name is required');
    }

    // Check for circular references
    const visited = new Set();
    const visiting = new Set();

    const checkCycle = (nodeId) => {
      if (visiting.has(nodeId)) {
        errors.push(`Circular dependency detected: ${nodeId}`);
        return false;
      }
      if (visited.has(nodeId)) return true;

      visiting.add(nodeId);
      const node = this.dependencies.get(nodeId);
      if (node && node.parentIds) {
        for (const pId of node.parentIds) {
          checkCycle(pId);
        }
      }
      visiting.delete(nodeId);
      visited.add(nodeId);
      return true;
    };

    for (const nodeId of this.dependencies.keys()) {
      checkCycle(nodeId);
    }

    // Check all parent references exist
    for (const dep of this.dependencies.values()) {
      for (const pId of dep.parentIds) {
        if (dep.type !== 'direct' && !this.dependencies.has(pId)) {
          errors.push(`Parent reference broken for ${dep.id}: parent ${pId} not found`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Convert to summary for comparison
   */
  getSummary() {
    return {
      projectName: this.projectName,
      projectVersion: this.projectVersion,
      resolutionStrategy: this.resolutionStrategy,
      originalFileType: this.originalFileType,
      totalDependencies: this.dependencies.size,
      directDependencies: this.getDirect().length,
      transitiveDependencies: this.getTransitive().length,
      maxDepth: this.getMaxDepth(),
      devDependencies: Array.from(this.dependencies.values()).filter(d => d.isDevDependency).length,
      resolvedAt: this.resolvedAt
    };
  }
}

module.exports = {
  ResolvedDependencyNode,
  ResolvedDependencyTree
};
