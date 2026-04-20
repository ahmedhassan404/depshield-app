/**
 * Unified Dependency Resolver
 *
 * Single entry point for resolving any dependency source to a unified
 * ResolvedDependencyTree.  All file types (package.json AND lockfiles) flow
 * through the same LockFileResolver so results are always deterministic.
 *
 * package.json  →  lockfileGenerator  →  LockFileResolver  →  ResolvedDependencyTree
 * package-lock  ──────────────────────→  LockFileResolver  →  ResolvedDependencyTree
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { ResolvedDependencyTree } = require('./index');
const { LockFileResolver } = require('./lockFileResolver');
const { generateLockfile, generateLockfileFromContent, _cleanupDir } = require('./lockfileGenerator');

class UnifiedDependencyResolver {
  constructor() {
    this.lockResolver = new LockFileResolver();
  }

  /**
   * Resolve dependencies from any supported file on disk.
   * Returns a unified ResolvedDependencyTree.
   *
   * @param {string} filePath - Absolute path to dependency file.
   * @param {object} options  - Resolution options.
   * @returns {Promise<ResolvedDependencyTree>}
   */
  async resolveFile(filePath, options = {}) {
    const fileType = this.detectFileType(filePath);

    // Lockfiles → resolve directly.
    if (this._isLockFile(fileType)) {
      return this.lockResolver.resolve(filePath, {
        ...options,
        originalFileType: fileType,
      });
    }

    // package.json → generate a lockfile first, then resolve.
    if (fileType === 'package.json') {
      let lockfilePath = null;
      let tmpLockDir = null;
      try {
        lockfilePath = await generateLockfile(filePath);
        // generateLockfile returns a path inside a temp dir — capture the dir for cleanup.
        tmpLockDir = path.dirname(lockfilePath);

        const tree = await this.lockResolver.resolve(lockfilePath, {
          ...options,
          // The generated file is always a package-lock.json — use that for parser selection.
          originalFileType: 'package-lock.json',
        });

        // Stamp the user-facing input type onto the returned tree.
        tree.originalFileType = 'package.json';
        return tree;
      } finally {
        if (tmpLockDir) _cleanupDir(tmpLockDir);
      }
    }

    throw new Error(`Unsupported file type: ${fileType}`);
  }

  /**
   * Resolve from in-memory file content.
   * Useful when the content has already been read (e.g., from an upload buffer).
   *
   * @param {string} content  - UTF-8 file content.
   * @param {string} fileType - File type hint (e.g. 'package.json').
   * @param {object} options  - Resolution options.
   * @returns {Promise<ResolvedDependencyTree>}
   */
  async resolveContent(content, fileType, options = {}) {
    if (!this._supportedType(fileType)) {
      throw new Error(`Unsupported file type: ${fileType}`);
    }

    // Lockfiles → write to temp file (parsers expect a file path).
    if (this._isLockFile(fileType)) {
      const tmpFile = path.join(os.tmpdir(), `${Date.now()}-${fileType}`);
      try {
        fs.writeFileSync(tmpFile, content, 'utf8');
        return this.lockResolver.resolve(tmpFile, {
          ...options,
          originalFileType: fileType,
        });
      } finally {
        fs.unlink(tmpFile, () => {}); // Best-effort cleanup.
      }
    }

    // package.json → generate lockfile from content, then resolve.
    if (fileType === 'package.json') {
      let lockfilePath = null;
      let tmpLockDir = null;
      try {
        lockfilePath = await generateLockfileFromContent(content);
        tmpLockDir = path.dirname(lockfilePath);

        const tree = await this.lockResolver.resolve(lockfilePath, {
          ...options,
          // The generated file is always a package-lock.json — use that for parser selection.
          originalFileType: 'package-lock.json',
        });

        tree.originalFileType = 'package.json';
        return tree;
      } finally {
        if (tmpLockDir) _cleanupDir(tmpLockDir);
      }
    }
  }

  /**
   * Detect the dependency file type from its filename.
   * @param {string} filePath
   * @returns {string}
   */
  detectFileType(filePath) {
    const basename = path.basename(filePath).toLowerCase();

    if (basename.endsWith('package-lock.json')) return 'package-lock.json';
    if (basename.endsWith('package.json'))      return 'package.json';
    if (basename.endsWith('yarn.lock'))          return 'yarn.lock';
    if (basename.endsWith('pnpm-lock.yaml') || basename.endsWith('pnpm-lock.yml'))
      return 'pnpm-lock.yaml';

    throw new Error(`Unknown dependency file type: ${basename}`);
  }

  /**
   * Return supported file types.
   * @returns {string[]}
   */
  getSupportedFileTypes() {
    return ['package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml'];
  }

  // ── private helpers ──────────────────────────────────────────────────────────

  _isLockFile(fileType) {
    return new Set(['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']).has(fileType);
  }

  _supportedType(fileType) {
    return new Set(['package.json', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']).has(fileType);
  }
}

module.exports = { UnifiedDependencyResolver };
