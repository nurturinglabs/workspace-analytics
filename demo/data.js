// Synthetic data for Northshore Mutual workspace analytics demo
// Mimics shape of OpenBlue (spaces) + occupancy sensors + badge events + HR roster

const COMPANY = {
  name: "Northshore Mutual",
  hq: "Milwaukee, WI",
  totalEmployees: 6840,
  reportingPeriod: "Q1 2026 — 90 day window"
};

// Buildings & floors — modeled after a downtown Milwaukee insurance HQ campus
const BUILDINGS = [
  { id: "B1", name: "Tower One", address: "720 E Wisconsin Ave", floors: 14, opened: 1990 },
  { id: "B2", name: "Tower Two", address: "818 E Mason St", floors: 12, opened: 2002 },
  { id: "B3", name: "Commons", address: "611 E Wisconsin Ave", floors: 4, opened: 2018 },
  { id: "B4", name: "Franklin Annex", address: "Franklin, WI", floors: 3, opened: 2014 }
];

// Space types — vocabulary OpenBlue uses
const SPACE_TYPES = [
  { code: "OPEN_DESK", label: "Open desk", category: "individual" },
  { code: "FOCUS_ROOM", label: "Focus room", category: "individual" },
  { code: "PHONE_BOOTH", label: "Phone booth", category: "individual" },
  { code: "TEAM_NHD", label: "Team neighborhood", category: "collaborative" },
  { code: "MEETING_SM", label: "Small meeting room (2-4)", category: "collaborative" },
  { code: "MEETING_MD", label: "Medium meeting room (6-8)", category: "collaborative" },
  { code: "MEETING_LG", label: "Large meeting room (10+)", category: "collaborative" },
  { code: "LOUNGE", label: "Lounge / informal", category: "amenity" },
  { code: "CAFE", label: "Cafe seating", category: "amenity" }
];

// Generate spaces (seats) — ~4200 across the campus
function generateSpaces() {
  const spaces = [];
  let sid = 1;
  BUILDINGS.forEach(b => {
    for (let f = 1; f <= b.floors; f++) {
      // each floor: mix of space types
      const floorPlan = b.id === "B3" ? "modern" : (b.id === "B4" ? "satellite" : "legacy");
      const counts = floorPlan === "modern"
        ? { OPEN_DESK: 60, FOCUS_ROOM: 8, PHONE_BOOTH: 12, TEAM_NHD: 4, MEETING_SM: 6, MEETING_MD: 3, MEETING_LG: 1, LOUNGE: 8, CAFE: 0 }
        : floorPlan === "satellite"
        ? { OPEN_DESK: 40, FOCUS_ROOM: 4, PHONE_BOOTH: 6, TEAM_NHD: 2, MEETING_SM: 3, MEETING_MD: 2, MEETING_LG: 0, LOUNGE: 4, CAFE: 0 }
        : { OPEN_DESK: 80, FOCUS_ROOM: 4, PHONE_BOOTH: 4, TEAM_NHD: 2, MEETING_SM: 4, MEETING_MD: 2, MEETING_LG: 1, LOUNGE: 2, CAFE: 0 };
      Object.entries(counts).forEach(([type, n]) => {
        for (let i = 0; i < n; i++) {
          spaces.push({
            id: `S${sid++}`,
            building_id: b.id,
            floor: f,
            space_type: type,
            neighborhood: `${b.id}-F${f}-N${Math.ceil((i+1)/15)}`,
            assigned_team: null,
            capacity: type === "MEETING_LG" ? 12 : type === "MEETING_MD" ? 8 : type === "MEETING_SM" ? 4 : type === "TEAM_NHD" ? 8 : 1,
            source_system: "OpenBlue",
            last_updated: "2026-04-15"
          });
        }
      });
    }
  });
  return spaces;
}

// Departments / teams
const TEAMS = [
  { code: "ACT", name: "Actuarial", headcount: 480, primary_building: "B1" },
  { code: "CLA", name: "Claims", headcount: 920, primary_building: "B1" },
  { code: "UND", name: "Underwriting", headcount: 760, primary_building: "B2" },
  { code: "INV", name: "Investments", headcount: 340, primary_building: "B2" },
  { code: "TEC", name: "Technology", headcount: 1180, primary_building: "B2" },
  { code: "DAT", name: "Data & Analytics", headcount: 290, primary_building: "B3" },
  { code: "HR",  name: "People & Culture", headcount: 220, primary_building: "B3" },
  { code: "FIN", name: "Finance", headcount: 410, primary_building: "B1" },
  { code: "LEG", name: "Legal & Compliance", headcount: 180, primary_building: "B1" },
  { code: "MKT", name: "Marketing", headcount: 240, primary_building: "B3" },
  { code: "OPS", name: "Operations", headcount: 1090, primary_building: "B4" },
  { code: "EXE", name: "Executive", headcount: 60,  primary_building: "B1" }
];

