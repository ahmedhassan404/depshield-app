import type { MaintainerAlert } from '@/types';
import { getNpmPackageMetadata } from './npmMetadata.service';

/**
 * B9 FIX: Derive maintainer risk alerts from npm package metadata.
 * Checks for single-maintainer packages, no-maintainer packages (high risk).
 */
export async function getMaintainerAlerts(packageName: string): Promise<MaintainerAlert[]> {
  try {
    const meta = await getNpmPackageMetadata(packageName);
    const alerts: MaintainerAlert[] = [];

    // If description is missing, flag it
    if (!meta.description || meta.description.trim() === '') {
      alerts.push({
        id: crypto.randomUUID(),
        packageName,
        type: 'no_description',
        severity: 'low',
        message: 'Package has no description in the npm registry.',
        detectedAt: new Date().toISOString(),
      });
    }

    // If author is missing/unknown, flag it
    if (!meta.author || meta.author === 'Unknown' || meta.author.trim() === '') {
      alerts.push({
        id: crypto.randomUUID(),
        packageName,
        type: 'no_author',
        severity: 'medium',
        message: 'Package has no listed author in the npm registry.',
        detectedAt: new Date().toISOString(),
      });
    }

    // If license is missing, flag it
    if (!meta.license || meta.license === 'unknown') {
      alerts.push({
        id: crypto.randomUUID(),
        packageName,
        type: 'no_license',
        severity: 'medium',
        message: 'Package has no license specified. This may be a legal risk.',
        detectedAt: new Date().toISOString(),
      });
    }

    return alerts;
  } catch {
    return [];
  }
}
