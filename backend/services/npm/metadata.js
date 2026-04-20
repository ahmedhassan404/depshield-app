const https = require('https');
const mongoose = require('mongoose');
const { parseNpmDocumentSummary } = require('../../utils/npmApi');

function fetchJson(url, timeoutMs = 3500) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timeout fetching npm metadata')), timeoutMs);
    https
      .get(url, { headers: { 'user-agent': 'depshield' } }, (r) => {
        let data = '';
        if (r.statusCode === 404) {
          clearTimeout(timeout);
          reject(Object.assign(new Error('Package not found'), { statusCode: 404 }));
          return;
        }
        if (r.statusCode !== 200) {
          clearTimeout(timeout);
          reject(
            Object.assign(new Error(`npm registry returned ${r.statusCode}`), {
              statusCode: r.statusCode,
            })
          );
          return;
        }
        r.on('data', (c) => (data += c));
        r.on('end', () => {
          clearTimeout(timeout);
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(new Error('Failed to parse npm registry response'));
          }
        });
      })
      .on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
  });
}

/**
 * @param {string} name Decoded package name
 */
async function getPackageMetadataSummary(name) {
  if (!name) {
    return { ok: false, status: 400, error: 'Package name is required' };
  }

  try {
    const encoded = encodeURIComponent(name);
    const url = `https://registry.npmjs.org/${encoded}`;
    const raw = await fetchJson(url);

    const normalized = parseNpmDocumentSummary(raw, name);
    const latest = raw?.['dist-tags']?.latest;
    const latestPkg = latest ? raw?.versions?.[latest] : null;
    const deps = latestPkg?.dependencies || {};
    const dependenciesCount = Object.keys(deps).length;

    const payload = {
      name,
      version: normalized.latestVersion || 'unknown',
      description: normalized.description || '',
      author: normalized.author || '',
      license: normalized.license || 'unknown',
      dependenciesCount,
    };

    return {
      ok: true,
      metadata: payload,
      cached: false,
      database: { connected: mongoose.connection.readyState === 1 },
    };
  } catch (error) {
    const status = error?.statusCode === 404 ? 404 : 500;
    return {
      ok: false,
      status,
      error: error?.message || 'Failed to fetch package metadata',
    };
  }
}

module.exports = {
  getPackageMetadataSummary,
  fetchJson,
};
