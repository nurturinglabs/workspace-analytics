// Display metadata for IDs that come back from the SQL views.
// Keeps SQL outputs unmolested while letting the UI show human labels.

export const BUILDINGS = [
  { id: 'B1', name: 'Tower One',     address: '720 E Wisconsin Ave', floors: 14, opened: 1990 },
  { id: 'B2', name: 'Tower Two',     address: '818 E Mason St',      floors: 12, opened: 2002 },
  { id: 'B3', name: 'Commons',       address: '611 E Wisconsin Ave', floors: 4,  opened: 2018 },
  { id: 'B4', name: 'Franklin Annex',address: 'Franklin, WI',        floors: 3,  opened: 2014 },
] as const;

export const BUILDING_BY_ID: Record<string, (typeof BUILDINGS)[number]> = Object.fromEntries(
  BUILDINGS.map((b) => [b.id, b])
);

export const SPACE_TYPES = [
  { code: 'OPEN_DESK',   label: 'Open desk',                category: 'individual' },
  { code: 'FOCUS_ROOM',  label: 'Focus room',               category: 'individual' },
  { code: 'PHONE_BOOTH', label: 'Phone booth',              category: 'individual' },
  { code: 'TEAM_NHD',    label: 'Team neighborhood',        category: 'collaborative' },
  { code: 'MEETING_SM',  label: 'Small meeting room (2-4)', category: 'collaborative' },
  { code: 'MEETING_MD',  label: 'Medium meeting room (6-8)',category: 'collaborative' },
  { code: 'MEETING_LG',  label: 'Large meeting room (10+)', category: 'collaborative' },
  { code: 'LOUNGE',      label: 'Lounge / informal',        category: 'amenity' },
  { code: 'CAFE',        label: 'Cafe seating',             category: 'amenity' },
] as const;

export const SPACE_TYPE_BY_CODE: Record<string, (typeof SPACE_TYPES)[number]> = Object.fromEntries(
  SPACE_TYPES.map((s) => [s.code, s])
);

export const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

// Roadmap is candidate-authored, not DB-derived.
export const ROADMAP = [
  {
    phase: 1,
    title: 'Data integrity & baseline visibility',
    timeframe: 'Months 0-3',
    objectives: [
      'Establish OpenBlue as single source of truth for space inventory',
      'Standardize space type taxonomy across all 33 floors',
      'Resolve sensor coverage gaps on B1 floors 9-14',
      'Document calculation logic for seat supply, utilization, capacity risk',
    ],
    deliverables: [
      'Metrics framework v1',
      'Source readiness scorecard',
      'Baseline dashboard set (4 views)',
    ],
    good_looks_like:
      'Leaders agree on how a metric is calculated. Same number appears the same way in every report.',
  },
  {
    phase: 2,
    title: 'Decision-ready insights',
    timeframe: 'Months 4-9',
    objectives: [
      'Layer badge presence onto OpenBlue for true headcount-vs-supply views',
      'Enable team-level allocation reconciliation',
      'Surface space type performance — under/over-supplied',
      'Pilot weekly insight digest for Campus Strategy',
    ],
    deliverables: [
      'Team allocation view',
      'Space type performance report',
      'Weekly leadership digest',
    ],
    good_looks_like:
      'Campus planning conversations cite the dashboard, not anecdotes. Re-stack decisions backed by evidence.',
  },
  {
    phase: 3,
    title: 'Forward-looking & design feedback',
    timeframe: 'Months 10-18',
    objectives: [
      'Build demand forecasting model (work mode + headcount + seasonality)',
      'Connect post-occupancy data back to design decisions',
      'Establish governance for metric changes',
      'Transition ownership to permanent FM analytics team',
    ],
    deliverables: [
      'Forecast model',
      'Design feedback loop spec',
      'Governance & sustainment doc',
    ],
    good_looks_like:
      'Future workspace investments tested against the model before commitment. Capability sustained without contractor.',
  },
] as const;

export function buildingName(id: string): string {
  return BUILDING_BY_ID[id]?.name ?? id;
}

export function spaceTypeLabel(code: string): string {
  return SPACE_TYPE_BY_CODE[code]?.label ?? code;
}

export function spaceTypeCategory(code: string): string {
  return SPACE_TYPE_BY_CODE[code]?.category ?? '';
}
