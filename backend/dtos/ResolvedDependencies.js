/**
 * Data Transfer Object for resolved dependencies
 * Immutable representation of dependency resolution results
 */

class ResolvedDependencies {
  constructor({
    projectName,
    projectVersion,
    dependencies,
    resolutionStrategy,
    resolutionMethod,
    sourceMetadata = {}
  }) {
    // Immutable properties
    Object.defineProperties(this, {
      projectName: { value: projectName, writable: false },
      projectVersion: { value: projectVersion, writable: false },
      dependencies: { value: new Map(dependencies), writable: false }, // Map of depId -> depData
      resolutionStrategy: { value: resolutionStrategy, writable: false },
      resolutionMethod: { value: resolutionMethod, writable: false },
      sourceMetadata: { value: { ...sourceMetadata }, writable: false },
    });
  }

  /**
   * Get maximum dependency depth
   * @returns {number}
   */
  getMaxDepth() {
    let maxDepth = 0;
    for (const dep of this.dependencies.values()) {
      if (dep.depth > maxDepth) maxDepth = dep.depth;
    }
    return maxDepth;
  }

  /**
   * Get total number of dependencies
   * @returns {number}
   */
  getTotalCount() {
    return this.dependencies.size;
  }

  /**
   * Create a new instance with modified data (immutable update)
   * @param {Object} updates
   * @returns {ResolvedDependencies}
   */
  update(updates) {
    return new ResolvedDependencies({
      projectName: this.projectName,
      projectVersion: this.projectVersion,
      dependencies: this.dependencies,
      resolutionStrategy: this.resolutionStrategy,
      resolutionMethod: this.resolutionMethod,
      sourceMetadata: this.sourceMetadata,
      ...updates
    });
  }
}

module.exports = ResolvedDependencies;