/**
 * Centralized risk scoring service
 * Provides consistent risk level and score computation across the application
 */

const { normalizeSeverityString } = require('../utils/shared/riskUtils');

/**
 * Computes risk level and score for a dependency based on vulnerabilities
 * @param {Array} vulnerabilities - Array of vulnerability objects
 * @returns {Object} { level: string, score: number }
 */
function computeRiskFromVulnerabilities(vulnerabilities) {
  if (!vulnerabilities || vulnerabilities.length === 0) {
    return { level: 'safe', score: 10 };
  }

  const severities = vulnerabilities.map(v => normalizeSeverityString(v.severity));
  const hasCritical = severities.includes('CRITICAL');
  const hasHigh = severities.includes('HIGH');
  const hasMedium = severities.includes('MEDIUM');

  if (hasCritical) {
    return { level: 'high_risk', score: 90 };
  } else if (hasHigh) {
    return { level: 'high_risk', score: 90 };
  } else if (hasMedium) {
    return { level: 'suspicious', score: 55 };
  } else {
    return { level: 'suspicious', score: 55 };
  }
}

/**
 * Computes risk metrics for graph nodes
 * @param {Array} nodes - Graph nodes with vulns
 * @returns {Object} Risk summary
 */
function computeNodeRisks(nodes) {
  const result = { safe: 0, suspicious: 0, high_risk: 0 };

  for (const node of nodes) {
    if (node.type === 'root') continue;

    const vulns = node.vulns || [];
    const risk = computeRiskFromVulnerabilities(vulns);

    if (risk.level === 'high_risk') {
      result.high_risk++;
    } else if (risk.level === 'suspicious') {
      result.suspicious++;
    } else {
      result.safe++;
    }

    // Update node properties
    node.riskLevel = risk.level;
    node.riskScore = risk.score;
  }

  return result;
}

module.exports = {
  computeRiskFromVulnerabilities,
  computeNodeRisks,
};