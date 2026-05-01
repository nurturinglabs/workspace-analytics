#!/usr/bin/env node
/**
 * Generates seed SQL files for the workspace analytics demo.
 *
 * Strategy: sample 1/3 of the workforce (~2,200 employees) — the metric views
 * scale linearly so utilization rates and risk levels match a full population.
 * This keeps the seed under 10MB total and Supabase SQL editor friendly.
 *
 * Output:
 *   nextjs-app/supabase/seed/01..07_*.sql   (split files, paste into Supabase SQL editor)
 *   nextjs-app/supabase/seed.sql            (concatenated, for psql -f)
 *
 * Run: node scripts/generate-seed.js
 */
const fs = require('fs');
const path = require('path');

const DAYS = 90;
const TODAY = new Date('2026-04-30T00:00:00Z');
const SAMPLE_FACTOR = 3; // 1 in 3 employees represented

// Deterministic PRNG
let _seed = 42;
const rand = () => { _seed = (_seed * 9301 + 49297) % 233280; return _seed / 233280; };

const sqlS = s => s == null ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`;
const sqlB = b => b ? 'true' : 'false';
const chunk = (arr, n) => Array.from({length: Math.ceil(arr.length/n)}, (_, i) => arr.slice(i*n, (i+1)*n));

const BUILDINGS = [
  { id: 'B1', name: 'Tower One',      address: '720 E Wisconsin Ave', floors: 14, year: 1990 },
  { id: 'B2', name: 'Tower Two',      address: '818 E Mason St',      floors: 12, year: 2002 },
  { id: 'B3', name: 'Commons',        address: '611 E Wisconsin Ave', floors: 4,  year: 2018 },
  { id: 'B4', name: 'Franklin Annex', address: 'Franklin, WI',        floors: 3,  year: 2014 }
];

const TEAMS = [
  { code: 'ACT', name: 'Actuarial',           bldg: 'B1', n: 480 },
  { code: 'CLA', name: 'Claims',              bldg: 'B1', n: 920 },
  { code: 'UND', name: 'Underwriting',        bldg: 'B2', n: 760 },
  { code: 'INV', name: 'Investments',         bldg: 'B2', n: 340 },
  { code: 'TEC', name: 'Technology',          bldg: 'B2', n: 1180 },
  { code: 'DAT', name: 'Data & Analytics',    bldg: 'B3', n: 290 },
  { code: 'HR',  name: 'People & Culture',    bldg: 'B3', n: 220 },
  { code: 'FIN', name: 'Finance',             bldg: 'B1', n: 410 },
  { code: 'LEG', name: 'Legal & Compliance',  bldg: 'B1', n: 180 },
  { code: 'MKT', name: 'Marketing',           bldg: 'B3', n: 240 },
  { code: 'OPS', name: 'Operations',          bldg: 'B4', n: 1090 },
  { code: 'EXE', name: 'Executive',           bldg: 'B1', n: 60 }
];

const PLAN = {
  modern:    { OPEN_DESK: 60, FOCUS_ROOM: 8, PHONE_BOOTH: 12, TEAM_NHD: 4, MEETING_SM: 6, MEETING_MD: 3, MEETING_LG: 1, LOUNGE: 8, CAFE: 0 },
  satellite: { OPEN_DESK: 40, FOCUS_ROOM: 4, PHONE_BOOTH: 6,  TEAM_NHD: 2, MEETING_SM: 3, MEETING_MD: 2, MEETING_LG: 0, LOUNGE: 4, CAFE: 0 },
  legacy:    { OPEN_DESK: 80, FOCUS_ROOM: 4, PHONE_BOOTH: 4,  TEAM_NHD: 2, MEETING_SM: 4, MEETING_MD: 2, MEETING_LG: 1, LOUNGE: 2, CAFE: 0 }
};
const planFor = b => b === 'B3' ? 'modern' : b === 'B4' ? 'satellite' : 'legacy';
const DOW_RATE = [0.04, 0.42, 0.71, 0.78, 0.74, 0.38, 0.06];
const TYPE_UTIL = { OPEN_DESK: 0.62, FOCUS_ROOM: 0.81, PHONE_BOOTH: 0.74, TEAM_NHD: 0.58, MEETING_SM: 0.52, MEETING_MD: 0.44, MEETING_LG: 0.31, LOUNGE: 0.39, CAFE: 0.66 };
const TYPE_NOSHOW = { MEETING_SM: 0.18, MEETING_MD: 0.24, MEETING_LG: 0.31, FOCUS_ROOM: 0.08, PHONE_BOOTH: 0.04 };

// Build spaces
const spaces = [];
let sid = 1;
for (const b of BUILDINGS) {
  for (let f = 1; f <= b.floors; f++) {
    const counts = PLAN[planFor(b.id)];
    for (const [type, n] of Object.entries(counts)) {
      for (let i = 0; i < n; i++) {
        const cap = type === 'MEETING_LG' ? 12 : type === 'MEETING_MD' ? 8 : type === 'MEETING_SM' ? 4 : type === 'TEAM_NHD' ? 8 : 1;
        const status = rand() < 0.02 ? 'OUT_OF_SERVICE' : 'IN_SERVICE';
        spaces.push({ id: `S${sid++}`, bldg: b.id, floor: f, type, neighborhood: `${b.id}-F${f}-N${Math.ceil((i+1)/15)}`, capacity: cap, status, team: null });
      }
    }
  }
}

// Assign open desks to teams
const openByBldg = {};
for (const sp of spaces) if (sp.type === 'OPEN_DESK') (openByBldg[sp.bldg] ||= []).push(sp);
for (const t of TEAMS) {
  const target = Math.round(t.n * (0.95 + rand() * 0.15));
  let assigned = 0;
  for (const sp of (openByBldg[t.bldg] || [])) {
    if (sp.team || assigned >= target) continue;
    sp.team = t.code;
    assigned++;
  }
}

// Sample employees (1 in 3)
const employees = [];
let eid = 1;
for (const t of TEAMS) {
  const sampleN = Math.round(t.n / SAMPLE_FACTOR);
  for (let i = 0; i < sampleN; i++) {
    const r = rand();
    const work_mode = r < 0.7 ? 'HYBRID' : r < 0.92 ? 'IN_OFFICE' : 'REMOTE';
    employees.push({ id: `E${eid++}`, team: t.code, bldg: t.bldg, work_mode, active: true });
  }
}

// Badge events (90 days, sampled population)
const badges = [];
for (let dayOffset = DAYS - 1; dayOffset >= 0; dayOffset--) {
  const date = new Date(TODAY);
  date.setUTCDate(date.getUTCDate() - dayOffset);
  const dow = date.getUTCDay();
  const baseRate = DOW_RATE[dow];
  for (const emp of employees) {
    if (emp.work_mode === 'REMOTE') continue;
    const bldgFactor = emp.bldg === 'B3' ? 1.05 : emp.bldg === 'B4' ? 0.78 : 1.0;
    const inOfficeBoost = emp.work_mode === 'IN_OFFICE' ? 1.4 : 1.0;
    const p = Math.min(0.95, baseRate * bldgFactor * inOfficeBoost + (rand() - 0.5) * 0.06);
    if (rand() > p) continue;
    const inH = 7 + Math.floor(rand() * 4);
    const inTs = new Date(date);
    inTs.setUTCHours(inH, Math.floor(rand() * 60), 0, 0);
    const outTs = new Date(inTs.getTime() + (7 + rand() * 2) * 3600 * 1000);
    badges.push({ emp: emp.id, bldg: emp.bldg, ts: inTs.toISOString(), dir: 'IN' });
    badges.push({ emp: emp.id, bldg: emp.bldg, ts: outTs.toISOString(), dir: 'OUT' });
  }
}

// Occupancy readings (8 weeks, Tue/Wed/Thu @ 11am, 71% sensor coverage)
const readings = [];
for (let dayOffset = 56; dayOffset >= 0; dayOffset--) {
  const date = new Date(TODAY);
  date.setUTCDate(date.getUTCDate() - dayOffset);
  if (![2, 3, 4].includes(date.getUTCDay())) continue;
  date.setUTCHours(11, 0, 0, 0);
  for (const sp of spaces) {
    if (sp.status !== 'IN_SERVICE') continue;
    if (rand() > 0.71) continue;
    const baseUtil = TYPE_UTIL[sp.type] ?? 0.5;
    readings.push({ sp: sp.id, ts: date.toISOString(), occ: rand() < baseUtil });
  }
}

// Reservations (8 weeks)
const reservations = [];
const reservable = spaces.filter(s => TYPE_NOSHOW[s.type] !== undefined && s.status === 'IN_SERVICE');
for (let dayOffset = 56; dayOffset >= 0; dayOffset--) {
  const date = new Date(TODAY);
  date.setUTCDate(date.getUTCDate() - dayOffset);
  const dow = date.getUTCDay();
  if (dow === 0 || dow === 6) continue;
  const dayWeight = DOW_RATE[dow];
  for (const sp of reservable) {
    // 0-2 reservations per reservable space per workday, weighted by DOW
    const expectedBookings = rand() < dayWeight ? (1 + Math.floor(rand() * 2)) : 0;
    for (let i = 0; i < expectedBookings; i++) {
      const startH = 9 + Math.floor(rand() * 7);
      const startTs = new Date(date);
      startTs.setUTCHours(startH, 0, 0, 0);
      const dur = 30 + Math.floor(rand() * 4) * 15;
      const endTs = new Date(startTs.getTime() + dur * 60 * 1000);
      reservations.push({
        sp: sp.id,
        emp: employees[Math.floor(rand() * employees.length)].id,
        start: startTs.toISOString(),
        end: endTs.toISOString(),
        showed: rand() > TYPE_NOSHOW[sp.type]
      });
    }
  }
}

// Emit
const seedDir = path.join(__dirname, '..', 'nextjs-app', 'supabase', 'seed');
fs.mkdirSync(seedDir, { recursive: true });
for (const f of fs.readdirSync(seedDir)) fs.unlinkSync(path.join(seedDir, f));

const header = (title) => [
  `-- =====================================================================`,
  `-- Northshore Mutual workspace analytics — ${title}`,
  `-- Generated: ${new Date().toISOString().split('T')[0]}`,
  `-- =====================================================================`,
  ''
].join('\n');

// 01: reset + reference
{
  const out = [header('01 reference data — RUN FIRST')];
  out.push(`truncate table reservations, occupancy_readings, badge_events, employees, openblue.spaces, teams, openblue.buildings restart identity cascade;`);
  out.push('');
  out.push(`insert into openblue.buildings (building_id, name, address, total_floors, opened_year) values`);
  out.push(BUILDINGS.map(b => `  (${sqlS(b.id)}, ${sqlS(b.name)}, ${sqlS(b.address)}, ${b.floors}, ${b.year})`).join(',\n') + ';');
  out.push('');
  out.push(`insert into teams (team_code, team_name, primary_building, headcount_target) values`);
  out.push(TEAMS.map(t => `  (${sqlS(t.code)}, ${sqlS(t.name)}, ${sqlS(t.bldg)}, ${t.n})`).join(',\n') + ';');
  fs.writeFileSync(path.join(seedDir, '01_reference.sql'), out.join('\n'));
}

// 02: spaces
{
  const out = [header('02 spaces')];
  for (const c of chunk(spaces, 500)) {
    out.push(`insert into openblue.spaces (space_id, building_id, floor, space_type, neighborhood, capacity, status, assigned_team) values`);
    out.push(c.map(s => `  (${sqlS(s.id)}, ${sqlS(s.bldg)}, ${s.floor}, ${sqlS(s.type)}, ${sqlS(s.neighborhood)}, ${s.capacity}, ${sqlS(s.status)}, ${sqlS(s.team)})`).join(',\n') + ';');
    out.push('');
  }
  fs.writeFileSync(path.join(seedDir, '02_spaces.sql'), out.join('\n'));
}

// 03: employees
{
  const out = [header('03 employees')];
  for (const c of chunk(employees, 500)) {
    out.push(`insert into employees (employee_id, team_code, primary_building, work_mode, active, start_date) values`);
    out.push(c.map(e => `  (${sqlS(e.id)}, ${sqlS(e.team)}, ${sqlS(e.bldg)}, ${sqlS(e.work_mode)}, ${sqlB(e.active)}, '2020-01-01')`).join(',\n') + ';');
    out.push('');
  }
  fs.writeFileSync(path.join(seedDir, '03_employees.sql'), out.join('\n'));
}

// 04: badges
{
  const ROWS_PER_FILE = 12000;
  let idx = 0;
  for (let start = 0; start < badges.length; start += ROWS_PER_FILE) {
    idx++;
    const slice = badges.slice(start, start + ROWS_PER_FILE);
    const out = [header(`04 badge events part ${idx}`)];
    for (const c of chunk(slice, 1000)) {
      out.push(`insert into badge_events (employee_id, building_id, event_ts, direction) values`);
      out.push(c.map(b => `  (${sqlS(b.emp)}, ${sqlS(b.bldg)}, ${sqlS(b.ts)}, ${sqlS(b.dir)})`).join(',\n') + ';');
      out.push('');
    }
    fs.writeFileSync(path.join(seedDir, `04_badges_${String(idx).padStart(2, '0')}.sql`), out.join('\n'));
  }
}

// 05: readings
{
  const ROWS_PER_FILE = 15000;
  let idx = 0;
  for (let start = 0; start < readings.length; start += ROWS_PER_FILE) {
    idx++;
    const slice = readings.slice(start, start + ROWS_PER_FILE);
    const out = [header(`05 occupancy readings part ${idx}`)];
    for (const c of chunk(slice, 1000)) {
      out.push(`insert into occupancy_readings (space_id, reading_ts, occupied, source, confidence) values`);
      out.push(c.map(r => `  (${sqlS(r.sp)}, ${sqlS(r.ts)}, ${sqlB(r.occ)}, 'sensor', 0.95)`).join(',\n') + ';');
      out.push('');
    }
    fs.writeFileSync(path.join(seedDir, `05_readings_${String(idx).padStart(2, '0')}.sql`), out.join('\n'));
  }
}

// 06: reservations
{
  const ROWS_PER_FILE = 10000;
  let idx = 0;
  for (let start = 0; start < reservations.length; start += ROWS_PER_FILE) {
    idx++;
    const slice = reservations.slice(start, start + ROWS_PER_FILE);
    const out = [header(`06 reservations part ${idx}`)];
    for (const c of chunk(slice, 1000)) {
      out.push(`insert into reservations (space_id, employee_id, start_ts, end_ts, showed_up, source_system) values`);
      out.push(c.map(r => `  (${sqlS(r.sp)}, ${sqlS(r.emp)}, ${sqlS(r.start)}, ${sqlS(r.end)}, ${sqlB(r.showed)}, 'condeco')`).join(',\n') + ';');
      out.push('');
    }
    fs.writeFileSync(path.join(seedDir, `06_reservations_${String(idx).padStart(2, '0')}.sql`), out.join('\n'));
  }
}

// 07: refresh
{
  const out = [header('07 refresh — RUN LAST')];
  out.push(`refresh materialized view mv_capacity_risk;`);
  out.push(`refresh materialized view mv_team_allocation;`);
  out.push('');
  out.push(`-- Verification queries (run after refresh):`);
  out.push(`-- select building_id, day_of_week, round(peak_utilization::numeric, 3) as peak, risk_level from v_capacity_risk order by building_id, day_of_week;`);
  out.push(`-- select team_name, headcount, assigned_seats, peak_day_attendance, over_under from v_team_allocation order by over_under desc nulls last limit 10;`);
  out.push(`-- select space_type, inventory_count, round(utilization_pct::numeric, 2) as util, verdict from v_space_type_performance order by utilization_pct desc;`);
  fs.writeFileSync(path.join(seedDir, '07_refresh.sql'), out.join('\n'));
}

// Concatenated seed.sql
{
  const allFiles = fs.readdirSync(seedDir).sort();
  const combined = allFiles.map(f => fs.readFileSync(path.join(seedDir, f), 'utf8')).join('\n\n');
  fs.writeFileSync(path.join(__dirname, '..', 'nextjs-app', 'supabase', 'seed.sql'), combined);
}

// Report
const files = fs.readdirSync(seedDir).sort();
console.log(`\nSeed files written to ${seedDir}`);
console.log('---');
let total = 0;
for (const f of files) {
  const sz = fs.statSync(path.join(seedDir, f)).size;
  total += sz;
  console.log(`  ${f.padEnd(28)} ${(sz/1024).toFixed(0).padStart(5)} KB`);
}
console.log('---');
console.log(`Total: ${files.length} files, ${(total/1024/1024).toFixed(1)} MB`);
console.log(`\nData volume:`);
console.log(`  ${BUILDINGS.length} buildings, ${TEAMS.length} teams`);
console.log(`  ${spaces.length} spaces, ${employees.length} employees (${SAMPLE_FACTOR}x sampled)`);
console.log(`  ${badges.length} badge events, ${readings.length} readings, ${reservations.length} reservations`);
