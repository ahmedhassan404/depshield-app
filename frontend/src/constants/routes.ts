export const ROUTES = {
  home: '/',
  login: '/login',
  oauthCallback: '/auth/callback',
  scan: '/scan',
  dashboard: '/dashboard',
  /** Per-project dashboard; projectId must match persisted graph id from the API. */
  dashboardProject: (projectId: string) => `/dashboard/${encodeURIComponent(projectId)}`,
  dashboardHistory: '/dashboard/history',
  packageDetail: (packageName: string) => `/package/${encodeURIComponent(packageName)}`,
} as const;
