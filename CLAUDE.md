# CLAUDE.md

This file is the handoff doc for Claude Code (or any AI coding agent) picking up this project. Read it fully before making changes.

---

## What this project is

A portfolio piece — a working workspace analytics console — built in response to a Workspace Analytics Lead contract role at a Milwaukee financial services company. It demonstrates the candidate's ability to execute the role's deliverables: define metrics, evaluate data sources, build decision-ready dashboards, and produce a multi-phase roadmap.

The fictional company is **Northshore Mutual**, a 6,840-employee Milwaukee insurer with a 4-building campus.

---

## Current state

Two parallel implementations exist:

1. **`/demo`** — a single-page HTML demo with mocked data baked into JS. Fully functional. This is the artifact the candidate currently shares with hiring managers. Do not break this.
2. **`/nextjs-app`** — the Next.js + Supabase implementation. **Currently incomplete** — schema, seed file, Supabase client, package.json exist. **Pages and components do NOT exist yet.** Your job is to finish this.

The HTML demo in `/demo` is the **visual reference**. The Next.js app must reach feature and visual parity with it, then go beyond by reading from real Supabase data.

---

## Your mission

Take `/nextjs-app` from skeleton to deployed. Specifically:

1. Build out the 5 routes (executive, framework, readiness, console, roadmap) using the HTML demo as visual reference
2. Wire each route to read from Supabase via the existing `src/lib/supabase.ts` query functions
3. Match the editorial aesthetic of the HTML demo (Fraunces serif + Inter sans + ochre accent on bone background)
4. Deploy to Vercel and connect Supabase
5. Update root `README.md` with the live Vercel URL

Stretch goals (only if all above is done):
- Add a building filter on the console page
- Add CSV export from the allocation reconciliation table
- Add a "Print to PDF" stylesheet that produces a leave-behind document

---

## Guardrails — read carefully

- **The user does not want the words "haagLABS" or "Senior Data Engineer" anywhere in this repo.** Currently confirmed clean. Do not add them.
- **Author signature is just "Umesh Narayanappa".** No title, no company. Already placed in `demo/index.html` sidebar footer and `README.md`.
- **Do not change the metric definitions or SQL view names** in `nextjs-app/supabase/schema.sql`. They are version-controlled framework.
- **Do not regenerate seed data casually.** The seed files in `nextjs-app/supabase/seed/` (and the concatenated `seed.sql`) produce specific known-good metric outputs that match the HTML demo's narrative (e.g. Tower One peaks Wed, Tech team has ~500 reclaimable seats, sensor coverage 71%). The generator uses a fixed PRNG seed (42) — re-running `node scripts/generate-seed.js` produces identical numbers. If you change the generator, re-validate the narrative.
- **Stay editorial.** No emojis, no purple gradients, no SaaS-product chrome. Think *commissioned strategy report*, not *startup dashboard*.
- **Real Postgres, not mocks.** Once the user has loaded the seed to Supabase, every page must read live data via the SDK. The Next.js app's value over the HTML demo is precisely that it talks to a real database.

---

## Stack

- **Framework:** Next.js 14 (App Router, RSC by default)
- **Language:** TypeScript strict mode
- **Styling:** Tailwind + custom CSS variables (mirroring `demo/index.html`)
- **Charts:** Recharts (already in `package.json`)
- **Data:** Supabase JS SDK (already configured in `src/lib/supabase.ts`)
- **Deploy:** Vercel for app, Supabase managed for DB

---

## Visual system (must match HTML demo exactly)

```css
/* From demo/index.html - copy these to globals.css */
--ink: #1a1a17;
--ink-soft: #3a3a35;
--ink-mute: #6b6b62;
--bone: #f5f1e8;
--bone-dark: #ebe6d8;
--paper: #faf7ee;       /* page background */
--rule: #d8d2c0;
--rule-soft: #e6e0cd;
--ochre: #b8711a;       /* accent color */
--ochre-soft: #d4a155;
--terra: #a8442a;       /* danger/high */
--moss: #5a6b3a;        /* success/low */
--slate: #4a5568;

/* Fonts (already imported in HTML demo) */
--serif: 'Fraunces', Georgia, serif;
--sans: 'Inter', system-ui, sans-serif;
--mono: 'JetBrains Mono', Menlo, monospace;
```

Layout: 240px dark sidebar (ink) + main content area on bone/paper background. Document-style typography — Fraunces for headlines, Inter for body, JetBrains Mono for numbers and labels.

The dark sidebar uses ochre as accent for active nav items. Section numbers ("§ 01.1") are in mono caps. Headlines use Fraunces with italic ochre highlights ("A clear, credible *measurement* of how our workspace is used").

---

## Data flow

```
Supabase (Postgres)
  ├── openblue.buildings, openblue.spaces
  ├── employees, teams
  ├── badge_events, occupancy_readings, reservations
  └── views: v_reliable_seat_supply, v_capacity_risk,
            v_space_type_performance, v_team_allocation,
            v_daily_building_utilization
       │
       ▼
src/lib/supabase.ts (typed query functions, already written)
       │
       ▼
Next.js Server Components (fetch server-side, render)
       │
       ▼
Editorial UI components (charts, tables, pull quotes)
```

Use **server components for data fetching** (the queries are already defined). Pass data as props to client components only when interactivity is needed (Recharts components, tab switchers).

---

## Seed data loading

