import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: ReactNode;
  mono?: boolean;
}

export function DetailRow({ label, value, mono }: Props) {
  return (
    <div className="ds-detail-row">
      <span className="ds-detail-row__label">{label}</span>
      <span className={`ds-detail-row__value ${mono ? 'mono' : ''}`.trim()}>{value}</span>
    </div>
  );
}
