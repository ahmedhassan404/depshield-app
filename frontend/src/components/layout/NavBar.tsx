import { useNavigate, useLocation, useMatch } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useScanStore } from '@/store/scan.store';
import { useDependencyStore } from '@/store/dependency.store';
import { ROUTES } from '@/constants/routes';

export function NavBar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { clearScan } = useScanStore();
  const clearDependencyState = useDependencyStore((s) => s.clear);
  const dashProjectMatch = useMatch({ path: '/dashboard/:projectId', end: true });
  const graph = useDependencyStore((s) => s.graph);
  const graphOwnerProjectId = useDependencyStore((s) => s.graphOwnerProjectId);
  const routeProjectId = dashProjectMatch?.params.projectId;
  const dashboardNavPath = routeProjectId
    ? ROUTES.dashboardProject(routeProjectId)
    : ROUTES.dashboard;
  const navProjectName =
    routeProjectId &&
    graphOwnerProjectId === routeProjectId &&
    graph?.nodes.find((n) => n.id === 'root')?.name;

  async function handleLogout() {
    await logout();
    clearScan();
    clearDependencyState();
    navigate('/login');
  }

  const dashboardRouteActive =
    location.pathname === ROUTES.dashboard ||
    (location.pathname.startsWith(`${ROUTES.dashboard}/`) &&
      location.pathname !== ROUTES.dashboardHistory);

  function isNavItemActive(item: { label: string; path: string }) {
    if (item.label === 'Dashboard') return dashboardRouteActive;
    if (item.label === 'History') return location.pathname === ROUTES.dashboardHistory;
    if (item.label === 'Upload') return location.pathname === ROUTES.scan;
    return false;
  }

  const navItems = [
    { label: 'Dashboard', path: dashboardNavPath },
    { label: 'History', path: ROUTES.dashboardHistory },
    { label: 'Upload', path: ROUTES.scan },
  ] as const;

  return (
    <nav className="app-nav">
      <div className="app-nav__brand">
        <button
          type="button"
          onClick={() => navigate(dashboardNavPath)}
          className="app-nav__logo"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M12 2L4 6v6c0 5.25 3.5 10.15 8 11.35C16.5 22.15 20 17.25 20 12V6L12 2z"
              fill="var(--accent)"
              opacity="0.9"
            />
            <path
              d="M9 12l2 2 4-4"
              stroke="var(--bg-0)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <span className="app-nav__wordmark">
            DEP<span className="app-nav__wordmark-muted">SHIELD</span>
          </span>
        </button>

        {navProjectName ? (
          <span className="app-nav__project mono truncate" title={navProjectName}>
            {navProjectName}
          </span>
        ) : null}
      </div>

      <div className="app-nav__actions">
        <div className="app-nav__links" role="navigation" aria-label="Main">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.path)}
              className={`app-nav__link ${isNavItemActive(item) ? 'app-nav__link--active' : ''}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="app-nav__divider" aria-hidden />

        <div className="app-nav__user">
          <div className="app-nav__avatar" aria-hidden>
            {user?.username?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <button type="button" onClick={handleLogout} className="app-nav__logout">
            Sign out
          </button>
        </div>
      </div>
    </nav>
  );
}
