/**
 * Centralized error definitions
 * Provides consistent error codes and messages across the application
 */

const ERROR_DEFINITIONS = {
  // Validation errors
  VALIDATION_ERROR: {
    message: 'Validation failed',
    statusCode: 400,
  },
  INVALID_SCAN_ID: {
    message: 'Invalid scan ID',
    statusCode: 400,
  },
  INVALID_PROJECT_ID: {
    message: 'Invalid project ID',
    statusCode: 400,
  },

  // Authentication/Authorization errors
  UNAUTHORIZED: {
    message: 'Authentication required',
    statusCode: 401,
  },
  FORBIDDEN: {
    message: 'Access denied',
    statusCode: 403,
  },
  NOT_FOUND: {
    message: 'Resource not found',
    statusCode: 404,
  },
  SCAN_NOT_FOUND: {
    message: 'Scan not found',
    statusCode: 404,
  },

  // File/Upload errors
  NO_FILE: {
    message: 'No file uploaded',
    statusCode: 400,
  },
  INVALID_FILE_TYPE: {
    message: 'Unsupported file type',
    statusCode: 400,
  },
  FILE_TOO_LARGE: {
    message: 'File too large',
    statusCode: 413,
  },

  // Processing errors
  PARSE_FAILED: {
    message: 'Failed to parse file',
    statusCode: 422,
  },
  RESOLUTION_FAILED: {
    message: 'Failed to resolve dependencies',
    statusCode: 422,
  },
  SCAN_FAILED: {
    message: 'Scan failed',
    statusCode: 500,
  },

  // Server errors
  INTERNAL_ERROR: {
    message: 'Internal server error',
    statusCode: 500,
  },
  DATABASE_ERROR: {
    message: 'Database operation failed',
    statusCode: 500,
  },

  // Rate limiting
  RATE_LIMIT_EXCEEDED: {
    message: 'Too many requests',
    statusCode: 429,
  },
};

/**
 * Get error definition by code
 * @param {string} code - Error code
 * @returns {Object} Error definition with message and statusCode
 */
function getErrorDefinition(code) {
  return ERROR_DEFINITIONS[code] || ERROR_DEFINITIONS.INTERNAL_ERROR;
}

/**
 * Create standardized error object
 * @param {string} code - Error code
 * @param {Object} [overrides] - Override default message/details
 * @returns {Object} Standardized error object
 */
function createError(code, overrides = {}) {
  const definition = getErrorDefinition(code);
  return {
    message: overrides.message || definition.message,
    statusCode: overrides.statusCode || definition.statusCode,
    code,
    details: overrides.details || null,
  };
}

module.exports = {
  ERROR_DEFINITIONS,
  getErrorDefinition,
  createError,
};