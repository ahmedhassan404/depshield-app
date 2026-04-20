const NpmRegistryService = require('../services/npm/registry');

const npm = new NpmRegistryService();

/**
 * @param {string} packageName
 * @returns {Promise<object|null>}
 */
async function fetchNpmManifest(packageName) {
  return npm.fetchManifest(packageName);
}

/**
 * Parse registry document into the shape used by GraphBuilderMetadataService / public package route.
 * @param {object} npmData
 * @param {string} packageName
 */
function parseNpmDocumentSummary(npmData, packageName) {
  const latestVersion = npmData['dist-tags']?.latest || npmData.version || 'unknown';

  let license = 'unknown';
  if (npmData.license) {
    license =
      typeof npmData.license === 'string' ? npmData.license : npmData.license.type || 'unknown';
  }

  const maintainers = npmData.maintainers
    ? npmData.maintainers.map((m) => ({
        name: m.name || 'Unknown',
        email: m.email || '',
      }))
    : [];

  let author = '';
  if (typeof npmData.author === 'string') author = npmData.author;
  else if (npmData.author && typeof npmData.author === 'object' && npmData.author.name) {
    author = npmData.author.name;
  }

  return {
    name: packageName,
    latestVersion,
    description: npmData.description || '',
    license,
    maintainers,
    author,
    publishedAt: npmData.time?.modified ? new Date(npmData.time.modified) : null,
  };
}

/**
 * Build PackageMetadata fields for a Dependency row (reads from npm registry).
 * @param {import('mongoose').Types.ObjectId} dependencyId
 * @param {string} name
 * @param {string} version
 */
async function fetchMetadataForDependency(dependencyId, name, version) {
  const manifest = await fetchNpmManifest(name);
  if (!manifest) {
    return {
      dependencyId,
      name,
      version,
      description: '',
      author: '',
      license: '',
      maintainers: [],
      downloads: null,
      publishDate: null,
      size: null,
      versions: [],
      fetchedAt: new Date(),
    };
  }

  const latest = manifest['dist-tags']?.latest;
  const verKey = version && manifest.versions?.[version] ? version : latest;
  const verDoc = verKey ? manifest.versions?.[verKey] : null;
  const summary = parseNpmDocumentSummary(manifest, name);

  const allVersions = Object.keys(manifest.versions || {}).sort();
  const versions = allVersions.length > 80 ? allVersions.slice(-80) : allVersions;

  let size = null;
  if (verDoc?.dist?.unpackedSize != null) size = Number(verDoc.dist.unpackedSize);

  let publishDate = null;
  if (verKey && manifest.time?.[verKey]) {
    publishDate = new Date(manifest.time[verKey]);
  }

  return {
    dependencyId,
    name,
    version: verKey || version || summary.latestVersion,
    description: summary.description,
    author: summary.author,
    license: summary.license,
    maintainers: summary.maintainers,
    downloads: null,
    publishDate,
    size,
    versions,
    fetchedAt: new Date(),
  };
}

module.exports = {
  fetchNpmManifest,
  parseNpmDocumentSummary,
  fetchMetadataForDependency,
};
