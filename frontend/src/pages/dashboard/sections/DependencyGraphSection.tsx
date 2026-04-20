import { DependencyGraph } from '@/components/charts/DependencyGraph';
import type { DependencyGraph as DependencyGraphType } from '@/types';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { getNpmPackageMetadata, type NpmPackageMetadata } from '@/services/npmMetadata.service';
import { NpmMetadataPanel } from '@/components/package/NpmMetadataPanel';
import { TextField } from '@/components/ui/TextField';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { RiskBadge } from '@/components/ui/RiskBadge';
import { GraphErrorState } from '@/components/ui/GraphErrorState';
import { GraphWarningBanner } from '@/components/ui/GraphWarningBanner';
import { validateGraphHealth } from '@/utils/graphHealth';
import { ROUTES } from '@/constants/routes';
import {
  IconZoomIn,
  IconZoomOut,
  IconResetView,
  IconChevronExpand,
  IconChevronCollapse,
  IconExternalLink,
} from '@/components/icons/DashboardIcons';

interface Props {
  graph: DependencyGraphType;
}

export function DependencyGraphSection({ graph }: Props) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pkg, setPkg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<NpmPackageMetadata | null>(null);
  const [query, setQuery] = useState('');
  const [graphCmd, setGraphCmd] = useState<{
    type: 'expandAll' | 'collapseAll' | 'zoomIn' | 'zoomOut' | 'resetView';
    nonce: number;
  } | null>(null);
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);

  // ── Graph health check ────────────────────────────────────────────────────
  // Run before any rendering. If the graph is critically broken, show error state.
  const healthReport = useMemo(() => validateGraphHealth(graph), [graph]);

  const selectedNode = useMemo(
    () => (pkg ? graph.nodes.find((n) => n.name === pkg) : undefined),
    [graph.nodes, pkg],
  );

  const displayVersion = metadata?.version ?? selectedNode?.version;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  const highlightIds = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return new Set<string>();
    const s = new Set<string>();
    for (const n of graph.nodes) {
      if (n.id === 'root') continue;
      if (n.name.toLowerCase().includes(q)) s.add(n.id);
    }
    return s;
  }, [graph.nodes, query]);

  const matchCount = highlightIds.size;

  const legend = [
    { color: 'var(--success)', label: 'Safe' },
    { color: 'var(--warning)', label: 'Suspicious' },
    { color: 'var(--danger)', label: 'High risk' },
  ] as const;

  function goToPackageDetails() {
    if (!pkg) return;
    navigate(ROUTES.packageDetail(pkg));
    setOpen(false);
  }

  // ── Critical graph failure: replace graph entirely ────────────────────────
  if (!healthReport.isHealthy && !healthReport.isPartial) {
    return (
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title" style={{ marginBottom: 16 }}>Dependency graph</div>
        <GraphErrorState report={healthReport} nodes={graph.nodes} />
      </div>
    );
  }

  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div className="card-title" style={{ margin: 0 }}>
          Dependency graph
        </div>
        <div className="ds-graph-legend" aria-label="Risk legend">
          {legend.map((item) => (
            <span key={item.label} className="ds-graph-legend__item">
              <span className="ds-graph-legend__dot" style={{ background: item.color }} />
              {item.label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Partial graph warning banner ── */}
      {(healthReport.issues.length > 0 || healthReport.warnings.length > 0) && (
        <GraphWarningBanner report={healthReport} />
      )}

      <div className="ds-graph-toolbar">
        <TextField
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search packages…"
          aria-label="Search packages in graph"
        />
        <div className="ds-graph-toolbar__actions">
          <Button
            type="button"
            variant="ghost"
            className="ds-btn--icon"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => setGraphCmd({ type: 'zoomOut', nonce: Date.now() })}
          >
            <IconZoomOut />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="ds-btn--icon"
            title="Reset view"
            aria-label="Reset view"
            onClick={() => setGraphCmd({ type: 'resetView', nonce: Date.now() })}
          >
            <IconResetView />
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="ds-btn--icon"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => setGraphCmd({ type: 'zoomIn', nonce: Date.now() })}
          >
            <IconZoomIn />
          </Button>
          <Button
            type="button"
            variant="secondary"
            leading={<IconChevronExpand />}
            onClick={() => setGraphCmd({ type: 'expandAll', nonce: Date.now() })}
          >
            Expand all
          </Button>
          <Button
            type="button"
            variant="secondary"
            leading={<IconChevronCollapse />}
            onClick={() => setGraphCmd({ type: 'collapseAll', nonce: Date.now() })}
          >
            Collapse all
          </Button>
        </div>
      </div>

      <div className="ds-graph-shell">
        <DependencyGraph
          graph={graph}
          highlightNodeIds={highlightIds}
          focusNodeId={focusNodeId}
          command={graphCmd}
          onNodeClick={async (name) => {
            setOpen(true);
            setPkg(name);
            setLoading(true);
            setError(null);
            setMetadata(null);
            try {
              const m = await getNpmPackageMetadata(name);
              setMetadata(m);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setLoading(false);
            }
          }}
        />
      </div>

      <div className="ds-graph-hint">
        Click a node for npm metadata · Scroll to zoom · Drag nodes · Pan empty canvas
        {query.trim() ? ` · Matches: ${matchCount}` : ''}
        {query.trim() && matchCount > 0 ? (
          <>
            {' · '}
            <button
              type="button"
              onClick={() => {
                const first = graph.nodes.find((n) => highlightIds.has(n.id));
                setFocusNodeId(first?.id ?? null);
              }}
            >
              Jump to first match
            </button>
          </>
        ) : null}
      </div>

      {open &&
        createPortal(
          <div className="ds-modal-backdrop" onClick={() => setOpen(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="pkg-modal-heading"
              onClick={(e) => e.stopPropagation()}
              className="ds-modal-dialog"
            >
              <div className="ds-drawer-header">
                <h2 id="pkg-modal-heading" className="ds-drawer-heading">
                  Package overview
                </h2>
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  Close
                </Button>
              </div>

              <div className="ds-drawer-body ds-drawer-body--split">
                <aside className="ds-drawer-side" aria-label="Selected package">
                  <div className="ds-drawer-side-meta">
                    {pkg ? (
                      <h3 className="ds-drawer-package-title">{pkg}</h3>
                    ) : null}
                    {displayVersion ? (
                      <p className="ds-drawer-version">v{displayVersion}</p>
                    ) : null}
                    {selectedNode && selectedNode.id !== 'root' ? (
                      <RiskBadge level={selectedNode.riskLevel} size="sm" />
                    ) : null}
                    <Button
                      type="button"
                      variant="primary"
                      className="ds-drawer-cta"
                      leading={<IconExternalLink />}
                      onClick={goToPackageDetails}
                      disabled={!pkg}
                    >
                      Open package details
                    </Button>
                    <p style={{ margin: 0, fontSize: 11, color: 'var(--text-2)', lineHeight: 1.45 }}>
                      Full vulnerabilities, maintainers, and remediation on the package page.
                    </p>
                  </div>
                </aside>

                <div className="ds-drawer-main-col">
                  {loading ? (
                    <Spinner compact size="sm" label="Loading npm metadata…" />
                  ) : null}

                  {!loading && error ? (
                    <div style={{ fontSize: 13, color: 'var(--danger)', lineHeight: 1.5 }}>{error}</div>
                  ) : null}

                  {!loading && metadata ? (
                    <NpmMetadataPanel metadata={metadata} hideIdentity />
                  ) : null}

                  {!loading && !error && !metadata && pkg ? (
                    <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5, margin: 0 }}>
                      Metadata could not be loaded. You can still open the package page for full details.
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
