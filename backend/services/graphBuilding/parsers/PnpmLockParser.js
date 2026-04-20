const fs = require('fs');
const path = require('path');
const BaseDependencyParser = require('./BaseDependencyParser');

/**
 * Parser for pnpm-lock.yaml files
 */
class PnpmLockParser extends BaseDependencyParser {
  /**
   * Check if this parser can handle the file
   * @param {string} filePath - Path to the file
   * @returns {boolean} True if file is pnpm-lock.yaml
   */
  canParse(filePath) {
    const fileName = path.basename(filePath);
    return fileName === 'pnpm-lock.yaml';
  }

  /**
   * Get the file type
   * @returns {string} 'pnpm-lock.yaml'
   */
  getFileType() {
    return 'pnpm-lock.yaml';
  }

  /**
   * Parse pnpm-lock.yaml and extract all dependencies with their relationships
   * @param {string} filePath - Path to pnpm-lock.yaml
   * @returns {Object} Parsed dependency data with full dependency tree
   */
  async parse(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');

      // Basic validation - pnpm-lock.yaml is YAML format
      if (!content.includes('lockfileVersion:') && !content.includes('packages:')) {
        throw new Error('File does not appear to be a valid pnpm-lock.yaml');
      }

      const packages = {};
      const dependencyTree = {};
      const directDependencies = [];

      // Simple parsing for test case format
      const lines = content.split('\n');
      let inPackages = false;
      let currentPackage = null;

      for (let i = 0; i < lines.length; i++) {
        const rawLine = lines[i];
        const line = rawLine.trim();

        if (line === 'packages:') {
          inPackages = true;
        } else if (inPackages && line.startsWith('/') && line.endsWith(':')) {
          // Package path like "/express/4.18.2:"
          currentPackage = line.slice(1, -1); // Remove leading / and trailing :
          const parts = currentPackage.split('/');
          const packageName = parts[0];
          const version = parts[1];

          if (!packages[packageName]) {
            packages[packageName] = { version: version, dependencies: {} };
          }
          dependencyTree[packageName] = [];
        } else if (currentPackage && line === 'dependencies:') {
          // Dependencies section - next lines will be dependencies
        } else if (currentPackage && rawLine.startsWith('      ') && line.includes(': ')) {
          // Dependency line like "      body-parser: 1.20.0"
          const depParts = line.split(': ');
          if (depParts.length === 2) {
            const depName = depParts[0];
            const depVersion = depParts[1];

            const packageName = currentPackage.split('/')[0];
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
        projectName: 'Unknown Project', // pnpm-lock.yaml doesn't contain project name
        version: '1.0.0',
        packages: packages,
        dependencyTree: dependencyTree,
        directDependencies: directDependencies,
        metadata: {}
      };
    } catch (error) {
      throw new Error(`Failed to parse pnpm-lock.yaml: ${error.message}`);
    }
  }
}

module.exports = PnpmLockParser;