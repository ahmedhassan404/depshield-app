/**
 * Data Transfer Object for report data
 * Immutable representation of final reports
 */

class ReportData {
  constructor({
    scanId,
    projectId,
    projectName,
    fileType,
    scanType,
    summary,
    graph,
    vulnerabilities = [],
    riskSummary = {},
    metadata = {}
  }) {
    // Immutable properties
    Object.defineProperties(this, {
      scanId: { value: scanId, writable: false },
      projectId: { value: projectId, writable: false },
      projectName: { value: projectName, writable: false },
      fileType: { value: fileType, writable: false },
      scanType: { value: scanType, writable: false },
      summary: { value: { ...summary }, writable: false },
      graph: { value: graph, writable: false }, // GraphData instance
      vulnerabilities: { value: [...vulnerabilities], writable: false },
      riskSummary: { value: { ...riskSummary }, writable: false },
      metadata: { value: { ...metadata }, writable: false },
    });
  }

  /**
   * Export report as JSON
   * @returns {Object}
   */
  toJSON() {
    return {
      scanId: this.scanId,
      projectId: this.projectId,
      projectName: this.projectName,
      fileType: this.fileType,
      scanType: this.scanType,
      summary: this.summary,
      graph: {
        nodes: this.graph.nodes,
        edges: this.graph.edges,
      },
      vulnerabilities: this.vulnerabilities,
      riskSummary: this.riskSummary,
      metadata: this.metadata,
    };
  }

  /**
   * Get high-risk packages
   * @returns {Array}
   */
  getHighRiskPackages() {
    return this.graph.getDependencyNodes().filter(node =>
      node.riskLevel === 'high_risk'
    );
  }

  /**
   * Get safe packages
   * @returns {Array}
   */
  getSafePackages() {
    return this.graph.getDependencyNodes().filter(node =>
      node.riskLevel === 'safe'
    );
  }

  /**
   * Create a new instance with modified data (immutable update)
   * @param {Object} updates
   * @returns {ReportData}
   */
  update(updates) {
    return new ReportData({
      scanId: this.scanId,
      projectId: this.projectId,
      projectName: this.projectName,
      fileType: this.fileType,
      scanType: this.scanType,
      summary: this.summary,
      graph: this.graph,
      vulnerabilities: this.vulnerabilities,
      riskSummary: this.riskSummary,
      metadata: this.metadata,
      ...updates
    });
  }
}

module.exports = ReportData;