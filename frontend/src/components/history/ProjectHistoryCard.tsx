import type { ProjectHistorySummary } from '@/types/history.types';

export function ProjectHistoryCard({
  project,
  selected,
  onSelect,
}: {
  project: ProjectHistorySummary;
  selected: boolean;
  onSelect: () => void;
}) {
  const scanCount = project.scans?.length ?? 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{
        width: '100%',
        textAlign: 'left',
        padding: '12px 14px',
        borderRadius: 10,
        border: selected ? '1px solid var(--accent)' : '1px solid var(--border)',
        background: selected ? 'var(--accent-dim)' : 'var(--bg-1)',
        cursor: 'pointer',
        transition: 'border 0.15s, background 0.15s',
      }}
    >
      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-0)', marginBottom: 4 }}>{project.projectName}</div>
      <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)', marginBottom: 6 }}>
        {project.projectId}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-2)' }}>
        {project.fileType ?? '—'} · {scanCount} scan{scanCount === 1 ? '' : 's'}
      </div>
    </button>
  );
}
