'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

type Row = { team: string; assigned: number; peak: number };

export default function AllocationBars({ data }: { data: Row[] }) {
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
            tick={{ fontFamily: 'JetBrains Mono', fontSize: 9, fill: '#6b6b62' }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="team"
            tick={{ fontSize: 11, fill: '#3a3a35' }}
            tickLine={false}
            axisLine={false}
            width={130}
          />
          <Tooltip
            contentStyle={{ background: '#1a1a17', border: 'none', color: '#f5f1e8', fontSize: 12 }}
            cursor={{ fill: 'rgba(184,113,26,0.05)' }}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, paddingTop: 8 }}
            iconType="square"
            iconSize={10}
          />
          <Bar dataKey="assigned" name="Assigned seats" fill="#ebe6d8" stroke="#1a1a17" strokeWidth={1} barSize={14} />
          <Bar dataKey="peak" name="Peak attendance" fill="#b8711a" barSize={14} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
