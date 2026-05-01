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

type StackRow = Record<string, string | number>;

const BUILDING_COLORS: Record<string, string> = {
  'Tower One': '#1a1a17',
  'Tower Two': '#b8711a',
  'Commons': '#5a6b3a',
  'Franklin Annex': '#4a5568',
};

export default function SeatSupplyStack({
  data,
  buildings,
}: {
  data: StackRow[];
  buildings: string[];
}) {
  return (
    <div className="chart-wrap tall">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 56 }}>
          <CartesianGrid stroke="#e6e0cd" vertical={false} />
          <XAxis
            dataKey="spaceType"
            tick={{ fontSize: 10, fill: '#3a3a35' }}
            tickLine={false}
            axisLine={{ stroke: '#e6e0cd' }}
            angle={-30}
            textAnchor="end"
            interval={0}
            height={60}
          />
          <YAxis
            tick={{ fontFamily: 'JetBrains Mono', fontSize: 10, fill: '#6b6b62' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{ background: '#1a1a17', border: 'none', color: '#f5f1e8', fontSize: 12 }}
            cursor={{ fill: 'rgba(184,113,26,0.05)' }}
          />
          <Legend
            wrapperStyle={{ fontSize: 11, paddingTop: 12 }}
            iconType="square"
            iconSize={10}
          />
          {buildings.map((b) => (
            <Bar
              key={b}
              dataKey={b}
              stackId="a"
              fill={BUILDING_COLORS[b] ?? '#4a5568'}
              barSize={28}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
