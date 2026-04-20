import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface Props { features: Record<string, number>; }

export function MLFeatureChart({ features }: Props) {
  const data = Object.entries(features || {})
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({ name: key.replace(/_/g, ' '), value: Math.round(value * 100) }));

  const colors = ['#ff3d6d', '#ff7043', '#ffb300', '#00d4ff', '#00e676'];

  return (
    <div style={{ height: 180 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, bottom: 5, left: 0 }}>
          <XAxis type="number" domain={[0, 100]} tick={{ fill: '#4d6480', fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`}/>
          <YAxis dataKey="name" type="category" tick={{ fill: '#8fa8c8', fontSize: 11, fontFamily: "'JetBrains Mono'" }} axisLine={false} tickLine={false} width={140}/>
          <Tooltip
            contentStyle={{ background: 'var(--bg-2)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
            formatter={(value) => value != null ? [`${value}%`, 'Importance'] : ['', '']}
            itemStyle={{ color: 'var(--text-0)' }}
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
            {data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]}/>)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
