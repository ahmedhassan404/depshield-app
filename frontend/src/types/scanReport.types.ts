export interface ScanReport {
  scanId: string;
  analysisId: string;
  projectId: string;
  riskId: string;
  createdAt: string;
  totalDependencies: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  scanType?: 'lock' | 'resolved-from-package-json' | string | null;
  summary: string;
}