// Day-level utilization profile (90 days)
// Hybrid Tue/Wed/Thu peaks, Mon/Fri lighter, weekends ~5%
function generateDailyUtilization() {
  const days = [];
  const start = new Date("2026-02-01");
  for (let d = 0; d < 89; d++) {
    const date = new Date(start);
    date.setDate(date.getDate() + d);
    const dow = date.getDay(); // 0=Sun
    const dayProfile = [0.04, 0.42, 0.71, 0.78, 0.74, 0.38, 0.06][dow];
    const noise = (Math.random() - 0.5) * 0.06;
    BUILDINGS.forEach(b => {
      const buildingFactor = b.id === "B3" ? 1.05 : b.id === "B4" ? 0.78 : 1.0;
      const utilization = Math.max(0.02, Math.min(0.95, dayProfile * buildingFactor + noise));
      days.push({
        date: date.toISOString().split('T')[0],
        building_id: b.id,
        day_of_week: ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][dow],
        seats_total: SPACES_BY_BUILDING[b.id],
        seats_occupied: Math.round(SPACES_BY_BUILDING[b.id] * utilization),
        utilization_pct: utilization,
        peak_hour: dow === 0 || dow === 6 ? null : (10 + Math.floor(Math.random() * 3))
      });
    });
  }
  return days;
}

const SPACES = generateSpaces();
const SPACES_BY_BUILDING = SPACES.reduce((acc, s) => {
  if (s.space_type === "OPEN_DESK") acc[s.building_id] = (acc[s.building_id] || 0) + 1;
  return acc;
}, {});
const DAILY_UTIL = generateDailyUtilization();

// Aggregate views (the "v_*" in the architecture diagram)
const v_seat_supply = TEAMS.map(t => {
  const assignedSeats = Math.round(t.headcount * (0.95 + Math.random() * 0.15));
  const peakAttendance = Math.round(t.headcount * (0.55 + Math.random() * 0.18));
  return {
    team_code: t.code,
    team_name: t.name,
    primary_building: t.primary_building,
    headcount: t.headcount,
    assigned_seats: assignedSeats,
    peak_day_attendance: peakAttendance,
    utilization_vs_assigned: peakAttendance / assignedSeats,
    over_under: assignedSeats - peakAttendance
  };
});

const v_capacity_risk = [];
BUILDINGS.forEach(b => {
  ["Mon","Tue","Wed","Thu","Fri"].forEach(dow => {
    const days = DAILY_UTIL.filter(d => d.building_id === b.id && d.day_of_week === dow);
    const avgUtil = days.reduce((a,d) => a + d.utilization_pct, 0) / days.length;
    const peakUtil = Math.max(...days.map(d => d.utilization_pct));
    v_capacity_risk.push({
      building_id: b.id,
      building_name: b.name,
      day_of_week: dow,
      avg_utilization: avgUtil,
      peak_utilization: peakUtil,
      risk_level: peakUtil > 0.85 ? "HIGH" : peakUtil > 0.70 ? "MEDIUM" : "LOW",
      observations: days.length
    });
  });
});

const v_space_type_perf = SPACE_TYPES.map(st => {
  const total = SPACES.filter(s => s.space_type === st.code).length;
  // simulate utilization rates by type
  const utilByType = {
    OPEN_DESK: 0.62, FOCUS_ROOM: 0.81, PHONE_BOOTH: 0.74,
    TEAM_NHD: 0.58, MEETING_SM: 0.52, MEETING_MD: 0.44, MEETING_LG: 0.31,
    LOUNGE: 0.39, CAFE: 0.66
  };
  const noShowByType = {
    OPEN_DESK: 0.0, FOCUS_ROOM: 0.08, PHONE_BOOTH: 0.04,
    TEAM_NHD: 0.0, MEETING_SM: 0.18, MEETING_MD: 0.24, MEETING_LG: 0.31,
    LOUNGE: 0.0, CAFE: 0.0
  };
  return {
    space_type: st.code,
    label: st.label,
    category: st.category,
    inventory_count: total,
    utilization_pct: utilByType[st.code],
    no_show_pct: noShowByType[st.code],
    demand_index: utilByType[st.code] * (1 - noShowByType[st.code]) * 100,
    verdict: utilByType[st.code] > 0.75 ? "Under-supplied" : utilByType[st.code] < 0.40 ? "Over-supplied" : "Balanced"
  };
});

// Daily series for the trend chart (campus-wide utilization)
const daily_campus = (() => {
  const byDate = {};
  DAILY_UTIL.forEach(d => {
    if (!byDate[d.date]) byDate[d.date] = { date: d.date, day_of_week: d.day_of_week, total_seats: 0, occupied: 0 };
    byDate[d.date].total_seats += d.seats_total;
    byDate[d.date].occupied += d.seats_occupied;
  });
  return Object.values(byDate).map(d => ({
    ...d,
    utilization_pct: d.occupied / d.total_seats
  })).sort((a,b) => a.date.localeCompare(b.date));
})();

