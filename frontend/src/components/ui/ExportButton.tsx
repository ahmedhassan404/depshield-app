import type { ReactNode } from 'react';
import { IconLoader, IconPackage, IconJson } from '@/components/icons/DashboardIcons';

interface Props {
  label: string;
  onClick: () => void;
  loading?: boolean;
  /** sbom | json — picks default icon */
  variant?: 'sbom' | 'json';
  icon?: ReactNode;
}

export function ExportButton({ label, onClick, loading, variant = 'sbom', icon }: Props) {
  const defaultIcon = variant === 'json' ? <IconJson /> : <IconPackage />;
  const leading = loading ? <IconLoader /> : (icon ?? defaultIcon);
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!!loading}
      className="ds-export-btn"
    >
      <span className="ds-export-btn__icon" aria-hidden>
        {leading}
      </span>
      <span>{loading ? 'Generating…' : label}</span>
    </button>
  );
}
