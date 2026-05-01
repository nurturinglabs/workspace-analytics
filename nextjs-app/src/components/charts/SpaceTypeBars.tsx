'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';

type Row = { label: string; pct: number };

function colorFor(pct: number) {
  if (pct > 75) return '#a8442a'; // terra
  if (pct < 40) return '#4a5568'; // slate
  return '#5a6b3a';               // moss
}

export default function SpaceTypeBars({ data }: { data: Row[] }) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 12, bottom: 4 }}
        >
          <CartesianGrid stroke="#e6e0cd" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={{ fontFamily: 'JetBrains Mono', fontSize: 9, fill: '#6b6b62' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v}%`}
          />
          <YAxis
            type="category"
            dataKey="label"
            tick={{ fontSize: 11, fill: '#3a3a35' }}
            tickLine={false}
            axisLine={false}
            width={150}
          />
          <Tooltip
            contentStyle={{ background: '#1a1a17', border: 'none', color: '#f5f1e8', fontSize: 12 }}
            cursor={{ fill: 'rgba(184,113,26,0.05)' }}
            formatter={(v: number) => [`${v}% utilized`, '']}
          />
          <Bar dataKey="pct" barSize={14}>
            {data.map((d, i) => (
              <Cell key={i} fill={colorFor(d.pct)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
