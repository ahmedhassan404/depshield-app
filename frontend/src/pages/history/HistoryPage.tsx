import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { HistoryTable } from '@/components/history/HistoryTable';
import { ProjectHistoryCard } from '@/components/history/ProjectHistoryCard';
import { ScanTimeline } from '@/components/history/ScanTimeline';
import { fetchUserHistory } from '@/services/history.service';
import { useAuthStore } from '@/store/auth.store';
import { ROUTES } from '@/constants/routes';
import type { ProjectHistorySummary, ScanHistoryEntry } from '@/types/history.types';

type RiskFilter = 'all' | 'high' | 'suspicious' | 'safe';

function filterScans(scans: ScanHistoryEntry[], risk: RiskFilter): ScanHistoryEntry[] {
  if (risk === 'all') return scans;
  return scans.filter((s) => {
    const r = s.riskSummary;
    const high = r.highRiskPackages ?? 0;
    const sus = r.suspicious ?? 0;
    const safe = r.safe ?? 0;
    if (risk === 'high') return high > 0;
    if (risk === 'suspicious') return sus > 0;
    if (risk === 'safe') return safe > 0 && high === 0 && sus === 0;
    return true;
  });
}

function inDateRange(iso: string, from?: string, to?: string): boolean {
  const t = new Date(iso).getTime();
  if (from && t < new Date(from).getTime()) return false;
  if (to && t > new Date(to).getTime() + 86400000 - 1) return false;
  return true;
}

export function HistoryPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectHistorySummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  useEffect(() => {
    if (!user?.userId) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchUserHistory(user.userId);
        if (!cancelled) {
          setProjects(data.projects || []);
          setSelectedId((prev) => prev ?? (data.projects?.[0]?.projectId ?? null));
        }
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.userId]);

  useEffect(() => {
    if (projectFilter === 'all') return;
    setSelectedId(projectFilter);
  }, [projectFilter]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.projectId === selectedId) ?? null,
    [projects, selectedId]
  );

  const filteredScans = useMemo(() => {
    if (!selectedProject) return [];
    let list = [...(selectedProject.scans || [])];
    list = list.filter((s) => inDateRange(s.timestamp, dateFrom || undefined, dateTo || undefined));
    list = filterScans(list, riskFilter);
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [selectedProject, dateFrom, dateTo, riskFilter]);

  function openInDashboard(project: ProjectHistorySummary) {
    navigate(ROUTES.dashboardProject(project.projectId));
  }

  return (
    <AppLayout>
      <div className="animate-in">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-0)', marginBottom: 6 }}>Scan history</h1>
            <p style={{ fontSize: 13, color: 'var(--text-2)', margin: 0, maxWidth: 560 }}>
              Trace uploads, scans, and risk summaries for your projects. Open a project in the dashboard to view the full report.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(ROUTES.scan)}
            style={{
              padding: '10px 18px',
              background: 'var(--accent)',
              border: 'none',
              borderRadius: 8,
              color: 'var(--bg-0)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            New upload
          </button>
        </div>

        {loading && (
          <p style={{ color: 'var(--text-2)', fontSize: 13 }}>Loading history…</p>
        )}
        {error && (
          <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>
        )}

        {!loading && !error && (
          <>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                marginBottom: 20,
                alignItems: 'flex-end',
              }}
            >
              <label style={{ fontSize: 11, color: 'var(--text-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                Project
                <select
                  value={projectFilter}
                  onChange={(e) => setProjectFilter(e.target.value)}
                  style={{
                    minWidth: 200,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-1)',
                    color: 'var(--text-1)',
                    fontSize: 13,
                  }}
                >
                  <option value="all">All projects</option>
                  {projects.map((p) => (
                    <option key={p.projectId} value={p.projectId}>
                      {p.projectName}
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ fontSize: 11, color: 'var(--text-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                Risk signal
                <select
                  value={riskFilter}
                  onChange={(e) => setRiskFilter(e.target.value as RiskFilter)}
                  style={{
                    minWidth: 160,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-1)',
                    color: 'var(--text-1)',
                    fontSize: 13,
                  }}
                >
                  <option value="all">Any</option>
                  <option value="high">High-risk packages</option>
                  <option value="suspicious">Suspicious</option>
                  <option value="safe">Safe only</option>
                </select>
              </label>
              <label style={{ fontSize: 11, color: 'var(--text-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                From
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-1)',
                    color: 'var(--text-1)',
                    fontSize: 13,
                  }}
                />
              </label>
              <label style={{ fontSize: 11, color: 'var(--text-2)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                To
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                    background: 'var(--bg-1)',
                    color: 'var(--text-1)',
                    fontSize: 13,
                  }}
                />
              </label>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 300px) 1fr', gap: 24, alignItems: 'start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div className="card-title" style={{ marginBottom: 4 }}>
                  Projects
                </div>
                {projects.length === 0 && (
                  <p style={{ fontSize: 12, color: 'var(--text-2)' }}>No projects yet. Upload a lockfile to create your first scan.</p>
                )}
                {projects.map((p) => (
                  <ProjectHistoryCard
                    key={p.projectId}
                    project={p}
                    selected={p.projectId === selectedId}
                    onSelect={() => {
                      setSelectedId(p.projectId);
                      setProjectFilter(p.projectId);
                    }}
                  />
                ))}
              </div>

              <div>
                {selectedProject && (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
                      <div>
                        <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-0)', margin: '0 0 4px' }}>{selectedProject.projectName}</h2>
                        <p style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)', margin: 0 }}>{selectedProject.projectId}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openInDashboard(selectedProject)}
                        style={{
                          padding: '8px 14px',
                          borderRadius: 8,
                          border: '1px solid var(--border-bright)',
                          background: 'var(--bg-1)',
                          color: 'var(--accent)',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Open in dashboard
                      </button>
                    </div>

                    <div className="card" style={{ marginBottom: 20 }}>
                      <div className="card-title">Scan table</div>
                      <HistoryTable scans={filteredScans} />
                    </div>

                    <div className="card">
                      <div className="card-title">Timeline</div>
                      <ScanTimeline scans={filteredScans} />
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
