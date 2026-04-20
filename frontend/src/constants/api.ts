export const API_BASE = '/api';

export const API_ROUTES = {
  historyUser: (userId: string) =>
    `${API_BASE}/history/user/${encodeURIComponent(userId)}`,
  historyProject: (projectId: string) =>
    `${API_BASE}/history/project/${encodeURIComponent(projectId)}`,
  historyLog: `${API_BASE}/history/log`,
  scanSave: `${API_BASE}/scan/save`,
  /** MongoDB Project collection */
  projects: `${API_BASE}/projects`,
  /** Canonical upload (alias: upload) */
  scansUpload: `${API_BASE}/scans/upload`,
  scanById: (mongoScanId: string) =>
    `${API_BASE}/scans/${encodeURIComponent(mongoScanId)}`,
  dependenciesByScan: (mongoScanId: string) =>
    `${API_BASE}/dependencies/${encodeURIComponent(mongoScanId)}`,
  vulnerabilitiesByScan: (mongoScanId: string) =>
    `${API_BASE}/vulnerabilities/${encodeURIComponent(mongoScanId)}`,
  analysisByScan: (mongoScanId: string) =>
    `${API_BASE}/analysis/${encodeURIComponent(mongoScanId)}`,
  auth: {
    login: `${API_BASE}/auth/login`,
    register: `${API_BASE}/auth/register`,
    me: `${API_BASE}/auth/me`,
    oauth: (provider: 'google' | 'github') => `${API_BASE}/auth/${provider}`,
  },
  allGraphs: `${API_BASE}/graphs`,
  /** Graph document id (UUID), not Mongo scan id */
  graphs: (graphProjectId: string) => `${API_BASE}/graphs/${encodeURIComponent(graphProjectId)}`,
  graphExportCsv: (projectId: string) =>
    `${API_BASE}/graphs/${encodeURIComponent(projectId)}/export/csv`,
  npmPackage: (name: string) => `${API_BASE}/package/${encodeURIComponent(name)}`,
  /** Package name or, for 24-hex strings, authenticated scan vulnerability export */
  vulnerabilities: (name: string) => `${API_BASE}/vulnerabilities/${encodeURIComponent(name)}`,
} as const;


