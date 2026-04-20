import type { VersionAlert } from '@/types';
import { getNpmPackageMetadata } from './npmMetadata.service';

/**
 * B9 FIX: Derive version alerts by comparing installed version against latest npm version.
 */
export async function getVersionAlerts(packageName: string, installedVersion?: string): Promise<VersionAlert[]> {
  try {
    const meta = await getNpmPackageMetadata(packageName);
    const alerts: VersionAlert[] = [];

    const latest = meta.version;
    if (!latest) return alerts;

    if (installedVersion && installedVersion !== 'unknown' && installedVersion !== latest) {
      alerts.push({
        id: crypto.randomUUID(),
        packageName,
        type: 'outdated_version',
        severity: 'low',
        message: `Installed version ${installedVersion} is outdated. Latest is ${latest}.`,
        currentVersion: installedVersion,
        latestVersion: latest,
        detectedAt: new Date().toISOString(),
      });
    }

    return alerts;
  } catch {
    return [];
  }
}