// Data source readiness scorecard — the heart of the "evaluate current data" deliverable
const v_source_readiness = [
  {
    source: "OpenBlue",
    purpose: "Authoritative space inventory, types, seat assignments",
    coverage: 0.98,
    refresh_cadence: "Real-time",
    integrity_score: 0.92,
    api_available: true,
    gaps: "Neighborhood metadata inconsistent across legacy floors (B1, B2). Seat type taxonomy needs standardization on 14 floors.",
    decisions_supported: ["Space allocation", "Capacity planning", "Space type mix"],
    status: "READY"
  },
  {
    source: "Occupancy sensors",
    purpose: "Actual presence at seat / room level",
    coverage: 0.71,
    refresh_cadence: "5-minute intervals",
    integrity_score: 0.78,
    api_available: true,
    gaps: "Sensor coverage gaps on B1 floors 9-14 (legacy retrofit pending). Calibration drift observed in 4% of meeting rooms.",
    decisions_supported: ["Real utilization", "Peak demand", "Space type performance"],
    status: "PARTIAL"
  },
  {
    source: "Badge / presence data",
    purpose: "Building & floor entry, headcount by day",
    coverage: 1.00,
    refresh_cadence: "Real-time",
    integrity_score: 0.95,
    api_available: true,
    gaps: "Tailgating not detected — overstates unique attendance ~3-5%. No floor-level granularity in B4.",
    decisions_supported: ["Hybrid attendance patterns", "Building-level demand", "Day-of-week trends"],
    status: "READY"
  },
  {
    source: "Workforce / HR roster",
    purpose: "Headcount, team, manager, work mode designation",
    coverage: 1.00,
    refresh_cadence: "Daily",
    integrity_score: 0.88,
    api_available: true,
    gaps: "Work-mode field (in-office / hybrid / remote) self-reported and stale for ~12% of population. Contractor records incomplete.",
    decisions_supported: ["Demand forecasting", "Team allocation", "Work mode policy modeling"],
    status: "READY"
  },
  {
    source: "Reservation system (Condeco)",
    purpose: "Booked rooms, desks, parking",
    coverage: 0.85,
    refresh_cadence: "Real-time",
    integrity_score: 0.62,
    api_available: true,
    gaps: "High no-show rate inflates booked-vs-used gap. Not all teams use system consistently — coverage skewed.",
    decisions_supported: ["Booking patterns", "No-show analysis"],
    status: "PARTIAL"
  },
  {
    source: "Wi-Fi association data",
    purpose: "Device-level presence, dwell time",
    coverage: 0.95,
    refresh_cadence: "Real-time",
    integrity_score: 0.55,
    api_available: false,
    gaps: "Privacy review pending. One device != one person. Roaming / multi-device users distort headcount.",
    decisions_supported: ["Future: dwell time analysis"],
    status: "NOT_READY"
  }
];

// Roadmap — phased
const v_roadmap = [
  {
    phase: 1,
    title: "Data integrity & baseline visibility",
    timeframe: "Months 0-3",
    objectives: [
      "Establish OpenBlue as single source of truth for space inventory",
      "Standardize space type taxonomy across all 33 floors",
      "Resolve sensor coverage gaps on B1 floors 9-14",
      "Document calculation logic for seat supply, utilization, capacity risk"
    ],
    deliverables: ["Metrics framework v1", "Source readiness scorecard", "Baseline dashboard set (4 views)"],
    good_looks_like: "Leaders agree on how a metric is calculated. Same number appears the same way in every report."
  },
  {
    phase: 2,
    title: "Decision-ready insights",
    timeframe: "Months 4-9",
    objectives: [
      "Layer badge presence onto OpenBlue for true headcount-vs-supply views",
      "Enable team-level allocation reconciliation",
      "Surface space type performance — under/over-supplied",
      "Pilot weekly insight digest for Campus Strategy"
    ],
    deliverables: ["Team allocation view", "Space type performance report", "Weekly leadership digest"],
    good_looks_like: "Campus planning conversations cite the dashboard, not anecdotes. Re-stack decisions backed by evidence."
  },
  {
    phase: 3,
    title: "Forward-looking & design feedback",
    timeframe: "Months 10-18",
    objectives: [
      "Build demand forecasting model (work mode + headcount + seasonality)",
      "Connect post-occupancy data back to design decisions",
      "Establish governance for metric changes",
      "Transition ownership to permanent FM analytics team"
    ],
    deliverables: ["Forecast model", "Design feedback loop spec", "Governance & sustainment doc"],
    good_looks_like: "Future workspace investments tested against the model before commitment. Capability sustained without contractor."
  }
];

// Export for browser
window.NSM_DATA = {
  COMPANY, BUILDINGS, SPACE_TYPES, TEAMS,
  SPACES, DAILY_UTIL,
  v_seat_supply, v_capacity_risk, v_space_type_perf, v_source_readiness, v_roadmap,
  daily_campus
};
