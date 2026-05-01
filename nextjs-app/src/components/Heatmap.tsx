import { CapacityRiskRow } from '@/lib/supabase';
import { BUILDINGS, DAYS_OF_WEEK, buildingName } from '@/lib/config';

const RISK_COLOR: Record<string, string> = {
  HIGH: '#a8442a',
  MEDIUM: '#b8711a',
  LOW: '#5a6b3a',
};

export default function Heatmap({ rows }: { rows: CapacityRiskRow[] }) {
  if (rows.length === 0) {
    return <div className="empty-note">No capacity-risk rows — load the Supabase seed.</div>;
  }

  const lookup = new Map<string, CapacityRiskRow>();
  for (const r of rows) {
    lookup.set(`${r.building_id}|${r.day_of_week}`, r);
  }

  return (
    <div className="heatmap" role="table" aria-label="Capacity risk by building and day-of-week">
      <div className="heat-header" />
      {DAYS_OF_WEEK.map((d) => (
        <div key={d} className="heat-header">{d}</div>
      ))}
      {BUILDINGS.map((b) => (
        <BuildingRow key={b.id} buildingId={b.id} lookup={lookup} />
      ))}
    </div>
  );
}

function BuildingRow({
  buildingId,
  lookup,
}: {
  buildingId: string;
  lookup: Map<string, CapacityRiskRow>;
}) {
  return (
    <>
      <div className="heat-label">{buildingName(buildingId)}</div>
      {DAYS_OF_WEEK.map((d) => {
        const row = lookup.get(`${buildingId}|${d}`);
        if (!row) {
          return (
            <div key={d} className="heat-cell" style={{ background: '#d8d2c0', color: '#6b6b62' }}>
              —
            </div>
          );
        }
        const pct = Math.round(Number(row.peak_utilization ?? 0) * 100);
        const color = RISK_COLOR[row.risk_level] ?? '#6b6b62';
        return (
          <div key={d} className="heat-cell" style={{ background: color }} title={`${row.risk_level} · ${pct}%`}>
            {pct}%
          </div>
        );
      })}
    </>
  );
}
