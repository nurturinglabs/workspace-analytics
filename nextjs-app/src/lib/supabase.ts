import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key);

const client: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, key!, {
      db: { schema: 'public' },
      auth: { persistSession: false },
    })
  : null;

export const supabase = client;

type FetchResult<T> = { data: T[] | null; error: { message: string } | null };

async function safeFetch<T>(
  label: string,
  run: (c: SupabaseClient) => PromiseLike<FetchResult<T>>
): Promise<T[]> {
  if (!client) return [];
  try {
    const { data, error } = await run(client);
    if (error) {
      console.warn(`[supabase] ${label} failed:`, error.message);
      return [];
    }
    return data ?? [];
  } catch (err) {
    console.warn(`[supabase] ${label} threw:`, err);
    return [];
  }
}

// === Row types matching the SQL views ===

export type CapacityRiskRow = {
  building_id: string;
  day_of_week: string;
  peak_utilization: number | null;
  avg_utilization: number | null;
  risk_level: 'HIGH' | 'MEDIUM' | 'LOW';
  observations: number;
};

export type SeatSupplyRow = {
  building_id: string;
  floor: number;
  space_type: string;
  seats_in_inventory: number;
  reliable_seats: number;
  out_of_service: number;
  in_capital_project: number;
};

export type SpaceTypePerformanceRow = {
  space_type: string;
  inventory_count: number;
  utilization_pct: number;
  no_show_pct: number;
  demand_index: number;
  verdict: 'Under-supplied' | 'Balanced' | 'Over-supplied';
};

export type TeamAllocationRow = {
  team_code: string;
  team_name: string;
  primary_building: string | null;
  headcount: number | null;
  assigned_seats: number;
  peak_day_attendance: number;
  utilization_vs_assigned: number | null;
  over_under: number;
};

export type DailyBuildingUtilizationRow = {
  day: string;
  building_id: string;
  headcount: number;
  reliable_seats: number;
  utilization_pct: number;
};

// === Typed queries against the metric views ===

export async function getCapacityRisk() {
  return safeFetch<CapacityRiskRow>('v_capacity_risk', (c) =>
    c
      .from('v_capacity_risk')
      .select(
        'building_id, day_of_week, peak_utilization, avg_utilization, risk_level, observations'
      )
  );
}

export async function getSeatSupply() {
  return safeFetch<SeatSupplyRow>('v_reliable_seat_supply', (c) =>
    c
      .from('v_reliable_seat_supply')
      .select(
        'building_id, floor, space_type, seats_in_inventory, reliable_seats, out_of_service, in_capital_project'
      )
  );
}

export async function getSpaceTypePerformance() {
  return safeFetch<SpaceTypePerformanceRow>('v_space_type_performance', (c) =>
    c
      .from('v_space_type_performance')
      .select(
        'space_type, inventory_count, utilization_pct, no_show_pct, demand_index, verdict'
      )
      .order('demand_index', { ascending: false })
  );
}

export async function getTeamAllocation() {
  return safeFetch<TeamAllocationRow>('v_team_allocation', (c) =>
    c
      .from('v_team_allocation')
      .select(
        'team_code, team_name, primary_building, headcount, assigned_seats, peak_day_attendance, utilization_vs_assigned, over_under'
      )
      .order('over_under', { ascending: false })
  );
}

export async function getDailyCampusUtilization() {
  const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
  return safeFetch<DailyBuildingUtilizationRow>('v_daily_building_utilization', (c) =>
    c
      .from('v_daily_building_utilization')
      .select('day, building_id, headcount, reliable_seats, utilization_pct')
      .gte('day', cutoff)
      .order('day', { ascending: true })
  );
}

// === Source readiness — static, framework-level metadata ===
export const sourceReadiness = [
  {
    source: 'OpenBlue',
    purpose: 'Authoritative space inventory, types, seat assignments',
    coverage: 0.98,
    refresh_cadence: 'Real-time',
    integrity_score: 0.92,
    api_available: true,
    gaps:
      'Neighborhood metadata inconsistent across legacy floors. Seat type taxonomy needs standardization.',
    decisions_supported: ['Space allocation', 'Capacity planning', 'Space type mix'],
    status: 'READY' as const,
  },
  {
    source: 'Occupancy sensors',
    purpose: 'Actual presence at seat / room level',
    coverage: 0.71,
    refresh_cadence: '5-minute intervals',
    integrity_score: 0.78,
    api_available: true,
    gaps:
      'Coverage gaps on legacy floors (retrofit pending). Calibration drift in 4% of meeting rooms.',
    decisions_supported: ['Real utilization', 'Peak demand', 'Space type performance'],
    status: 'PARTIAL' as const,
  },
  {
    source: 'Badge / presence data',
    purpose: 'Building & floor entry, headcount by day',
    coverage: 1.0,
    refresh_cadence: 'Real-time',
    integrity_score: 0.95,
    api_available: true,
    gaps: 'Tailgating not detected — overstates unique attendance ~3-5%.',
    decisions_supported: [
      'Hybrid attendance patterns',
      'Building-level demand',
      'DOW trends',
    ],
    status: 'READY' as const,
  },
  {
    source: 'Workforce / HR roster',
    purpose: 'Headcount, team, manager, work mode',
    coverage: 1.0,
    refresh_cadence: 'Daily',
    integrity_score: 0.88,
    api_available: true,
    gaps: 'Work-mode field self-reported and stale for ~12% of population.',
    decisions_supported: ['Demand forecasting', 'Team allocation', 'Work mode policy'],
    status: 'READY' as const,
  },
  {
    source: 'Reservation system (Condeco)',
    purpose: 'Booked rooms, desks, parking',
    coverage: 0.85,
    refresh_cadence: 'Real-time',
    integrity_score: 0.62,
    api_available: true,
    gaps:
      'High no-show rate inflates booked-vs-used gap. Inconsistent team adoption.',
    decisions_supported: ['Booking patterns', 'No-show analysis'],
    status: 'PARTIAL' as const,
  },
  {
    source: 'Wi-Fi association',
    purpose: 'Device-level presence, dwell time',
    coverage: 0.95,
    refresh_cadence: 'Real-time',
    integrity_score: 0.55,
    api_available: false,
    gaps: 'Privacy review pending. Multi-device users distort headcount.',
    decisions_supported: ['Future: dwell time analysis'],
    status: 'NOT_READY' as const,
  },
];

export type SourceReadinessRow = (typeof sourceReadiness)[number];
