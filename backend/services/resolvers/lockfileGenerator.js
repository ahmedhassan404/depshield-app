/**
 * Lockfile Generator
 *
 * Converts a package.json into a package-lock.json by running:
 *   npm install --package-lock-only --ignore-scripts --no-audit --no-fund
 * inside an isolated temporary directory.
 *
 * Security: --ignore-scripts prevents arbitrary postinstall code execution.
 * Timeout:  Configurable via LOCKFILE_GENERATOR_TIMEOUT_MS (default: 60 000).
 *
 * Windows note: .cmd wrapper scripts (npm.cmd) cannot be spawned via execFile
 * without shell:true on Windows.  We use shell:true unconditionally for
 * portability — npm is trusted and the args are fully controlled.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);

const DEFAULT_TIMEOUT_MS = parseInt(process.env.LOCKFILE_GENERATOR_TIMEOUT_MS || '60000', 10);

/**
 * Generate a package-lock.json from a package.json file on disk.
 *
 * @param {string} packageJsonPath - Absolute path to the existing package.json file.
 * @returns {Promise<string>} Absolute path to the generated package-lock.json.
 *   The caller is responsible for cleaning up the temp directory when done.
 * @throws If npm isn't found, the package.json is invalid JSON, or npm fails to resolve.
 */
async function generateLockfile(packageJsonPath) {
  // Validate input is readable JSON before shelling out.
  let rawContent;
  try {
    rawContent = fs.readFileSync(packageJsonPath, 'utf8');
  } catch (err) {
    throw new Error(`[lockfileGenerator] Cannot read package.json at ${packageJsonPath}: ${err.message}`);
  }

  let parsedJson;
  try {
    parsedJson = JSON.parse(rawContent);
  } catch (err) {
    throw new Error(`[lockfileGenerator] Invalid JSON in package.json: ${err.message}`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'depshield-lock-'));

  try {
    // Pre-process and write package.json into the isolated temp dir to lock version minimums.
    const tmpPkgJson = path.join(tmpDir, 'package.json');
    _stripSemanticRanges(parsedJson);
    fs.writeFileSync(tmpPkgJson, JSON.stringify(parsedJson, null, 2), 'utf8');

    // Run npm install --package-lock-only to generate the lockfile without
    // installing node_modules.  --ignore-scripts is critical for security.
    //
    // shell:true is required on Windows because npm resolves to npm.cmd (a
    // batch file) which cannot be executed directly by execFile without a shell.
    await execFileAsync(
      'npm',
      ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund'],
      {
        cwd: tmpDir,
        timeout: DEFAULT_TIMEOUT_MS,
        shell: true,
        env: { ...process.env, NODE_ENV: 'production' },
      }
    );

    const lockfilePath = path.join(tmpDir, 'package-lock.json');
    if (!fs.existsSync(lockfilePath)) {
      throw new Error('[lockfileGenerator] npm did not produce a package-lock.json');
    }

    return lockfilePath;
  } catch (err) {
    // Clean up on error so we do not leave stale temp dirs.
    _cleanupDir(tmpDir);

    if (err.code === 'ENOENT') {
      throw new Error('[lockfileGenerator] npm CLI not found.  Please ensure npm is installed and on PATH.');
    }
    if (err.killed || err.signal === 'SIGTERM') {
      throw new Error(`[lockfileGenerator] npm timed out after ${DEFAULT_TIMEOUT_MS}ms.  ` +
        'Set LOCKFILE_GENERATOR_TIMEOUT_MS to a higher value for large projects.');
    }
    // Surface npm stderr for diagnostics.
    const detail = err.stderr ? err.stderr.slice(0, 500) : err.message;
    throw new Error(`[lockfileGenerator] npm install failed: ${detail}`);
  }
}

/**
 * Generate a package-lock.json from raw package.json content (string).
 * Writes the content to a temp file inside a dedicated temp dir and runs
 * npm install --package-lock-only in that same dir.
 *
 * @param {string} packageJsonContent - Raw UTF-8 JSON string.
 * @returns {Promise<string>} Absolute path to the generated package-lock.json
 *   (inside the newly created temp dir).
 */
async function generateLockfileFromContent(packageJsonContent) {
  // Validate JSON before writing to disk.
  let parsedJson;
  try {
    parsedJson = JSON.parse(packageJsonContent);
  } catch (err) {
    throw new Error(`[lockfileGenerator] Invalid package.json content: ${err.message}`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'depshield-lock-'));
  const tmpPkgJson = path.join(tmpDir, 'package.json');
  _stripSemanticRanges(parsedJson);
  fs.writeFileSync(tmpPkgJson, JSON.stringify(parsedJson, null, 2), 'utf8');

  // Delegate directly to generateLockfile which creates its OWN temp dir.
  // To avoid a double-temp-dir, we run the npm step inline here instead.
  const npmArgs = ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund'];
  try {
    await execFileAsync('npm', npmArgs, {
      cwd: tmpDir,
      timeout: DEFAULT_TIMEOUT_MS,
      shell: true,
      env: { ...process.env, NODE_ENV: 'production' },
    });

    const lockfilePath = path.join(tmpDir, 'package-lock.json');
    if (!fs.existsSync(lockfilePath)) {
      throw new Error('[lockfileGenerator] npm did not produce a package-lock.json');
    }
    return lockfilePath;
  } catch (err) {
    _cleanupDir(tmpDir);
    if (err.code === 'ENOENT') {
      throw new Error('[lockfileGenerator] npm CLI not found.  Please ensure npm is installed and on PATH.');
    }
    if (err.killed || err.signal === 'SIGTERM') {
      throw new Error(`[lockfileGenerator] npm timed out after ${DEFAULT_TIMEOUT_MS}ms.`);
    }
    const detail = err.stderr ? err.stderr.slice(0, 500) : err.message;
    throw new Error(`[lockfileGenerator] npm install failed: ${detail}`);
  }
}

/**
 * Clean up a temp directory quietly (fire & forget).
 * @param {string} dir
 */
function _cleanupDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (_) {
    // Best-effort; do not propagate cleanup errors.
  }
}

/**
 * Strip semantic versioning ranges (^, ~, >, <, =) from dependencies
 * to ensure that npm install resolves strictly to the developer's requested
 * baseline version, resulting in parity with historical lockfiles.
 * @param {object} pkg - Parsed package.json object
 */
function _stripSemanticRanges(pkg) {
  const fields = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
  for (const field of fields) {
    if (pkg[field] && typeof pkg[field] === 'object') {
      for (const [key, version] of Object.entries(pkg[field])) {
        if (typeof version === 'string') {
          // Removes prefix modifiers, e.g., ^1.2.3 -> 1.2.3, ~1.2.3 -> 1.2.3
          pkg[field][key] = version.replace(/^[\^~><=]+/, '').trim();
        }
      }
    }
  }
}

module.exports = { generateLockfile, generateLockfileFromContent, _cleanupDir, _stripSemanticRanges };
