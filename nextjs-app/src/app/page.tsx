import {
  getDailyCampusUtilization,
  getSpaceTypePerformance,
  getTeamAllocation,
  getSeatSupply,
} from '@/lib/supabase';
import {
  rollUpCampusDaily,
  campusStats,
  spaceTypeBarData,
  topAllocationBarData,
} from '@/lib/aggregations';
import CampusTrend from '@/components/charts/CampusTrend';
import SpaceTypeBars from '@/components/charts/SpaceTypeBars';
import AllocationBars from '@/components/charts/AllocationBars';

export const dynamic = 'force-dynamic';

export default async function ExecutivePage() {
  const [daily, spaceTypes, teams, supply] = await Promise.all([
    getDailyCampusUtilization(),
    getSpaceTypePerformance(),
    getTeamAllocation(),
    getSeatSupply(),
  ]);

  const series = rollUpCampusDaily(daily);
  const { peakAvg, offAvg } = campusStats(series);

  const totalSeats = supply.reduce((acc, r) => acc + (Number(r.reliable_seats) || 0), 0);
  const spaceBars = spaceTypeBarData(spaceTypes);
  const allocBars = topAllocationBarData(teams, 6);

  return (
    <section>
      <header className="doc-header">
        <div className="doc-meta">
          <span><span className="dot" />Northshore Mutual</span>
          <span>Campus Strategy &amp; Design</span>
          <span>90-day baseline · Q1 2026</span>
        </div>
        <h1 className="doc-title">
          A clear, credible measurement<br />of <em>how our workspace is used</em>.
        </h1>
        <p className="doc-deck">
          A foundational analytics capability — defining what to measure, evaluating what we
          can reliably measure today, and delivering decision-ready views that inform space
          allocation, campus planning, and future workspace design.
        </p>
      </header>

      <div className="stats-row">
        <div className="stat">
          <div className="stat-label">Campus seats</div>
          <div className="stat-value">{totalSeats > 0 ? totalSeats.toLocaleString() : '—'}</div>
          <div className="stat-note">Across 4 buildings · 33 floors</div>
        </div>
        <div className="stat">
          <div className="stat-label">Peak utilization</div>
          <div className="stat-value"><em>{peakAvg != null ? `${peakAvg}%` : '—'}</em></div>
          <div className="stat-note">Wednesdays · campus average</div>
        </div>
        <div className="stat">
          <div className="stat-label">Off-peak utilization</div>
          <div className="stat-value">{offAvg != null ? `${offAvg}%` : '—'}</div>
          <div className="stat-note">Mondays + Fridays · campus avg</div>
        </div>
        <div className="stat">
          <div className="stat-label">Source systems</div>
          <div className="stat-value">6</div>
          <div className="stat-note">3 ready · 2 partial · 1 not ready</div>
        </div>
      </div>

      <div className="section-num">§ 01.1 — The problem we&apos;re solving</div>
      <h2 className="section-title">Space decisions are being made without consistent evidence.</h2>
      <p>
        Northshore Mutual operates a <strong>~6,840-employee hybrid workforce</strong> across
        four buildings — 33 floors of varied vintage and design vocabulary. Today, four data
        sources speak about workspace use, but none agrees with the others, and none has been
        canonicalized for decision-making.
      </p>
      <p>
        Campus Strategy &amp; Design leaders are making{' '}
        <strong>real estate, allocation, and re-stack decisions</strong> based on inconsistent
        reporting and anecdote. The cost of this isn&apos;t theoretical — it shows up as
        overbuilt floors that sit empty Tuesdays, and team neighborhoods that overflow on
        Wednesdays.
      </p>

      <div className="pull-quote">
        &ldquo;We need to know what &lsquo;good&rsquo; looks like — and have one number for it
        that everyone agrees on.&rdquo;
        <div
          style={{
            fontFamily: 'var(--sans)',
            fontStyle: 'normal',
            fontSize: 13,
            color: 'var(--ink-mute)',
            marginTop: 12,
          }}
        >
          — from a Campus Strategy stakeholder interview
        </div>
      </div>

      <div className="section-num">§ 01.2 — What this engagement delivers</div>
      <h2 className="section-title">A workspace measurement capability — not just dashboards.</h2>

      <div className="grid-3" style={{ marginBottom: 32 }}>
        <div className="panel" style={{ margin: 0 }}>
          <div className="h4">Definition</div>
          <p style={{ fontSize: 14, margin: 0 }}>
            A metrics framework that aligns to real planning decisions — with explicit
            assumptions, calculation logic, and OpenBlue as the authoritative source for
            inventory.
          </p>
        </div>
        <div className="panel" style={{ margin: 0 }}>
          <div className="h4">Diagnosis</div>
          <p style={{ fontSize: 14, margin: 0 }}>
            An honest scorecard of every data source — what we can reliably measure today,
            where the gaps are, and what to use vs. wait on.
          </p>
        </div>
        <div className="panel" style={{ margin: 0 }}>
          <div className="h4">Decision-ready views</div>
          <p style={{ fontSize: 14, margin: 0 }}>
            Four foundational views that translate the data into questions Campus Strategy
            actually asks — not reports nobody reads.
          </p>
        </div>
      </div>

      <div className="section-num">§ 01.3 — What&apos;s already showing up in the data</div>
      <h2 className="section-title">Three early signals worth pulling on.</h2>

      <div className="panel">
        <div className="panel-title">
          <h3>Campus utilization · trailing 90 days</h3>
          <span className="label">Source: badge feed × OpenBlue</span>
        </div>
        {series.length > 0 ? (
          <CampusTrend data={series} />
        ) : (
          <div className="empty-note">
            No daily utilization rows — load the Supabase seed.
          </div>
        )}
        <p
          style={{
            fontSize: 13,
            color: 'var(--ink-mute)',
            marginTop: 16,
            marginBottom: 0,
          }}
        >
          <strong style={{ color: 'var(--ochre)' }}>Signal 1:</strong> A pronounced
          Tue/Wed/Thu peak with Mon/Fri valleys means we&apos;re sizing the campus for a
          3-day demand. The other 2 days are paying rent for empty seats.
        </p>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel-title">
            <h3>Space type performance</h3>
            <span className="label">Inventory vs. demand</span>
          </div>
          {spaceBars.length > 0 ? (
            <SpaceTypeBars data={spaceBars} />
          ) : (
            <div className="empty-note">No space-type rows — load the Supabase seed.</div>
          )}
          <p
            style={{
              fontSize: 13,
              color: 'var(--ink-mute)',
              marginTop: 16,
              marginBottom: 0,
            }}
          >
            <strong style={{ color: 'var(--ochre)' }}>Signal 2:</strong> Focus rooms and phone
            booths run at 75–80%+. Large meeting rooms sit at ~31%. The mix is wrong for a
            hybrid-era workforce.
          </p>
        </div>

        <div className="panel">
          <div className="panel-title">
            <h3>Allocation reconciliation</h3>
            <span className="label">Top 6 teams</span>
          </div>
          {allocBars.length > 0 ? (
            <AllocationBars data={allocBars} />
          ) : (
            <div className="empty-note">No allocation rows — load the Supabase seed.</div>
          )}
          <p
            style={{
              fontSize: 13,
              color: 'var(--ink-mute)',
              marginTop: 16,
              marginBottom: 0,
            }}
          >
            <strong style={{ color: 'var(--ochre)' }}>Signal 3:</strong> Several teams hold
            seat assignments well above their peak attendance. A reconciliation could free
            600–900 seats without adding any real estate.
          </p>
        </div>
      </div>

      <div className="ascii-rule">
        — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · —
      </div>

      <div className="section-num">§ 01.4 — How to read this document</div>
      <p>
        This console is structured as a working deliverable, not a finished report. Section{' '}
        <strong>02</strong> defines the metrics framework. Section <strong>03</strong>{' '}
        evaluates the data sources behind it. Section <strong>04</strong> is the live console
        — the views that translate data into decisions. Section <strong>05</strong> is the
        12–18 month roadmap from &ldquo;data integrity&rdquo; to &ldquo;decision-grade
        insight.&rdquo;
      </p>
    </section>
  );
}
