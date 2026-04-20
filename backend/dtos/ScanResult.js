/**
 * Data Transfer Object for scan results
 * Immutable representation of scan outcomes
 */

class ScanResult {
  constructor({
    scanId,
    projectId,
    graph,
    summary,
    metadata = {},
    status = 'completed'
  }) {
    // Immutable properties
    Object.defineProperties(this, {
      scanId: { value: scanId, writable: false },
      projectId: { value: projectId, writable: false },
      graph: { value: graph, writable: false }, // GraphData instance
      summary: { value: { ...summary }, writable: false },
      metadata: { value: { ...metadata }, writable: false },
      status: { value: status, writable: false },
    });
  }

  /**
   * Get risk summary from graph nodes
   * @returns {Object} { safe: number, suspicious: number, high_risk: number }
   */
  getRiskSummary() {
    const nodes = this.graph.getDependencyNodes();
    const summary = { safe: 0, suspicious: 0, high_risk: 0 };

    for (const node of nodes) {
      const riskLevel = node.riskLevel || 'safe';
      if (summary.hasOwnProperty(riskLevel)) {
        summary[riskLevel]++;
      }
    }

    return summary;
  }

  /**
   * Get total vulnerability count
   * @returns {number}
   */
  getTotalVulnerabilities() {
    return this.graph.getDependencyNodes().reduce((total, node) => {
      return total + (node.vulns ? node.vulns.length : 0);
    }, 0);
  }

  /**
   * Create a new instance with modified data (immutable update)
   * @param {Object} updates
   * @returns {ScanResult}
   */
  update(updates) {
    return new ScanResult({
      scanId: this.scanId,
      projectId: this.projectId,
      graph: this.graph,
      summary: this.summary,
      metadata: this.metadata,
      status: this.status,
      ...updates
    });
  }
}

module.exports = ScanResult;