import { MetadataPanel } from '@/components/package/MetadataPanel';
import type { PackageMetadata } from '@/types';
interface Props { metadata: PackageMetadata; }
export function MetadataSection({ metadata }: Props) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">Package Metadata</div>
      <MetadataPanel metadata={metadata}/>
    </div>
  );
}
