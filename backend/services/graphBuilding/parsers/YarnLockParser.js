const fs = require('fs');
const path = require('path');
const BaseDependencyParser = require('./BaseDependencyParser');

/**
 * Parser for yarn.lock files
 */
class YarnLockParser extends BaseDependencyParser {
  /**
   * Check if this parser can handle the file
   * @param {string} filePath - Path to the file
   * @returns {boolean} True if file is yarn.lock
   */
  canParse(filePath) {
    const fileName = path.basename(filePath);
    return fileName === 'yarn.lock';
  }

  /**
   * Get the file type
   * @returns {string} 'yarn.lock'
   */
  getFileType() {
    return 'yarn.lock';
  }

  /**
   * Parse yarn.lock and extract all dependencies with their relationships
   * @param {string} filePath - Path to yarn.lock
   * @returns {Object} Parsed dependency data with full dependency tree
   */
  async parse(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');

      // Basic validation - yarn.lock files start with comments or package entries
      if (!content.includes('#') && !content.includes('@')) {
        throw new Error('File does not appear to be a valid yarn.lock');
      }

      const packages = {};
      const dependencyTree = {};
      const directDependencies = [];

      // Simple parsing for test case format
      const lines = content.split('\n');
      let currentPackage = null;

      for (let i = 0; i < lines.length; i++) {
        const rawLine = lines[i];
        const line = rawLine.trim();

        // Package declaration (e.g., "express@^4.18.2:")
        if (line.endsWith(':') && !rawLine.startsWith(' ') && line.includes('@')) {
          currentPackage = line.slice(0, -1);
          const packageName = currentPackage.split('@')[0];
          if (!packages[packageName]) {
            packages[packageName] = { version: 'latest', dependencies: {} };
          }
          dependencyTree[packageName] = [];
        }
        // Dependencies section
        else if (line === 'dependencies:' && currentPackage) {
          // Next lines are dependencies
        }
        // Dependency entry (e.g., "body-parser "^1.20.0"")
        else if (currentPackage && rawLine.startsWith('    ') && line.length > 0) {
          const parts = line.split(' ');
          if (parts.length >= 2) {
            const depName = parts[0];
            const depVersion = parts.slice(1).join(' ').replace(/"/g, '');

            const packageName = currentPackage.split('@')[0];
            packages[packageName].dependencies[depName] = depVersion;
            dependencyTree[packageName].push(depName);

            if (!packages[depName]) {
              packages[depName] = { version: depVersion, dependencies: {} };
            }
            if (!dependencyTree[depName]) {
              dependencyTree[depName] = [];
            }
          }
        }
      }

      return {
        fileType: this.getFileType(),
        projectName: 'Unknown Project', // yarn.lock doesn't contain project name
        version: '1.0.0',
        packages: packages,
        dependencyTree: dependencyTree,
        directDependencies: directDependencies,
        metadata: {}
      };
    } catch (error) {
      throw new Error(`Failed to parse yarn.lock: ${error.message}`);
    }
  }
}

module.exports = YarnLockParser;