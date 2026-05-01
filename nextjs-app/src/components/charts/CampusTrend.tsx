'use client';

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

type Point = { date: string; pct: number };

export default function CampusTrend({ data }: { data: Point[] }) {
  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
          <CartesianGrid stroke="#e6e0cd" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontFamily: 'JetBrains Mono', fontSize: 10, fill: '#6b6b62' }}
            tickLine={false}
            axisLine={{ stroke: '#e6e0cd' }}
            interval="preserveStartEnd"
            tickFormatter={(d: string) => {
              const dt = new Date(d);
              if (isNaN(dt.getTime())) return d;
              return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            }}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontFamily: 'JetBrains Mono', fontSize: 10, fill: '#6b6b62' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: '#1a1a17',
              border: 'none',
              fontSize: 12,
              color: '#f5f1e8',
            }}
            labelStyle={{ color: '#d4a155', fontFamily: 'JetBrains Mono', fontSize: 11 }}
            formatter={(v: number) => [`${v}% utilized`, '']}
            labelFormatter={(label: string) => {
              const dt = new Date(label);
              return isNaN(dt.getTime())
                ? label
                : dt.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  });
            }}
          />
          <Area
            type="monotone"
            dataKey="pct"
            stroke="#1a1a17"
            strokeWidth={1.5}
            fill="rgba(184, 113, 26, 0.18)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
