import { useNavigate, useParams } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import { AppLayout } from '@/components/layout/AppLayout';
import { SummarySection } from './sections/SummarySection';
import { DependencyGraphSection } from './sections/DependencyGraphSection';
import { AlertsSection } from './sections/AlertsSection';
import { AnomalyInsightsSection } from './sections/AnomalyInsightsSection';
import { RemediationSection } from './sections/RemediationSection';
import { ExportSection } from './sections/ExportSection';
import { useDashboard } from '@/hooks/useDashboard';
import { useDashboardProjectLoader } from '@/hooks/useDashboardProjectLoader';
import { useDependencyGraph } from '@/hooks/useDependencyGraph';
import { useHistoryViewLog } from '@/hooks/useHistoryViewLog';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { IconShield } from '@/components/icons/DashboardIcons';

export function DashboardPage() {
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const { loading: graphLoading, error: graphError } = useDashboardProjectLoader(projectId);
  const { report, riskScores } = useDashboard(projectId);
  const { graph } = useDependencyGraph();
  useHistoryViewLog(projectId);

  const projectDisplayName = graph?.nodes.find((n) => n.id === 'root')?.name ?? 'Project';

  if (!projectId) {
    return (
      <AppLayout>
        <EmptyState
          icon={<IconShield width={48} height={48} />}
          title="No project selected"
          body="Open a project from History or your home project list, or upload a new scan to see the security report."
          action={
            <Button variant="primary" onClick={() => navigate(ROUTES.scan)}>
              Start new scan
            </Button>
          }
        />
      </AppLayout>
    );
  }

  if (graphLoading) {
    return (
      <AppLayout>
        <Spinner label="Loading dashboard…" />
      </AppLayout>
    );
  }

  if (graphError) {
    return (
      <AppLayout>
        <EmptyState
          icon={<IconShield width={48} height={48} />}
          title="Could not load project"
          body={graphError}
          action={
            <Button variant="primary" onClick={() => navigate(ROUTES.dashboardHistory)}>
              Back to history
            </Button>
          }
        />
      </AppLayout>
    );
  }

  if (!graph) {
    return (
      <AppLayout>
        <Spinner label="Loading dashboard…" />
      </AppLayout>
    );
  }

  const title = `${projectDisplayName} — Security report`;

  return (
    <AppLayout>
      <div className="animate-in">
        <PageHeader
          title={title}
          description={
            <>
              <span className="mono">Project ID:</span> {projectId}
              <span style={{ margin: '0 8px', opacity: 0.45 }}>·</span>
              {new Date().toLocaleString()}
              {report?.scanType && (
                <>
                  <span style={{ margin: '0 8px', opacity: 0.45 }}>·</span>
                  <span style={{ padding: '2px 6px', borderRadius: 4, background: 'var(--bg-2)', color: 'var(--text-1)', fontSize: 11 }}>
                    {report.scanType === 'lock' ? 'Lockfile' : 'Resolved from package.json'}
                  </span>
                </>
              )}
            </>
          }
          actions={
            <Button variant="ghost" onClick={() => navigate(ROUTES.scan)}>
              New scan
            </Button>
          }
        />

        {report && <SummarySection report={report} />}

        <div className="dashboard-grid">
          <div className="dashboard-grid__primary">
            <DependencyGraphSection graph={graph} />
            <AlertsSection nodes={graph.nodes} />
            <RemediationSection nodes={graph.nodes} />
            <ExportSection projectId={projectId} />
          </div>
          <aside className="dashboard-grid__aside">
            {riskScores.length > 0 && <AnomalyInsightsSection riskScores={riskScores} />}
            {report && (
              <div className="card">
                <div className="card-title">Scan summary</div>
                <p style={{ fontSize: 13, color: 'var(--text-1)', lineHeight: 1.65 }}>{report.summary}</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </AppLayout>
  );
}
