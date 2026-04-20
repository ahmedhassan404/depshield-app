interface Props {
  title: string;
  subtitle?: string;
}

export function ComingSoonCard({ title, subtitle = 'Coming soon' }: Props) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">{title}</div>
      <div style={{ padding: '14px 0', textAlign: 'center', color: 'var(--text-2)', fontSize: 12 }}>
        {subtitle}
      </div>
    </div>
  );
}

