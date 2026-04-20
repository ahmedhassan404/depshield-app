const COLORS = {
  vulnerable: '#FF6B6B',
  safe: '#51CF66',
  unknown: '#FFD93D',
  scanning: '#748FFC',
  deprecated: '#FF922B',
  root: '#748FFC',
};

const SIZES = {
  root: 40,
  dependency: 30,
};

const FONTS = {
  root: { color: '#fff', size: 16 },
  dependency: { color: '#fff', size: 14 },
};

module.exports = { COLORS, SIZES, FONTS };