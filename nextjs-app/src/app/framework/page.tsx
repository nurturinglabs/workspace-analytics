type MetricCard = {
  number: number;
  name: string;
  description: string;
  formula: string;
  meta: { label: string; value: string }[];
};

const METRICS: MetricCard[] = [
  {
    number: 1,
    name: 'Reliable seat supply',
    description:
      'The count of seats available for assignment, by building × floor × space type, reconciled to OpenBlue and adjusted for unavailable inventory.',
    formula:
      'reliable_seats = openblue.seats - (out_of_service + reserved_executive + capital_project_floors)',
    meta: [
      { label: 'Source of truth', value: 'OpenBlue (inventory) × FM service status × project plan' },
      { label: 'Decision informed', value: 'Allocation, re-stack capacity, sublease feasibility' },
      { label: 'Refresh', value: 'Weekly · last-known-good snapshot' },
      { label: 'Known assumption', value: 'Treats neighborhood-assigned seats as supply (not demand)' },
    ],
  },
  {
    number: 2,
    name: 'Peak day utilization',
    description:
      'The highest-day-of-week observed utilization rate, calculated over a rolling 8-week window. Used for capacity sizing — averaging hides the real demand.',
    formula: 'peak_util = MAX(daily_occupied / reliable_seats) over rolling 8w window, by building × dow',
    meta: [
      { label: 'Source of truth', value: 'Badge feed (presence) ÷ reliable_seats (OpenBlue)' },
      { label: 'Decision informed', value: 'Capacity risk, peak-day overflow planning' },
      { label: 'Refresh', value: 'Daily' },
      { label: 'Known assumption', value: 'Badge tailgating ~3-5% upward bias; documented & reported alongside' },
    ],
  },
  {
    number: 3,
    name: 'Capacity risk index',
    description:
      'A categorical signal flagging building × day-of-week combinations approaching unsafe density. Translates utilization into action thresholds.',
    formula: 'risk = HIGH if peak_util > 0.85, MEDIUM if 0.70-0.85, LOW if < 0.70',
    meta: [
      { label: 'Source of truth', value: 'Derived from peak_util' },
      { label: 'Decision informed', value: 'Where to add capacity, where to consolidate' },
      { label: 'Threshold rationale', value: '85% reflects effective full-occupancy once collaboration spaces are excluded' },
      { label: 'Known assumption', value: 'Thresholds will be revisited after sensor coverage hits 90%+' },
    ],
  },
  {
    number: 4,
    name: 'Space type performance',
    description:
      'For each space type, the demand-adjusted utilization — accounting for booking no-shows on reservable spaces. Tells design which space types are working.',
    formula: 'demand_index = utilization_pct × (1 - no_show_pct) × 100',
    meta: [
      { label: 'Source of truth', value: 'Sensors (utilization) × reservation system (no-shows)' },
      { label: 'Decision informed', value: 'Future workspace design, mix changes, retrofit priorities' },
      { label: 'Verdict thresholds', value: '>75% under-supplied · 40-75% balanced · <40% over-supplied' },
      { label: 'Known assumption', value: 'Sensor coverage is 71% — gaps documented & reported' },
    ],
  },
  {
    number: 5,
    name: 'Allocation reconciliation',
    description:
      'For each team, the gap between assigned seats and observed peak attendance. Surfaces over-allocation that could be reclaimed without footprint reduction.',
    formula: 'over_under = assigned_seats - peak_day_attendance',
    meta: [
      { label: 'Source of truth', value: 'OpenBlue (assignments) × badge (peak) × HR (team)' },
      { label: 'Decision informed', value: 'Team allocation negotiations, neighborhood right-sizing' },
      { label: 'Refresh', value: 'Weekly · trailing 8 weeks' },
      { label: 'Known assumption', value: 'Treats badged-into-building as "in-seat" — sensor-level upgrade in Phase 2' },
    ],
  },
];

