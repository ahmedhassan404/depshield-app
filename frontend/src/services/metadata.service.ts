import type { PackageMetadata } from '@/types';
import { getNpmPackageMetadata } from './npmMetadata.service';

export async function getPackageMetadata(packageName: string): Promise<PackageMetadata | null> {
  const key = packageName.trim();
  if (!key) return null;

  try {
    const npm = await getNpmPackageMetadata(key);
    return {
      packageName: npm.name,
      version: npm.version || 'unknown',
      description: npm.description || '',
      author: npm.author || 'Unknown',
      license: npm.license || 'unknown',
      dependenciesCount: npm.dependenciesCount || 0,
    };
  } catch {
    return null;
  }
}
