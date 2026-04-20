const Dependency = require('../models/Dependency');
const PackageMetadata = require('../models/PackageMetadata');
const { fetchMetadataForDependency } = require('../utils/npmApi');

const METADATA_CONCURRENCY = 5;

/**
 * Reads Dependency rows for a scan, fetches npm registry metadata, upserts PackageMetadata.
 * B10 FIX: Uses atomic index counter instead of a shared `processed` variable
 * to avoid race conditions between concurrent workers.
 *
 * @param {import('mongoose').Types.ObjectId} scanId
 * @param {{ onProgress?: (p: { current: number, total: number, name: string }) => void }} [options]
 */
async function runMetadataEngine(scanId, options = {}) {
  const deps = await Dependency.find({ scanId }).lean();
  const onProgress = typeof options.onProgress === 'function' ? options.onProgress : null;
  const total = deps.length;

  // B10 FIX: Use a shared cursor object with an atomic-like increment pattern.
  // Each worker atomically claims an index before doing async work, preventing
  // two workers from processing the same dependency.
  let nextIndex = 0;

  async function worker() {
    while (true) {
      const idx = nextIndex++;
      if (idx >= total) break;
      const dep = deps[idx];
      const payload = await fetchMetadataForDependency(dep._id, dep.name, dep.version);
      await PackageMetadata.findOneAndUpdate(
        { dependencyId: dep._id },
        { $set: payload },
        { upsert: true, new: true }
      );
      if (onProgress) onProgress({ current: idx + 1, total, name: dep.name });
    }
  }

  const poolSize = Math.min(METADATA_CONCURRENCY, total);
  await Promise.all(Array.from({ length: poolSize }, () => worker()));

  return { processed: deps.length };
}

module.exports = { runMetadataEngine };
