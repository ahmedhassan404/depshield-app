import { useState, useEffect, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { listSavedGraphs, deleteSavedGraph, downloadGraphCsv } from '@/services/dependency.service';
import { logHistoryAction } from '@/services/history.service';
import { useAuthStore } from '@/store/auth.store';
import { ROUTES } from '@/constants/routes';

type RiskLevel = 'safe' | 'suspicious' | 'high';

const riskConfig: Record<RiskLevel, { label: string; color: string; pillBg: string }> = {
  safe: { label: 'Safe', color: 'var(--success)', pillBg: 'var(--success-dim)' },
  suspicious: { label: 'Suspicious', color: 'var(--warning)', pillBg: 'var(--warning-dim)' },
  high: { label: 'High risk', color: 'var(--danger)', pillBg: 'var(--danger-dim)' },
};

export function HomePage() {
  const navigate = useNavigate();
  const [risk, setRisk] = useState<RiskLevel>('high');
  const [projects, setProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      loadProjects();
    }
  }, [isAuthenticated]);

  async function loadProjects() {
    setLoadingProjects(true);
    try {
      const data = await listSavedGraphs();
      setProjects(data);
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoadingProjects(false);
    }
  }

  const handleDeleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this project?')) return;
    try {
      await deleteSavedGraph(id);
      setProjects(prev => prev.filter(p => p.projectId !== id));
    } catch (err) {
      alert('Failed to delete project');
    }
  };

  const handleExportCsv = async (e: React.MouseEvent, projectId: string, projectName: string) => {
    e.stopPropagation();
    try {
      const safe = (projectName || 'project').replace(/[^\w\-]+/g, '_').slice(0, 64);
      await downloadGraphCsv(projectId, `${safe}-deps.csv`);
      void logHistoryAction({ actionType: 'EXPORT', projectId, metadata: { format: 'csv' } });
    } catch {
      alert('Failed to export CSV');
    }
  };

  const handleSelectProject = (p: any) => {
    navigate(ROUTES.dashboardProject(p.projectId));
  };

  const selected = riskConfig[risk];

  const guidanceByRisk: Record<RiskLevel, string[]> = {
    safe: [
      'No immediate risk signals detected.',
      'Continue regular monitoring as dependency versions change.',
      'Keep lockfiles pinned in CI to avoid unexpected upgrades.',
    ],
    suspicious: [
      'Review release cadence, maintainers, and package history.',
      'Check for unusual metadata or sudden project ownership changes.',
      'Consider pinning a known-good version while investigating.',
    ],
    high: [
      'Treat as a potential supply-chain incident until confirmed.',
      'Block deployment and inspect transitive impact across services.',
      'Replace or remove package if trust cannot be established quickly.',
    ],
  };

  const primaryButton: CSSProperties = {
    padding: '12px 18px',
    background: 'var(--accent)',
    border: 'none',
    borderRadius: 10,
    color: 'var(--bg-0)',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
    boxShadow: '0 0 24px rgba(0,212,255,0.22)',
  };

  const secondaryButton: CSSProperties = {
    padding: '12px 18px',
    background: 'transparent',
    border: '1px solid var(--border)',
    borderRadius: 10,
    color: 'var(--text-0)',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
  };

  return (
    <div className="animate-in" style={{ minHeight: '100vh' }}>
      <header
        style={{
          padding: '22px 24px',
          borderBottom: '1px solid var(--border)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
          background: 'rgba(9,15,28,0.9)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <button
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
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
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 14,
                fontWeight: 800,
                color: 'var(--text-0)',
                letterSpacing: '0.06em',
              }}
            >
              DEP<span style={{ color: 'var(--accent)' }}>SHIELD</span>
            </span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => navigate('/login')}
              style={{
                ...secondaryButton,
                padding: '9px 14px',
                borderRadius: 8,
                fontSize: 13,
                color: 'var(--text-1)',
              }}
            >
              Sign in
            </button>
            <button
              onClick={() => navigate('/scan')}
              style={{ ...primaryButton, padding: '9px 14px', borderRadius: 8, fontSize: 13 }}
            >
              Scan now
            </button>
          </div>
        </div>
      </header>

      <main style={{ padding: '36px 24px 56px', maxWidth: 1200, margin: '0 auto' }}>
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: '1.25fr 0.75fr',
            gap: 22,
            alignItems: 'start',
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11,
                color: 'var(--text-2)',
                letterSpacing: '0.12em',
                fontFamily: 'var(--font-mono)',
                textTransform: 'uppercase',
                marginBottom: 10,
              }}
            >
              Graduation Project 2025/2026 · Alexandria National University
            </div>
            <h1
              style={{
                fontSize: 42,
                lineHeight: 1.08,
                fontWeight: 800,
                color: 'var(--text-0)',
                letterSpacing: '-0.02em',
                marginBottom: 12,
              }}
            >
              Secure your dependencies
              <br />
              with <span style={{ color: 'var(--accent)' }}>DepShield</span>
            </h1>
            <p style={{ fontSize: 14, color: 'var(--text-1)', lineHeight: 1.75, maxWidth: 680 }}>
              An AI-powered supply chain security scanner that goes beyond CVE databases — detecting
              zero-day threats, typosquatting, and malicious packages before they reach production.
            </p>

            <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
              <button onClick={() => navigate('/scan')} style={primaryButton}>
                Scan your project
              </button>
              <button onClick={() => navigate('/dashboard')} style={secondaryButton}>
                View dashboard
              </button>
            </div>

            <div style={{ marginTop: 18, fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
              Note: scanning and dashboard access require sign-in.
            </div>
          </div>

          <div className="card" style={{ padding: 22, position: 'relative', overflow: 'hidden' }}>
            <div
              style={{
                position: 'absolute',
                inset: -60,
                background: 'radial-gradient(closest-side, rgba(0,212,255,0.14), transparent 70%)',
                pointerEvents: 'none',
              }}
            />
            <div className="card-title" style={{ position: 'relative' }}>
              Why it matters
            </div>
            <div style={{ display: 'grid', gap: 12, position: 'relative' }}>
              {[
                { value: '97%', label: 'of modern app code is third-party' },
                { value: '188%', label: 'year-over-year rise in malicious packages' },
                {
                  value: '209',
                  label: 'avg. days malicious packages go undetected',
                  monoSuffix: 'days',
                },
              ].map((s) => (
                <div
                  key={s.label}
                  style={{
                    padding: '12px 12px',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    background: 'rgba(14,22,41,0.5)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 800,
                        color: 'var(--accent)',
                        fontFamily: 'var(--font-mono)',
                        lineHeight: 1,
                      }}
                    >
                      {s.value}
                    </div>
                    {s.monoSuffix && (
                      <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
                        {s.monoSuffix}
                      </div>
                    )}
                  </div>
                  <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-1)', lineHeight: 1.5 }}>
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section style={{ marginTop: 28, display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14 }}>
          {[
            {
              title: 'Reactive by design',
              desc: 'Traditional scanners alert only after a vulnerability is publicly disclosed — often weeks or months after exploit.',
              icon: '⏳',
            },
            {
              title: 'No behavioral analysis',
              desc: 'None detect unusual maintainer activity, suspicious version release bursts, or anomalous download patterns.',
              icon: '🧠',
            },
            {
              title: 'Typosquatting blind spot',
              desc: 'A package named lodahs instead of lodash slips past every major tool undetected.',
              icon: '🧬',
            },
          ].map((p) => (
            <div key={p.title} className="card" style={{ padding: 20 }}>
              <div className="card-title">The problem</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                <div style={{ fontSize: 22 }}>{p.icon}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-0)' }}>{p.title}</div>
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--text-1)', lineHeight: 1.7 }}>{p.desc}</p>
            </div>
          ))}
        </section>

        {isAuthenticated && projects.length > 0 && (
          <section style={{ marginTop: 26 }} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div className="card-title" style={{ marginBottom: 0 }}>Recent Projects</div>
              <button 
                onClick={loadProjects} 
                disabled={loadingProjects}
                style={{
                  background: 'none', border: 'none', color: 'var(--accent)', 
                  fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-mono)'
                }}
              >
                {loadingProjects ? 'Refreshing...' : 'Refresh list'}
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
              {projects.map((p) => (
                <div
                  key={p.projectId}
                  onClick={() => handleSelectProject(p)}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '16px',
                    background: 'rgba(14,22,41,0.35)',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    position: 'relative',
                  }}
                  className="project-card"
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-0)', fontSize: 14 }}>{p.projectName || 'Untitled Project'}</div>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={(e) => handleExportCsv(e, p.projectId, p.projectName)}
                        style={{
                          background: 'none', border: 'none', color: 'var(--accent)',
                          fontSize: 11, cursor: 'pointer', padding: '0 6px', fontFamily: 'var(--font-mono)',
                        }}
                        title="Download CSV"
                      >
                        CSV
                      </button>
                      <button
                        onClick={(e) => handleDeleteProject(e, p.projectId)}
                        style={{
                          background: 'none', border: 'none', color: 'var(--text-2)',
                          fontSize: 16, cursor: 'pointer', padding: '0 4px',
                        }}
                        title="Delete project"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    <span style={{ 
                      fontSize: 10, background: 'var(--accent-dim)', color: 'var(--accent)', 
                      padding: '2px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)' 
                    }}>
                      {p.summary?.nodes?.total || 0} packages
                    </span>
                    <span style={{ 
                      fontSize: 10, background: 'var(--danger-dim)', color: 'var(--danger)', 
                      padding: '2px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)' 
                    }}>
                      {p.summary?.nodes?.vulnerable || 0} vulnerable
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
                    Saved: {new Date(p.createdAt).toLocaleDateString()}
                  </div>
                  <style>{`
                    .project-card:hover { 
                      border-color: var(--accent); 
                      background: rgba(0, 212, 255, 0.05); 
                      transform: translateY(-2px);
                    }
                  `}</style>
                </div>
              ))}
            </div>
          </section>
        )}

        <section style={{ marginTop: 26 }} className="card">
          <div className="card-title">How DepShield works</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 10 }}>
            {[
              { n: 1, t: 'Upload', d: 'Drop package.json or lock files' },
              { n: 2, t: 'Extract', d: 'Full dependency graph including transitive packages' },
              { n: 3, t: 'Enrich', d: 'Metadata from npm Registry API' },
              { n: 4, t: 'Analyze', d: '5 detection engines run in parallel' },
              { n: 5, t: 'Score', d: 'ML + rule-based risk scoring' },
              { n: 6, t: 'Explain', d: 'Human-readable alerts and remediation steps' },
            ].map((s) => (
              <div
                key={s.n}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '14px 12px',
                  background: 'rgba(14,22,41,0.35)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 10,
                      background: 'var(--accent-dim)',
                      border: '1px solid var(--border-bright)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--accent)',
                      fontWeight: 800,
                      fontFamily: 'var(--font-mono)',
                      fontSize: 12,
                    }}
                  >
                    {s.n}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-0)' }}>{s.t}</div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-1)', lineHeight: 1.6 }}>{s.d}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 12, fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>
            Multi-layer intelligent analysis across known CVEs, metadata signals, and anomaly detection.
          </div>
        </section>

        <section style={{ marginTop: 26, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="card">
            <div className="card-title">Detection engines</div>
            <div style={{ display: 'grid', gap: 12 }}>
              {[
                {
                  title: 'Known vulnerability scanning',
                  desc: 'Matches every dependency against OSV and NVD, pulling CVE IDs, severity, and affected version ranges.',
                },
                {
                  title: 'Maintainer anomaly detection',
                  desc: 'Flags sudden reactivation, low-reputation collaborators, suspicious email domains, and takeover signals.',
                },
                {
                  title: 'Version timeline analysis',
                  desc: 'Detects abnormal release bursts, version spikes, size increases, and non-chronological timestamps.',
                },
                {
                  title: 'Typosquatting detection',
                  desc: 'Computes Levenshtein distance between package names and popular packages, catching swaps, omissions, and look-alikes.',
                },
                {
                  title: 'ML anomaly detection',
                  desc: 'Isolation Forest scores statistical rarity to surface zero-day threats without known signatures.',
                },
                {
                  title: 'Explainability engine',
                  desc: 'Every risk score is backed by clear evidence, contributing features, and recommended remediation steps.',
                },
              ].map((e) => (
                <div
                  key={e.title}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '12px 12px',
                    background: 'rgba(14,22,41,0.35)',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-0)', marginBottom: 5 }}>
                    {e.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-1)', lineHeight: 1.6 }}>{e.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title">Risk scoring</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              {(['safe', 'suspicious', 'high'] as RiskLevel[]).map((k) => {
                const c = riskConfig[k];
                const active = k === risk;
                return (
                  <button
                    key={k}
                    onClick={() => setRisk(k)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      border: `1px solid ${active ? 'var(--border-bright)' : 'var(--border)'}`,
                      background: active ? 'rgba(0,212,255,0.12)' : 'rgba(14,22,41,0.35)',
                      color: active ? 'var(--text-0)' : 'var(--text-1)',
                      fontSize: 12,
                      cursor: 'pointer',
                      fontFamily: 'var(--font-sans)',
                    }}
                  >
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: c.color,
                        fontWeight: 800,
                        letterSpacing: '0.06em',
                      }}
                    >
                      {c.label.toUpperCase()}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 800, color: 'var(--text-0)' }}>
                  Risk policy guidance
                </div>
                <span
                  style={{
                    padding: '5px 10px',
                    borderRadius: 999,
                    background: selected.pillBg,
                    border: `1px solid ${selected.color}33`,
                    color: selected.color,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {selected.label}
                </span>
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>Preview</div>
            </div>

            <div style={{ marginTop: 12, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-0)', marginBottom: 8 }}>
                What to do when risk level is <span style={{ fontFamily: 'var(--font-mono)' }}>{selected.label}</span>
              </div>
              <ul style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
                {guidanceByRisk[risk].map((b) => (
                  <li key={b} style={{ fontSize: 12, color: 'var(--text-1)', lineHeight: 1.6 }}>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section style={{ marginTop: 26 }} className="card">
          <div className="card-title">Competitive advantage</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, minWidth: 760 }}>
              <thead>
                <tr>
                  {['Capability', 'npm audit', 'Dependabot', 'Snyk', 'DepShield'].map((h) => (
                    <th
                      key={h}
                      style={{
                        textAlign: 'left',
                        fontSize: 11,
                        color: 'var(--text-2)',
                        letterSpacing: '0.08em',
                        fontFamily: 'var(--font-mono)',
                        textTransform: 'uppercase',
                        padding: '10px 12px',
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  { cap: 'Known CVE scanning', a: true, b: true, c: true, d: true },
                  { cap: 'Typosquatting detection', a: false, b: false, c: false, d: true },
                  { cap: 'Maintainer behavior analysis', a: false, b: false, c: false, d: true },
                  { cap: 'ML anomaly detection', a: false, b: false, c: false, d: true },
                  { cap: 'Explainable risk scoring', a: false, b: false, c: false, d: true },
                  { cap: 'Proactive detection', a: false, b: false, c: false, d: true },
                ].map((row) => (
                  <tr key={row.cap}>
                    <td style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', color: 'var(--text-0)', fontSize: 12 }}>
                      {row.cap}
                    </td>
                    {[row.a, row.b, row.c, row.d].map((v, idx) => (
                      <td
                        key={idx}
                        style={{
                          padding: '10px 12px',
                          borderBottom: '1px solid var(--border)',
                          color: v ? 'var(--success)' : 'var(--text-2)',
                          fontSize: 12,
                          fontFamily: 'var(--font-mono)',
                        }}
                      >
                        {v ? '✓' : '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ marginTop: 26, textAlign: 'center' }} className="card">
          <div className="card-title">Start protecting your supply chain</div>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-0)', marginBottom: 8 }}>
            Upload a <span style={{ fontFamily: 'var(--font-mono)' }}>package.json</span> or lock file and get a full security report in seconds
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-1)', lineHeight: 1.7, maxWidth: 760, margin: '0 auto 16px' }}>
            No configuration needed — DepShield extracts the full dependency graph, enriches each package with npm metadata, runs detection engines in parallel, and outputs explainable alerts with remediation steps.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button onClick={() => navigate('/scan')} style={primaryButton}>
              Scan now — it's free
            </button>
            <button onClick={() => navigate('/login')} style={secondaryButton}>
              Sign in
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

