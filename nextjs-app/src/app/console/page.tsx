import {
  getCapacityRisk,
  getSeatSupply,
  getSpaceTypePerformance,
  getTeamAllocation,
  SeatSupplyRow,
} from '@/lib/supabase';
import { BUILDINGS, SPACE_TYPES, buildingName } from '@/lib/config';
import Heatmap from '@/components/Heatmap';
import Tabs from '@/components/Tabs';
import SeatSupplyStack from '@/components/charts/SeatSupplyStack';
import SpacePerfTable from '@/components/SpacePerfTable';
import AllocationTable from '@/components/AllocationTable';

export const dynamic = 'force-dynamic';

function buildSeatSupplyStack(rows: SeatSupplyRow[]) {
  const buildingNames = BUILDINGS.map((b) => b.name);
  const init: Record<string, Record<string, number>> = {};
  for (const st of SPACE_TYPES) {
    init[st.code] = {};
    for (const b of BUILDINGS) init[st.code][b.name] = 0;
  }
  for (const r of rows) {
    if (!init[r.space_type]) {
      init[r.space_type] = {};
      for (const b of BUILDINGS) init[r.space_type][b.name] = 0;
    }
    const bName = buildingName(r.building_id);
    init[r.space_type][bName] = (init[r.space_type][bName] ?? 0) + (Number(r.reliable_seats) || 0);
  }
  const out = SPACE_TYPES.map((st) => {
    const entry: Record<string, string | number> = { spaceType: st.label };
    for (const b of buildingNames) entry[b] = init[st.code]?.[b] ?? 0;
    return entry;
  }).filter((row) => buildingNames.some((b) => Number(row[b]) > 0));
  return { data: out, buildings: buildingNames };
}

export default async function ConsolePage() {
  const [risk, supply, perf, teams] = await Promise.all([
    getCapacityRisk(),
    getSeatSupply(),
    getSpaceTypePerformance(),
    getTeamAllocation(),
  ]);

  const stack = buildSeatSupplyStack(supply);

  const tabs = [
    {
      key: 'capacity',
      label: 'Capacity risk',
      content: (
        <div className="panel">
          <div className="panel-title">
            <h3>Capacity risk · building × day-of-week</h3>
            <span className="label">Source: v_capacity_risk · 8-week rolling</span>
          </div>
          <p style={{ fontSize: 14, marginBottom: 24 }}>
            Where the campus runs hot. Cells flagged HIGH approach unsafe density on peak
            days. The pattern is unmistakable — Tuesday and Wednesday are the binding
            constraint on three of four buildings.
          </p>
          <Heatmap rows={risk} />
          <p
            style={{
              fontSize: 13,
              color: 'var(--ink-mute)',
              marginTop: 24,
              marginBottom: 0,
            }}
          >
            <strong style={{ color: 'var(--ink)' }}>Decision this informs:</strong> Whether
            to add seats in Tower One (peak HIGH) or shift demand toward Commons
            (consistently LOW). The data favors demand-shifting over capital expansion.
          </p>
        </div>
      ),
    },
    {
      key: 'seatsupply',
      label: 'Seat supply',
      content: (
        <div className="panel">
          <div className="panel-title">
            <h3>Reliable seat supply · by building &amp; space type</h3>
            <span className="label">Source: v_reliable_seat_supply</span>
          </div>
          <p style={{ fontSize: 14, marginBottom: 24 }}>
            The denominator for every other metric. Reconciles OpenBlue inventory against
            operational status — out-of-service, executive-reserved, and capital project
            floors are excluded.
          </p>
          {stack.data.length > 0 ? (
            <SeatSupplyStack data={stack.data} buildings={stack.buildings} />
          ) : (
            <div className="empty-note">No seat-supply rows — load the Supabase seed.</div>
          )}
          <p
            style={{
              fontSize: 13,
              color: 'var(--ink-mute)',
              marginTop: 24,
              marginBottom: 0,
            }}
          >
            <strong style={{ color: 'var(--ink)' }}>Decision this informs:</strong>{' '}
            Negotiations with team leaders about allocation. The conversation starts from
            agreed inventory — not from a spreadsheet someone built last quarter.
          </p>
        </div>
      ),
    },
    {
      key: 'spaceperf',
      label: 'Space type performance',
      content: (
        <div className="panel">
          <div className="panel-title">
            <h3>Space type performance · demand-adjusted utilization</h3>
            <span className="label">Source: v_space_type_performance</span>
          </div>
          <p style={{ fontSize: 14, marginBottom: 24 }}>
            Tells design which space types are pulling their weight. Adjusts for no-shows on
            reservable spaces — large meeting rooms book frequently but show up only ~70% of
            the time.
          </p>
          <SpacePerfTable rows={perf} />
          <p
            style={{
              fontSize: 13,
              color: 'var(--ink-mute)',
              marginTop: 24,
              marginBottom: 0,
            }}
          >
            <strong style={{ color: 'var(--ink)' }}>Decision this informs:</strong> The
            design vocabulary for the next refresh cycle. Add focus rooms and phone booths;
            convert under-supplied large rooms to medium rooms or team neighborhoods.
          </p>
        </div>
      ),
    },
    {
      key: 'alloc',
      label: 'Allocation reconciliation',
      content: (
        <div className="panel">
          <div className="panel-title">
            <h3>Team allocation reconciliation</h3>
            <span className="label">Source: v_team_allocation</span>
          </div>
          <p style={{ fontSize: 14, marginBottom: 24 }}>
            Assigned seats vs. peak-day attendance. Where the gap is large, the team is
            over-allocated relative to actual demand — seats that could be reclaimed without
            footprint reduction.
          </p>
          <AllocationTable rows={teams} />
          <p
            style={{
              fontSize: 13,
              color: 'var(--ink-mute)',
              marginTop: 24,
              marginBottom: 0,
            }}
          >
            <strong style={{ color: 'var(--ink)' }}>Decision this informs:</strong> Where to
            start the allocation conversation. Six teams account for roughly 70% of the total
            reclaimable seat opportunity — start there.
          </p>
        </div>
      ),
    },
  ];

  return (
    <section>
      <header className="doc-header">
        <div className="doc-meta">
          <span><span className="dot" />Section 04</span>
          <span>Live console</span>
        </div>
        <h1 className="doc-title">
          The console — <em>four views, four decisions.</em>
        </h1>
        <p className="doc-deck">
          Each view answers a question Campus Strategy actually asks. Each is sourced from
          named SQL views above. Each carries the assumptions that make the number
          defensible.
        </p>
      </header>

      <Tabs tabs={tabs} initial="capacity" />
    </section>
  );
}
