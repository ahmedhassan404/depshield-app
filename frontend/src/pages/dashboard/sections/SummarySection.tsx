import { SummaryStatCard } from '@/components/ui/SummaryStatCard';
import type { ScanReport } from '@/types';

interface Props {
  report: ScanReport;
}

export function SummarySection({ report }: Props) {
  return (
    <div className="summary-stats-grid">
      <SummaryStatCard label="Total dependencies" value={report.totalDependencies} accent="var(--accent)" />
      <SummaryStatCard
        label="High risk"
        value={report.highRiskCount}
        accent="var(--danger)"
        sublabel="Immediate action"
      />
      <SummaryStatCard
        label="Suspicious"
        value={report.mediumRiskCount}
        accent="var(--warning)"
        sublabel="Manual review"
      />
      <SummaryStatCard
        label="Safe"
        value={report.lowRiskCount}
        accent="var(--success)"
        sublabel="No issues detected"
      />
    </div>
  );
}
