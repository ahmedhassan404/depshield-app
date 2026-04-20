/**
 * Normalizes package names by splitting name and version.
 * Handles scoped packages correctly (e.g., @types/node@18.0.0).
 * 
 * @param {string} input - The raw package string (e.g., "bcryptjs@3.0.3")
 * @returns {{ name: string, version: string|null }} Normalized object
 */
function normalizePackageName(input) {
  if (!input) return { name: '', version: null };
  let trimmed = input.trim();
  
  // Strip node_modules/ paths if they were accidentally passed
  if (trimmed.includes('node_modules/')) {
    trimmed = trimmed.split('node_modules/').pop() || '';
  }
  
  // Find the last '@' that is NOT at the first character
  const lastAt = trimmed.lastIndexOf('@');
  
  if (lastAt > 0) {
    const name = trimmed.slice(0, lastAt);
    const version = trimmed.slice(lastAt + 1);
    return { name, version: version || null };
  }
  
  return { name: trimmed, version: null };
}

module.exports = { normalizePackageName };
