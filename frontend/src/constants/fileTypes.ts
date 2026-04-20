export const ACCEPTED_FILE_NAMES = [
  'package.json',
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
];

export const ACCEPTED_EXTENSIONS = ['.json', '.lock', '.yaml', '.yml'];

export const FILE_DESCRIPTIONS: Record<string, string> = {
  'package.json': 'npm manifest — direct dependencies',
  'package-lock.json': 'npm lockfile — resolved dependency tree',
  'yarn.lock': 'Yarn lockfile — resolved dependency tree',
  'pnpm-lock.yaml': 'pnpm lockfile — resolved dependency tree',
};
