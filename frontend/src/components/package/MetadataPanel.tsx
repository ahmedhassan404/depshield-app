import type { PackageMetadata } from '@/types';
import { DetailRow } from '@/components/ui/DetailRow';

/** Backend may send extra fields beyond the core `PackageMetadata` type. */
type PanelMetadata = PackageMetadata & {
  homepageUrl?: string;
  repositoryUrl?: string;
  maintainerCount?: number;
  publishDate?: string;
  weeklyDownloads?: number;
  sizeBytes?: number;
};

interface Props {
  metadata: PanelMetadata;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  if (bytes < k) return `${bytes} B`;
  const kb = bytes / k;
  if (kb < k) return `${kb.toFixed(1)} KB`;
  const mb = kb / k;
  if (mb < k) return `${mb.toFixed(1)} MB`;
  return `${(mb / k).toFixed(1)} GB`;
}

export function MetadataPanel({ metadata }: Props) {
  const repo = metadata.repositoryUrl;
  const homepage = metadata.homepageUrl;

  return (
    <div>
      <DetailRow label="Package name" value={metadata.packageName} mono />
      <DetailRow label="Version" value={`v${metadata.version}`} mono />
      <DetailRow label="Author" value={metadata.author || 'Unknown'} />
      <DetailRow label="Direct dependencies" value={metadata.dependenciesCount ?? '—'} />
      <DetailRow label="License" value={metadata.license ?? 'Unknown'} />
      {typeof metadata.maintainerCount === 'number' ? (
        <DetailRow label="Maintainers" value={metadata.maintainerCount} />
      ) : null}
      {typeof metadata.weeklyDownloads === 'number' ? (
        <DetailRow label="Weekly downloads" value={metadata.weeklyDownloads.toLocaleString()} />
      ) : null}
      {typeof metadata.sizeBytes === 'number' ? (
        <DetailRow label="Package size" value={formatBytes(metadata.sizeBytes)} />
      ) : null}
      {repo ? (
        <DetailRow
          label="Repository"
          value={
            <a href={repo} target="_blank" rel="noreferrer">
              {repo}
            </a>
          }
        />
      ) : null}
      {homepage ? (
        <DetailRow
          label="Homepage"
          value={
            <a href={homepage} target="_blank" rel="noreferrer">
              {homepage}
            </a>
          }
        />
      ) : null}
      <DetailRow label="Description" value={metadata.description?.trim() ? metadata.description : '—'} />
    </div>
  );
}
