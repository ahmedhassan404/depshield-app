/**
 * @template T
 * @param {T[]} items
 * @param {number} limit
 * @param {(item: T, index: number) => Promise<void>} fn
 */
async function runPool(items, limit, fn) {
  if (!items.length) return;
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const idx = next;
      next += 1;
      await fn(items[idx], idx);
    }
  }
  const n = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: n }, () => worker()));
}

module.exports = { runPool };