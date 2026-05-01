import { DailyBuildingUtilizationRow, SpaceTypePerformanceRow, TeamAllocationRow } from './supabase';
import { spaceTypeLabel } from './config';

export type CampusDailyPoint = { date: string; pct: number };

// Aggregate per-building daily rows into one campus-wide series.
// Campus utilization for a day = sum(headcount) / sum(reliable_seats).
export function rollUpCampusDaily(rows: DailyBuildingUtilizationRow[]): CampusDailyPoint[] {
  const byDay = new Map<string, { hc: number; seats: number }>();
  for (const r of rows) {
    const key = String(r.day).slice(0, 10);
    const hc = Number(r.headcount) || 0;
    const seats = Number(r.reliable_seats) || 0;
    const cur = byDay.get(key) ?? { hc: 0, seats: 0 };
    cur.hc += hc;
    cur.seats += seats;
    byDay.set(key, cur);
  }
  return Array.from(byDay.entries())
    .filter(([, v]) => v.seats > 0)
    .map(([date, v]) => ({ date, pct: Math.round((v.hc / v.seats) * 100) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function campusStats(daily: CampusDailyPoint[]) {
  const dow = (s: string) => new Date(s).getUTCDay(); // 0=Sun
  const wed = daily.filter((d) => dow(d.date) === 3);
  const monFri = daily.filter((d) => dow(d.date) === 1 || dow(d.date) === 5);
  const peakAvg = wed.length ? Math.round(wed.reduce((a, p) => a + p.pct, 0) / wed.length) : null;
  const offAvg = monFri.length
    ? Math.round(monFri.reduce((a, p) => a + p.pct, 0) / monFri.length)
    : null;
  return { peakAvg, offAvg };
}

export function spaceTypeBarData(rows: SpaceTypePerformanceRow[]) {
  return [...rows]
    .map((r) => ({
      label: spaceTypeLabel(r.space_type),
      pct: Math.round(Number(r.utilization_pct) * 100),
    }))
    .sort((a, b) => b.pct - a.pct);
}

export function topAllocationBarData(rows: TeamAllocationRow[], n = 6) {
  return [...rows]
    .sort((a, b) => Number(b.over_under) - Number(a.over_under))
    .slice(0, n)
    .map((r) => ({
      team: r.team_name,
      assigned: Number(r.assigned_seats) || 0,
      peak: Number(r.peak_day_attendance) || 0,
    }));
}
