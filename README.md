# Workspace Analytics Console

A working analytics capability for evidence-based campus planning, built as a portfolio piece in response to a Workspace Analytics Lead role at a Milwaukee financial services firm.

**Live demo:** https://workspace-analytics-project.vercel.app/
**Author:** Umesh Narayanappa

---

## What this is

A self-contained demonstration of how I would approach a workspace analytics engagement:

1. **A metrics framework** — five core metrics with explicit definitions, calculation logic, and the decision each informs.
2. **A data source readiness scorecard** — an honest evaluation of OpenBlue, occupancy sensors, badge data, HR roster, reservations, and Wi-Fi association.
3. **A live console** — four decision-ready views (capacity risk, seat supply, space type performance, allocation reconciliation) backed by real Postgres views.
4. **A 12-18 month roadmap** — phased from data integrity to design feedback.

The fictional company is "Northshore Mutual" — a 6,840-employee Milwaukee insurer with a 4-building campus. Synthetic data reflects realistic hybrid-era patterns (Tue/Wed/Thu peaks, Mon/Fri valleys).

---

## Why this exists

The role description asks for someone who can:

- Define metrics that align to real campus planning decisions
- Establish clear definitions, assumptions, and calculation logic
- Treat OpenBlue as the authoritative source for space inventory
- Evaluate current data sources for what can reliably be measured
- Deliver a small set of decision-ready dashboards
- Develop a 12-18 month roadmap

Rather than describe these capabilities, this repo demonstrates them.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  Synthetic data sources (modeled on real industry feeds)    │
│  OpenBlue · Sensors · Badge · HR · Reservations · Wi-Fi     │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│  Supabase (Postgres)                                         │
│  Tables: openblue.spaces, occupancy_readings, badge_events,  │
│          employees, teams, reservations                      │
│  Views:  v_reliable_seat_supply, v_capacity_risk,            │
│          v_space_type_performance, v_team_allocation         │
└──────────────────────────┬──────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────┐
│  Next.js 14 App Router                                       │
│  /             → Executive summary                           │
│  /framework    → Metrics framework with SQL                  │
│  /readiness    → Source readiness scorecard                  │
│  /console      → 4-view live dashboard                       │
│  /roadmap      → 12-18 month phased plan                     │
└──────────────────────────────────────────────────────────────┘
```

### Stack

- **Frontend:** Next.js 14 · TypeScript · Tailwind · Recharts
- **Backend:** Supabase (Postgres)
- **Hosting:** Vercel + Supabase

---

## Running the demo

The `/demo` directory contains a single-page HTML version with mock data. No backend needed.

```bash
cd demo
python3 -m http.server 8000
# open http://localhost:8000
```

For the full Next.js + Supabase setup, see `nextjs-app/README.md`.

---

## Notes on what's intentional

- **OpenBlue treated as authoritative.** The schema mirrors how a real OpenBlue API feed would land into Postgres.
- **Synthetic data is deliberately realistic, not flattering.** Tower One runs near-capacity Wednesdays. Some teams sit at 50% allocation. Sensor coverage is 71%, not 100%. The point is to demonstrate analyst judgment, not data perfection.
- **The SQL views are the framework.** Everything in the dashboard is sourced from a named view with documented assumptions. That's the credibility loop the JD asks for.

---

## Contact

Umesh Narayanappa · Milwaukee, WI
