interface Props {
  label?: string;
  size?: 'sm' | 'md';
  /** Inline row (e.g. drawer) — no full-page min-height */
  compact?: boolean;
}

export function Spinner({ label = 'Loading', size = 'md', compact }: Props) {
  const dim = size === 'sm' ? 28 : 40;
  return (
    <div
      className={`ds-spinner ${compact ? 'ds-spinner--compact' : ''}`.trim()}
      role="status"
      aria-live="polite"
    >
      <span
        className="ds-spinner__ring"
        style={{ width: dim, height: dim }}
        aria-hidden
      />
      {label ? <span className="ds-spinner__label">{label}</span> : null}
    </div>
  );
}
