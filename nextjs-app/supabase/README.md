# Supabase setup

Everything needed to stand up the Northshore Mutual workspace analytics database.

## Files

- `schema.sql` — tables, views, materialized views, comments. ~6 KB.
- `seed/01..07_*.sql` — 25 split files, each under 1 MB, paste into Supabase SQL editor in numeric order.
- `seed.sql` — same data concatenated into one ~13.5 MB file (for `psql -f`).

## What's in the seed

| Object | Count |
|---|---|
| Buildings | 4 |
| Teams | 12 |
| Spaces | 3,165 |
| Employees | 2,056 (a 1-in-3 sample of the full 6,840-employee population) |
| Badge events | ~158,000 (90 days) |
| Occupancy readings | ~55,000 (8 weeks, Tue/Wed/Thu @ 11am, 71% sensor coverage) |
| Reservations | ~20,000 (8 weeks, weekday bookings) |

Data is generated with a fixed PRNG seed so re-runs produce identical numbers.

## Loading order

1. `schema.sql` — tables, views, materialized views
2. `seed/01_reference.sql` — buildings, teams (truncates existing data)
3. `seed/02_spaces.sql`
4. `seed/03_employees.sql`
5. `seed/04_badges_01.sql` through `04_badges_14.sql` in order
6. `seed/05_readings_01.sql` through `05_readings_04.sql`
7. `seed/06_reservations_01.sql` through `06_reservations_03.sql`
8. `seed/07_refresh.sql` — refreshes materialized views, includes verification queries

## Method A — Supabase SQL editor (no CLI needed)

1. Create a new project at [supabase.com](https://supabase.com)
2. Open **SQL Editor**
3. Paste `schema.sql` → Run
4. Paste each file in `seed/` in numeric order → Run
   - Each file is under 1 MB, runs in 1-3 seconds
   - 25 paste-runs total, ~3-5 minutes end to end
5. Verify with the queries at the bottom of `07_refresh.sql`

## Method B — psql (faster, single command)

```bash
# Connection string from Supabase: Project Settings → Database → Connection string (URI)
export SUPABASE_DB_URL="postgresql://postgres:..."

psql $SUPABASE_DB_URL -f schema.sql
psql $SUPABASE_DB_URL -f seed.sql
```

Total load time: ~30 seconds on a typical Supabase instance.

## Verifying the seed

After `07_refresh.sql` runs, sanity-check with these queries:

```sql
-- Capacity risk: should show MEDIUM-HIGH for B1/B2/B3 on Wed; LOW for B4
select building_id, day_of_week, round(peak_utilization::numeric, 3) as peak, risk_level
from v_capacity_risk
order by building_id, day_of_week;

-- Allocation: top 5 should include Technology, Operations, Underwriting with positive over_under
select team_name, headcount, assigned_seats, peak_day_attendance, over_under
from v_team_allocation
order by over_under desc nulls last
limit 10;

-- Space type: focus rooms ~80%, large meeting rooms ~30%
select space_type, inventory_count, round(utilization_pct::numeric, 2) as util, verdict
from v_space_type_performance
order by utilization_pct desc;
```

If these look right, the dashboard will look right.

## Regenerating the seed

The seed is produced from `scripts/generate-seed.js` at the repo root:

```bash
cd ..   # back to repo root
node scripts/generate-seed.js
```

Uses fixed PRNG seed (`_seed = 42`), so re-runs produce byte-identical output. If you change the generator, re-validate that resulting numbers still match the demo narrative — see `CLAUDE.md`.
