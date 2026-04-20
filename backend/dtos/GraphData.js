/**
 * Data Transfer Object for graph data
 * Immutable representation of dependency graphs
 */

class GraphData {
  constructor({ nodes, edges, metadata = {} }) {
    // Immutable properties
    Object.defineProperties(this, {
      nodes: { value: [...nodes], writable: false }, // Array of node objects
      edges: { value: [...edges], writable: false }, // Array of edge objects
      metadata: { value: { ...metadata }, writable: false },
    });
  }

  /**
   * Get nodes by type
   * @param {string} type - Node type ('root', 'dependency')
   * @returns {Array}
   */
  getNodesByType(type) {
    return this.nodes.filter(node => node.type === type);
  }

  /**
   * Get dependency nodes (non-root)
   * @returns {Array}
   */
  getDependencyNodes() {
    return this.getNodesByType('dependency');
  }

  /**
   * Get root node
   * @returns {Object|null}
   */
  getRootNode() {
    const roots = this.getNodesByType('root');
    return roots.length > 0 ? roots[0] : null;
  }

  /**
   * Create a new instance with modified data (immutable update)
   * @param {Object} updates
   * @returns {GraphData}
   */
  update(updates) {
    return new GraphData({
      nodes: this.nodes,
      edges: this.edges,
      metadata: this.metadata,
      ...updates
    });
  }

  /**
   * Add vulnerability data to nodes
   * @param {Map} vulnsByDep - Vulnerabilities grouped by dependency
   * @returns {GraphData} New instance with enriched nodes
   */
  enrichWithVulnerabilities(vulnsByDep) {
    const enrichedNodes = this.nodes.map(node => {
      if (node.type === 'root') return node;

      const depId = node.id; // Assuming node.id is the dependency ID
      const vulns = vulnsByDep.get(depId) || [];

      return {
        ...node,
        vulns: vulns.map(v => ({
          cveId: v.cveId,
          severity: v.severity,
          level: v.severity,
          score: v.cvssScore,
          cvss: { score: v.cvssScore, vector: v.cvssVector },
          description: v.description,
          source: v.source,
        })),
        status: vulns.length > 0 ? 'vulnerable' : (node.status || 'safe'),
      };
    });

    return this.update({ nodes: enrichedNodes });
  }
}

module.exports = GraphData;