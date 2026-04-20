const semver = require('semver');

/**
 * @param {object} params
 * @param {{ name: string, version: string }} params.dependency
 * @param {object|null} params.metadata PackageMetadata lean doc
 * @param {object[]} params.vulnerabilities Vulnerability lean docs
 */
function computeAnalysisSignals({ dependency, metadata, vulnerabilities }) {
  const vulnList = Array.isArray(vulnerabilities) ? vulnerabilities : [];
  let maintainerRisk = 0;
  let versionRisk = 0;
  let typosquattingRisk = 0;
  let popularityRisk = 0;

  const name = dependency?.name || '';
  const version = dependency?.version || '';

  if (vulnList.some((v) => v.severity === 'critical')) maintainerRisk += 40;
  if (vulnList.some((v) => v.severity === 'high')) maintainerRisk += 25;
  if (vulnList.length) maintainerRisk += Math.min(20, vulnList.length * 3);

  if (metadata?.publishDate) {
    const ageDays = (Date.now() - new Date(metadata.publishDate).getTime()) / (86400 * 1000);
    if (ageDays < 3) versionRisk += 35;
    else if (ageDays < 14) versionRisk += 15;
  }

  if (metadata?.maintainers?.length === 1) maintainerRisk += 10;
  if (!metadata?.maintainers?.length && name) maintainerRisk += 15;

  const popular = typeof metadata?.downloads === 'number' ? metadata.downloads : null;
  if (popular != null && popular < 500) popularityRisk += 25;
  else if (popular != null && popular < 5000) popularityRisk += 10;

  if (name && isLikelyTyposquat(name)) typosquattingRisk += 40;

  if (metadata?.versions?.length && version && semver.valid(version)) {
    const latest = metadata.versions[metadata.versions.length - 1];
    if (latest && semver.valid(latest) && semver.lt(version, latest)) {
      const majDiff = semver.major(latest) - semver.major(version);
      if (majDiff > 0) versionRisk += Math.min(30, majDiff * 5);
    }
  }

  const flags = {
    suspiciousMaintainer: maintainerRisk >= 35,
    versionSpike: versionRisk >= 30,
    typosquatting: typosquattingRisk >= 35,
  };

  const anomalyScore = Math.min(
    100,
    Math.round(
      maintainerRisk * 0.35 +
        versionRisk * 0.25 +
        typosquattingRisk * 0.25 +
        popularityRisk * 0.15
    )
  );

  return {
    anomalyScore,
    signals: {
      maintainerRisk: Math.min(100, Math.round(maintainerRisk)),
      versionRisk: Math.min(100, Math.round(versionRisk)),
      typosquattingRisk: Math.min(100, Math.round(typosquattingRisk)),
      popularityRisk: Math.min(100, Math.round(popularityRisk)),
    },
    flags,
  };
}

/** Heuristic: common typosquat patterns */
function isLikelyTyposquat(name) {
  const n = String(name).toLowerCase();
  const targets = ['lodash', 'axios', 'react', 'express', 'debug', 'chalk', 'webpack'];
  for (const t of targets) {
    if (n !== t && n.length >= t.length - 1 && n.length <= t.length + 2 && levenshtein(n, t) === 1) {
      return true;
    }
  }
  return /[-_](?:js|node|npm|pkg)$/.test(n) && targets.some((t) => n.includes(t.slice(0, 4)));
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

module.exports = {
  computeAnalysisSignals,
  isLikelyTyposquat,
};
