const fs = require('fs');
const path = require('path');
const BaseDependencyParser = require('./BaseDependencyParser');

/**
 * Parser for package.json files
 */
class PackageJsonParser extends BaseDependencyParser {
  /**
   * Check if this parser can handle the file
   * @param {string} filePath - Path to the file
   * @returns {boolean} True if file is package.json
   */
  canParse(filePath) {
    const fileName = path.basename(filePath);
    return fileName === 'package.json' || fileName.endsWith('package.json');
  }

  /**
   * Get the file type
   * @returns {string} 'package.json'
   */
  getFileType() {
    return 'package.json';
  }

  /**
   * Parse package.json and extract dependencies
   * @param {string} filePath - Path to package.json
   * @returns {Object} Parsed dependency data
   */
  async parse(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const packageJson = JSON.parse(content);

      const dependencies = {
        ...packageJson.dependencies,
        ...packageJson.devDependencies,
        ...packageJson.peerDependencies,
        ...packageJson.optionalDependencies
      };

      return {
        fileType: this.getFileType(),
        projectName: packageJson.name || 'Unknown Project',
        version: packageJson.version || '0.0.0',
        dependencies: dependencies,
        directDependencies: Object.keys(dependencies),
        metadata: {
          description: packageJson.description,
          author: packageJson.author,
          license: packageJson.license,
          scripts: packageJson.scripts
        }
      };
    } catch (error) {
      throw new Error(`Failed to parse package.json: ${error.message}`);
    }
  }
}

module.exports = PackageJsonParser;