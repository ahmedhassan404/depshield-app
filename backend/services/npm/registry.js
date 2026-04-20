const https = require('https');
const semver = require('semver');

const DEFAULT_UA = 'depshield-npm-resolver/1.0';
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 250;
const REQUEST_TIMEOUT_MS = 20000;
const RETRYABLE_ERROR_CODES = new Set(['ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'ECONNREFUSED', 'ENETUNREACH']);
const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504]);

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Fetches full npm registry documents with in-memory caching, retries, and semver resolution.
 */
class NpmRegistryService {
  constructor() {
    /** @type {Map<string, object|null>} */
    this._manifestCache = new Map();
    this._agent = new https.Agent({ keepAlive: true, maxSockets: 8 });
  }

  clearCache() {
    this._manifestCache.clear();
  }

  /**
   * @param {string} packageName
   * @returns {Promise<object|null>} Full registry JSON, or null if 404
   */
  async fetchManifest(packageName) {
    if (this._manifestCache.has(packageName)) {
      return this._manifestCache.get(packageName);
    }
    let lastErr;
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      try {
        const data = await this._fetchOnce(packageName);
        this._manifestCache.set(packageName, data);
        return data;
      } catch (e) {
        lastErr = e;
        const isNotFound = e?.statusCode === 404;
        const isRetryableError = RETRYABLE_ERROR_CODES.has(e?.code);
        const isRetryableStatus = RETRYABLE_STATUS_CODES.has(e?.statusCode);

        if (isNotFound) {
          this._manifestCache.set(packageName, null);
          return null;
        }

        if (attempt < MAX_RETRIES - 1 && (isRetryableError || isRetryableStatus || !e?.statusCode)) {
          await sleep(BASE_DELAY_MS * 2 ** attempt);
          continue;
        }

        break;
      }
    }
    console.warn(`[NpmRegistryService] Failed to fetch ${packageName} after ${MAX_RETRIES} attempts:`, lastErr?.message);
    return null;
  }

  /**
   * @param {object} manifest
   * @param {string} range
   * @returns {string|null} Resolved concrete version
   */
  resolveVersion(manifest, range) {
    if (!manifest || !range || typeof range !== 'string') return null;
    const trimmed = range.trim();
    if (
      trimmed.startsWith('file:') ||
      trimmed.startsWith('git+') ||
      trimmed.startsWith('git:') ||
      trimmed.startsWith('http:') ||
      trimmed.startsWith('https:') ||
      trimmed.startsWith('link:') ||
      trimmed.startsWith('workspace:') ||
      trimmed.startsWith('npm:')
    ) {
      return null;
    }

    const versions = manifest.versions ? Object.keys(manifest.versions) : [];
    if (!versions.length) return null;

    try {
      const coerced = semver.validRange(trimmed);
      if (!coerced) return null;
      const picked = semver.maxSatisfying(versions, trimmed, { includePrerelease: false });
      return picked || null;
    } catch {
      return null;
    }
  }

  /**
   * Production + optional deps for an exact version (optional wins on key clash, npm behavior).
   * @param {object} manifest
   * @param {string} version
   * @returns {Record<string, string>}
   */
  getMergedDependencies(manifest, version) {
    const pkg = manifest?.versions?.[version];
    if (!pkg) return {};
    const deps = { ...(pkg.dependencies || {}), ...(pkg.optionalDependencies || {}) };
    return deps;
  }

  /**
   * @param {object} manifest
   * @param {string} version
   * @returns {{ description?: string, license?: string|object }}
   */
  getVersionMeta(manifest, version) {
    const pkg = manifest?.versions?.[version];
    if (!pkg) return {};
    return {
      description: pkg.description,
      license: pkg.license,
    };
  }

  _fetchOnce(packageName) {
    return new Promise((resolve, reject) => {
      const encoded = encodeURIComponent(packageName);
      const url = `https://registry.npmjs.org/${encoded}`;

      let req;
      const timeout = setTimeout(() => {
        if (req) req.destroy();
        reject(Object.assign(new Error(`Timeout fetching ${packageName}`), { code: 'ETIMEDOUT' }));
      }, REQUEST_TIMEOUT_MS);

      req = https.get(url, { agent: this._agent, headers: { 'user-agent': DEFAULT_UA } }, (res) => {
          let data = '';
          if (res.statusCode === 404) {
            clearTimeout(timeout);
            const err = new Error(`Package not found: ${packageName}`);
            err.statusCode = 404;
            reject(err);
            return;
          }
          if (res.statusCode !== 200) {
            clearTimeout(timeout);
            const err = new Error(`npm registry ${res.statusCode} for ${packageName}`);
            err.statusCode = res.statusCode;
            reject(err);
            return;
          }
          res.on('data', (c) => {
            data += c;
          });
          res.on('end', () => {
            clearTimeout(timeout);
            try {
              resolve(JSON.parse(data));
            } catch (e) {
              reject(new Error(`Invalid JSON for ${packageName}`));
            }
          });
        });

      req.on('error', (e) => {
        clearTimeout(timeout);
        reject(e);
      });
    });
  }
}

module.exports = NpmRegistryService;