The seed produces ~158K badge events, ~55K occupancy readings, ~20K reservations across 90 days. Total seed SQL is ~13.5MB, split into 25 files under 1MB each so they paste cleanly into Supabase SQL editor.

**Two ways to load:**

A) Supabase SQL editor (no CLI needed): paste each file in `nextjs-app/supabase/seed/` in numeric order: 01_reference → 02_spaces → 03_employees → 04_badges_01..14 → 05_readings_01..04 → 06_reservations_01..03 → 07_refresh.

B) Postgres CLI (faster): `psql $SUPABASE_DB_URL -f nextjs-app/supabase/schema.sql && psql $SUPABASE_DB_URL -f nextjs-app/supabase/seed.sql` (the concatenated single-file version, 13.5MB).

After loading, run the verification queries at the bottom of `07_refresh.sql` to confirm metrics produce expected numbers.

---

## Routes — what each one needs

### `/` (Executive summary)

Reference: `demo/index.html` `#view-executive` section.

- Doc header with kicker ("NORTHSHORE MUTUAL · CAMPUS STRATEGY · Q1 2026"), Fraunces title, italic deck
- 4 hero stats (campus seats, peak utilization, off-peak utilization, source systems)
- 90-day campus utilization line chart (Recharts AreaChart, ochre fill)
- 2-column grid: space type performance horizontal bars + allocation reconciliation grouped bars (top 6 teams)
- Three "signal" callouts highlighting what the data shows
- Pull quote (Fraunces italic, left ochre border)

Data source: `getDailyCampusUtilization()`, `getSpaceTypePerformance()`, `getTeamAllocation()`.

### `/framework` (Metrics framework)

Reference: `demo/index.html` `#view-framework` section.

- 5 metric cards, each showing: name, definition, formula (in mono on bone background), source-of-truth, decision informed, refresh, known assumption
- 2 SQL view code blocks (dark bg, monospace, with syntax-highlighted keywords) — **paste verbatim from `schema.sql`**

Data source: static (the framework definitions don't come from DB; they're text that describes the views).

### `/readiness` (Source readiness)

Reference: `demo/index.html` `#view-readiness` section.

- Summary table: 6 sources × (purpose, coverage %, integrity %, refresh, API, status badge)
- Detail cards for each source (purpose, coverage, integrity, gaps, decisions supported)
- Status badges: READY (moss), PARTIAL (ochre), NOT_READY (terra)

Data source: `sourceReadiness` constant in `src/lib/supabase.ts` (already defined).

### `/console` (The dashboard)

Reference: `demo/index.html` `#view-dashboard` section.

- Tab strip with 4 tabs: Capacity risk | Seat supply | Space type performance | Allocation reconciliation
- **Capacity risk:** heatmap (5 columns Mon-Fri × 4 rows buildings, cells colored by risk level)
- **Seat supply:** stacked bar chart (space types on X, building-stacks on Y) using Recharts
- **Space type performance:** sortable table with verdict badges
- **Allocation reconciliation:** sortable table with reclaimable seats column

Each tab gets a "Decision this informs" footer paragraph.

Data sources: `getCapacityRisk()`, `getSeatSupply()`, `getSpaceTypePerformance()`, `getTeamAllocation()`.

### `/roadmap` (12-18 month plan)

Reference: `demo/index.html` `#view-roadmap` section.

- 3 phases laid out as 2-column rows (number + timeframe on left, content on right)
- Each phase: title, objectives list, deliverables (pill chips), "what good looks like" callout (bone bg, left ochre border, italic Fraunces)
- Closing "Sustainment" section

Data source: static (roadmap is candidate-authored, not DB-derived). Define a `roadmap` const in a config file and render from it.

---

## Acceptance criteria

The Next.js app is "done" when:

- [ ] All 5 routes render and look like the HTML demo (side-by-side comparison passes the squint test)
- [ ] Loading data from Supabase produces results matching the expected ones in `nextjs-app/supabase/README.md`
- [ ] No TypeScript errors, no console errors in browser
- [ ] Mobile responsive (sidebar collapses gracefully under 900px width)
- [ ] Deployed to Vercel with a public URL
- [ ] Root `README.md` updated with the live URL replacing `[your-vercel-url-here]`
- [ ] No mention of "haagLABS" or "Senior Data Engineer" anywhere

---

## Things to check before opening a PR

1. `npm run build` succeeds with no errors
2. `npm run dev` and click through all 5 routes — every route renders, no 500s
3. Disconnect from Supabase (rename env var temporarily) — pages should fail gracefully, not crash with white screen
4. Open in mobile viewport — sidebar should hide or collapse
5. Run `grep -ri "haaglabs\|Senior Data Engineer" .` — must return nothing

---

## Things explicitly out of scope

- **Authentication.** This is a portfolio demo, no login needed.
- **Row-level security.** Disabled in schema; appropriate for demo.
- **Real OpenBlue integration.** The schema mirrors what an OpenBlue feed would look like, but no actual API integration.
- **Editing data through the UI.** Read-only.
- **Multi-tenancy.** One company, one campus.
- **Data refresh.** Static seed; no live ingestion.

---

## If something is unclear

Refer to `demo/index.html` first — it is the visual ground truth.
Refer to `nextjs-app/supabase/schema.sql` second — it is the data ground truth.
Refer to `docs/approach.md` third — it is the candidate's strategic thinking.

Do not invent new features. Do not change the metric definitions. Do not deviate from the editorial aesthetic.
