import { MaintainerPanel } from '@/components/package/MaintainerPanel';
import { ComingSoonCard } from '@/components/ui/ComingSoonCard';
import type { MaintainerInfo } from '@/types';

interface Props { maintainers?: MaintainerInfo[]; }

export function MaintainerSection({ maintainers = [] }: Props) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-title">Maintainer Information</div>
      {maintainers.length > 0 ? (
        <MaintainerPanel maintainers={maintainers}/>
      ) : (
        <ComingSoonCard 
          title="Security Analysis" 
          subtitle="We're currently enriching our maintainer database to provide active behavior insights."
        />
      )}
    </div>
  );
}
