function normalizeLicense(lic) {
  if (!lic) return 'unknown';
  if (typeof lic === 'string') return lic;
  if (typeof lic === 'object' && lic.type) return lic.type;
  return 'unknown';
}

function repositoryUrl(repo) {
  if (!repo) return null;
  if (typeof repo === 'string') return repo.replace(/^\+ /, '').replace(/\.git$/, '');
  if (repo.url) return repo.url.replace(/^\+ /, '').replace(/\.git$/, '');
  return null;
}

function normalizePackageName(name) {
  if (!name || typeof name !== 'string') return 'unknown';
  return name.trim().slice(0, 214);
}

module.exports = {
  normalizeLicense,
  repositoryUrl,
  normalizePackageName,
};