const fs = require('fs');
const path = require('path');
const BaseDependencyParser = require('./BaseDependencyParser');

/**
 * Parser for package-lock.json files
 */
class PackageLockJsonParser extends BaseDependencyParser {
  /**
   * Check if this parser can handle the file
   * @param {string} filePath - Path to the file
   * @returns {boolean} True if file is package-lock.json
   */
  canParse(filePath) {
    const fileName = path.basename(filePath);
    return fileName === 'package-lock.json' || fileName.endsWith('package-lock.json');
  }

  /**
   * Get the file type
   * @returns {string} 'package-lock.json'
   */
  getFileType() {
    return 'package-lock.json';
  }

  /**
   * Parse package-lock.json and extract all dependencies with their relationships
   * @param {string} filePath - Path to package-lock.json
   * @returns {Object} Parsed dependency data with full dependency tree
   */
  async parse(filePath) {
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const packageLock = JSON.parse(content);

      if (!packageLock.lockfileVersion) {
        throw new Error('File does not appear to be a valid package-lock.json');
      }

      const packages = packageLock.packages || {};
      const rootPackage = packages[''] || {};
      const allPackages = {};
      const pathToNodeId = new Map();
      const dependencyTree = {};

      // First pass: register all packages and build path→nodeId index
      for (const [packagePath, packageInfo] of Object.entries(packages)) {
        if (packagePath === '') continue;
        // Use the last segment of the path as the fallback name (handles scoped packages)
        const pathParts = packagePath
          .split(/node_modules\//g)
          .filter(Boolean)
          .map(x => (x.endsWith('/') ? x.slice(0, -1) : x));
        const name = packageInfo.name || pathParts[pathParts.length - 1];
        const version = packageInfo.version || '0.0.0';
        const nodeId = `${name}@${version}`;

        allPackages[nodeId] = {
          name,
          version,
          resolved: packageInfo.resolved,
          integrity: packageInfo.integrity,
          dependencies: packageInfo.dependencies || {},
          devDependencies: packageInfo.devDependencies || {},
          isDev: !!packageInfo.dev || !!packageInfo.devOptional,
        };
        pathToNodeId.set(packagePath, nodeId);
        dependencyTree[nodeId] = [];
      }

      // Second pass: build edges using two strategies combined
      for (const [packagePath, packageInfo] of Object.entries(packages)) {
        if (packagePath === '') continue;
        const nodeId = pathToNodeId.get(packagePath);
        if (!nodeId) continue;

        // Strategy A — path nesting: node_modules/A/node_modules/B → A is parent of B
        const lastIndex = packagePath.lastIndexOf('node_modules/');
        if (lastIndex > 0) {
          const parentPath = packagePath.substring(0, lastIndex - 1);
          const parentId = pathToNodeId.get(parentPath);
          if (parentId && !dependencyTree[parentId].includes(nodeId)) {
            dependencyTree[parentId].push(nodeId);
          }
        }

        // Strategy B — packageInfo.dependencies (primary for lockfile v3 flat installs)
        // Each package lists what it requires; resolve using npm hoisting (nearest ancestor wins)
        const pkgDeps = packageInfo.dependencies || {};
        for (const depName of Object.keys(pkgDeps)) {
          // Walk up from current path, check each ancestor node_modules for depName
          let searchPath = packagePath;
          let childId = null;
          while (searchPath.includes('node_modules/')) {
            const cut = searchPath.lastIndexOf('node_modules/');
            const prefix = searchPath.substring(0, cut); // e.g. "node_modules/A/"
            const candidate = prefix + 'node_modules/' + depName;
            if (pathToNodeId.has(candidate)) {
              childId = pathToNodeId.get(candidate);
              break;
            }
            searchPath = prefix.replace(/\/$/, ''); // trim trailing slash, go one level up
          }
          // Final fallback: top-level node_modules
          if (!childId) {
            childId = pathToNodeId.get('node_modules/' + depName) || null;
          }
          if (childId && childId !== nodeId && !dependencyTree[nodeId].includes(childId)) {
            dependencyTree[nodeId].push(childId);
          }
        }
      }

      const rootDeps = { ...(rootPackage.dependencies || {}), ...(rootPackage.devDependencies || {}) };

      return {
        fileType: this.getFileType(),
        lockfileVersion: packageLock.lockfileVersion,
        projectName: rootPackage.name || packageLock.name || 'Unknown Project',
        version: rootPackage.version || packageLock.version || '0.0.0',
        packages: allPackages,
        dependencyTree: dependencyTree,
        directDependencies: Object.keys(rootDeps),
        metadata: { requires: packageLock.requires }
      };
    } catch (error) {
      throw new Error(`Failed to parse package-lock.json: ${error.message}`);
    }
  }
}

module.exports = PackageLockJsonParser;