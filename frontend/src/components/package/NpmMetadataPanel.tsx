import type { ReactNode } from 'react';
import type { NpmPackageMetadata } from '@/services/npmMetadata.service';
import { DetailRow } from '@/components/ui/DetailRow';

interface Props {
  metadata: NpmPackageMetadata;
  /** Hide name & version rows when shown elsewhere (e.g. graph drawer sidebar). */
  hideIdentity?: boolean;
}

export function NpmMetadataPanel({ metadata, hideIdentity }: Props) {
  const rows: { label: string; value: ReactNode; mono?: boolean }[] = [
    { label: 'Package name', value: metadata.name, mono: true },
    { label: 'Version', value: metadata.version, mono: true },
    { label: 'Description', value: metadata.description || '—' },
    { label: 'Author', value: metadata.author || '—' },
    { label: 'License', value: metadata.license || 'unknown' },
    { label: 'Dependencies', value: metadata.dependenciesCount },
  ];

  const visible = hideIdentity ? rows.filter((r) => r.label !== 'Package name' && r.label !== 'Version') : rows;

  return (
    <div>
      {visible.map((row) => (
        <DetailRow key={row.label} label={row.label} value={row.value} mono={row.mono} />
      ))}
    </div>
  );
}
