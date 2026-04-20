/**
 * Base parser class for npm dependency files
 */
class BaseDependencyParser {
  /**
   * Parse the file content and return dependency data
   * @param {string} filePath - Path to the dependency file
   * @returns {Object} Parsed dependency data
   */
  async parse(filePath) {
    throw new Error('parse method must be implemented by subclass');
  }

  /**
   * Validate if this parser can handle the given file
   * @param {string} filePath - Path to the file
   * @returns {boolean} True if this parser can handle the file
   */
  canParse(filePath) {
    throw new Error('canParse method must be implemented by subclass');
  }

  /**
   * Get the file type this parser handles
   * @returns {string} File type (e.g., 'package.json', 'package-lock.json')
   */
  getFileType() {
    throw new Error('getFileType method must be implemented by subclass');
  }
}

module.exports = BaseDependencyParser;