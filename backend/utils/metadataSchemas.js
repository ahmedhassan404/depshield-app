/**
 * Centralized metadata schema definitions
 * Defines consistent structures for metadata across models
 */

const METADATA_SCHEMAS = {
  // Node metadata in Graph.nodes
  GRAPH_NODE: {
    // Core dependency info
    name: 'string',
    version: 'string',
    type: 'string', // 'root' | 'dependency'

    // Vulnerability data
    vulns: 'array', // Formatted vulnerability objects
    riskLevel: 'string', // 'safe' | 'suspicious' | 'high_risk'
    riskScore: 'number', // 10-90
    anomalyScore: 'number', // From analysis engine

    // Metadata from resolution
    metadata: {
      description: 'string',
      homepage: 'string',
      repository: 'object',
      author: 'string',
      license: 'string',
      // ... other package metadata
    },

    // Analysis results
    analysis_meta: {
      signals: 'array',
      riskFactors: 'array',
      // ... analysis data
    }
  },

  // Scan metadata
  SCAN: {
    resolutionStrategy: 'string', // 'lock-direct' | 'resolved-from-package-json'
    resolutionMethod: 'string', // 'npm' | 'yarn' | 'pnpm'
    dependencyDepth: 'number',
    totalDependencies: 'number',
    fileType: 'string', // 'package.json' | 'package-lock.json' | etc.
    scanType: 'string', // 'lock' | 'resolved-from-package-json'
  },

  // Package metadata (separate collection)
  PACKAGE: {
    dependencyId: 'ObjectId',
    name: 'string',
    version: 'string',
    description: 'string',
    homepage: 'string',
    repository: 'object',
    author: 'string',
    license: 'string',
    keywords: 'array',
    maintainers: 'array',
    // ... full package info from registry
  }
};

/**
 * Validate metadata against schema
 * @param {string} type - Schema type ('GRAPH_NODE', 'SCAN', 'PACKAGE')
 * @param {Object} metadata - Metadata object to validate
 * @returns {boolean} True if valid
 */
function validateMetadata(type, metadata) {
  // Basic validation - could be enhanced with JSON schema validation
  const schema = METADATA_SCHEMAS[type];
  if (!schema) return false;

  // For now, just check if it's an object
  return typeof metadata === 'object' && metadata !== null;
}

module.exports = {
  METADATA_SCHEMAS,
  validateMetadata,
};