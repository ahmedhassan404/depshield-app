import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import type { VersionEntry } from '@/types';

interface Props { versions: VersionEntry[]; }

export function VersionTimeline({ versions }: Props) {
  const data = [...versions].reverse().map(v => ({
    version: v.version,
    date: new Date(v.publishedAt).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
    size_kb: Math.round(v.sizeBytes / 1024),
  }));

  return (
    <div style={{ height: 180 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
          <defs>
            <linearGradient id="sizeGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3}/>
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02}/>
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tick={{ fill: '#4d6480', fontSize: 10 }} axisLine={false} tickLine={false}/>
          <YAxis tick={{ fill: '#4d6480', fontSize: 10 }} axisLine={false} tickLine={false} width={40}
            tickFormatter={v => `${v}kb`}/>
          <Tooltip
            contentStyle={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: 'var(--text-1)' }} itemStyle={{ color: 'var(--accent)' }}
            formatter={(value) => value != null ? [`${value} KB`, 'Size'] : ['', '']}
          />
          <Area type="monotone" dataKey="size_kb" stroke="var(--accent)" strokeWidth={2}
            fill="url(#sizeGrad)" dot={{ fill: 'var(--accent)', r: 3 }}
            activeDot={{ r: 5, fill: 'var(--accent)' }}/>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
