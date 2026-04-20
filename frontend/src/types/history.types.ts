export type ScanHistoryStatus = 'completed' | 'failed' | 'processing';

export interface ScanHistoryReportLinks {
  graphJson?: string | null;
  exportCsv?: string | null;
  sbom?: string | null;
}

export interface ScanHistoryEntry {
  scanId: string;
  clientScanId?: string | null;
  userId: string;
  /** Graph key (UUID) for /api/graphs and dashboard route when available */
  projectId: string;
  /** MongoDB Project._id when returned by the API */
  mongoProjectId?: string | null;
  timestamp: string;
  dependencyCount: number;
  highRiskCount: number;
  mediumRiskCount: number;
  lowRiskCount: number;
  overallScore: number;
  status: ScanHistoryStatus;
  reportLinks: ScanHistoryReportLinks;
  riskSummary: {
    highRiskPackages: number | null;
    suspicious: number | null;
    safe: number | null;
  };
  projectName: string | null;
  sourceFilename: string | null;
  fileType: string | null;
  scanType: 'lock' | 'resolved-from-package-json' | string | null;
  errorMessage: string | null;
}

export interface ProjectHistorySummary {
  projectId: string;
  projectName: string;
  fileType: string | null;
  createdAt: string;
  uploadedFiles: string[];
  scans: ScanHistoryEntry[];
}

export interface UserHistoryResponse {
  success: boolean;
  projects: ProjectHistorySummary[];
}

export interface ProjectHistoryApiResponse {
  success: boolean;
  project: {
    projectId: string;
    projectName: string;
    fileType: string | null;
    createdAt: string | null;
    uploadedFiles: string[];
    metadata: Record<string, unknown>;
  };
  scans: ScanHistoryEntry[];
}