export default function FrameworkPage() {
  return (
    <section>
      <header className="doc-header">
        <div className="doc-meta">
          <span><span className="dot" />Section 02</span>
          <span>Metrics framework</span>
        </div>
        <h1 className="doc-title">
          What we measure, <em>how we calculate it</em>, and why it matters.
        </h1>
        <p className="doc-deck">
          Five core metrics aligned to real campus planning decisions. Each carries an
          explicit definition, calculation logic, source-of-truth, and the decision it
          informs — so the same number means the same thing across every report.
        </p>
      </header>

      <div className="section-num">§ 02.1 — Design principle</div>
      <p>
        <strong>OpenBlue is the authoritative source for space inventory.</strong> Every
        metric that touches &ldquo;what space exists&rdquo; reconciles to OpenBlue first.
        Other sources (sensors, badge, reservations) are layered on top — never substituted.
        This is the single most important decision in the framework. It eliminates the
        &ldquo;which number is right?&rdquo; conversation.
      </p>

      <div className="ascii-rule">———————————————————————————————————————————</div>

      {METRICS.map((m) => (
        <div className="metric-card" key={m.number}>
          <div className="name">{m.number} · {m.name}</div>
          <p style={{ fontSize: 14, color: 'var(--ink-soft)', margin: '8px 0 0' }}>{m.description}</p>
          <div className="formula">{m.formula}</div>
          <div className="meta-row">
            {m.meta.map((item) => (
              <div key={item.label}>
                <div className="meta-label">{item.label}</div>
                <div className="meta-value">{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="section-num" style={{ marginTop: 48 }}>§ 02.2 — Calculation logic, in SQL</div>
      <p>
        Every metric above is implemented as a Postgres view in our staging environment.
        Below: the canonical definitions, executable and version-controlled.
      </p>

      <pre className="sql-block">
<span className="com">{`-- Metric 1: Reliable seat supply (by building × floor × space type)`}</span>{`
`}<span className="kw">create or replace view</span>{` v_reliable_seat_supply `}<span className="kw">as</span>{`
`}<span className="kw">select</span>{`
  s.building_id,
  s.floor,
  s.space_type,
  `}<span className="fn">count</span>{`(*)                                              `}<span className="kw">as</span>{` seats_in_inventory,
  `}<span className="fn">count</span>{`(*) `}<span className="fn">filter</span>{` (`}<span className="kw">where</span>{` s.status = `}<span className="str">'IN_SERVICE'</span>{`)       `}<span className="kw">as</span>{` reliable_seats,
  `}<span className="fn">count</span>{`(*) `}<span className="fn">filter</span>{` (`}<span className="kw">where</span>{` s.status = `}<span className="str">'OUT_OF_SERVICE'</span>{`)   `}<span className="kw">as</span>{` out_of_service,
  `}<span className="fn">count</span>{`(*) `}<span className="fn">filter</span>{` (`}<span className="kw">where</span>{` s.status = `}<span className="str">'CAPITAL_PROJECT'</span>{`)  `}<span className="kw">as</span>{` in_capital_project
`}<span className="kw">from</span>{` openblue.spaces s
`}<span className="kw">group by</span>{` s.building_id, s.floor, s.space_type;`}
      </pre>

      <pre className="sql-block">
<span className="com">{`-- Metric 3: Capacity risk by building × day-of-week (rolling 8-week window)`}</span>{`
`}<span className="kw">create or replace view</span>{` v_capacity_risk `}<span className="kw">as</span>{`
`}<span className="kw">with</span>{` windowed `}<span className="kw">as</span>{` (
  `}<span className="kw">select</span>{` *
  `}<span className="kw">from</span>{` v_daily_building_utilization
  `}<span className="kw">where</span>{` day >= `}<span className="fn">current_date</span>{` - `}<span className="kw">interval</span>{` `}<span className="str">'8 weeks'</span>{`
)
`}<span className="kw">select</span>{`
  building_id,
  day_of_week,
  `}<span className="fn">avg</span>{`(utilization_pct)   `}<span className="kw">as</span>{` avg_utilization,
  `}<span className="fn">max</span>{`(utilization_pct)   `}<span className="kw">as</span>{` peak_utilization,
  `}<span className="kw">case</span>{`
    `}<span className="kw">when</span>{` `}<span className="fn">max</span>{`(utilization_pct) > 0.85 `}<span className="kw">then</span>{` `}<span className="str">'HIGH'</span>{`
    `}<span className="kw">when</span>{` `}<span className="fn">max</span>{`(utilization_pct) > 0.70 `}<span className="kw">then</span>{` `}<span className="str">'MEDIUM'</span>{`
    `}<span className="kw">else</span>{`                                  `}<span className="str">'LOW'</span>{`
  `}<span className="kw">end</span>{`                    `}<span className="kw">as</span>{` risk_level,
  `}<span className="fn">count</span>{`(*)               `}<span className="kw">as</span>{` observations
`}<span className="kw">from</span>{` windowed
`}<span className="kw">group by</span>{` building_id, day_of_week;`}
      </pre>
    </section>
  );
}
