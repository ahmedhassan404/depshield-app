/**
 * Shared utilities for risk and severity handling
 */

/**
 * Normalizes severity values to uppercase strings
 * Supports both flat string format and nested object format
 * @param {*} severityValue - Severity value (string or object)
 * @returns {string} Normalized severity string (e.g., 'HIGH', 'MEDIUM', etc.)
 */
function normalizeSeverityString(severityValue) {
  if (!severityValue) return 'INFO';
  if (typeof severityValue === 'string') return severityValue.toUpperCase();
  if (typeof severityValue === 'object' && severityValue !== null) {
    const level = severityValue.level;
    if (typeof level === 'string') return level.toUpperCase();
  }
  return 'INFO';
}

module.exports = {
  normalizeSeverityString,
};