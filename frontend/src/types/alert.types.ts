export type MaintainerAlertType =
  | 'sudden_reactivation'
  | 'new_suspicious_collaborator'
  | 'ownership_transfer'
  | 'suspicious_email_domain';

export type VersionAlertType =
  | 'version_spike'
  | 'size_increase'
  | 'frequent_releases'
  | 'timestamp_inconsistency';

export interface MaintainerAlert {
  id: string;
  packageName: string;
  type: MaintainerAlertType | string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  detectedAt: string;
  evidence?: string;
}

export interface VersionAlert {
  id: string;
  packageName: string;
  type: VersionAlertType | string;
  message: string;
  severity: 'low' | 'medium' | 'high';
  detectedAt: string;
  affectedVersion?: string;
  evidence?: string;
  currentVersion?: string;
  latestVersion?: string;
}
