-- ============================================================
-- Northshore Mutual · Workspace Analytics · Schema
-- ============================================================
-- Authoritative source for space inventory: openblue.spaces
-- Layer onto this: occupancy_readings, badge_events, employees
-- Every metric in the framework is implemented as a view below.
-- ============================================================

-- ---- BASE TABLES ----

create schema if not exists openblue;

create table if not exists openblue.spaces (
  space_id        text primary key,
  building_id     text not null,
  floor           int  not null,
  space_type      text not null,   -- OPEN_DESK | FOCUS_ROOM | PHONE_BOOTH | TEAM_NHD | MEETING_SM | MEETING_MD | MEETING_LG | LOUNGE | CAFE
  neighborhood    text,
  capacity        int  not null default 1,
  status          text not null default 'IN_SERVICE',  -- IN_SERVICE | OUT_OF_SERVICE | CAPITAL_PROJECT | EXEC_RESERVED
  assigned_team   text,            -- nullable; assignment is optional
  last_updated    timestamptz default now()
);

create index if not exists ix_spaces_bldg_floor on openblue.spaces(building_id, floor);
create index if not exists ix_spaces_type on openblue.spaces(space_type);

create table if not exists openblue.buildings (
  building_id text primary key,
  name        text not null,
  address     text,
  total_floors int,
  opened_year int
);

create table if not exists occupancy_readings (
  reading_id   bigserial primary key,
  space_id     text not null references openblue.spaces(space_id),
  reading_ts   timestamptz not null,
  occupied     boolean not null,
  source       text not null default 'sensor',  -- sensor | inferred
  confidence   numeric(3,2)
);

create index if not exists ix_occupancy_space_ts on occupancy_readings(space_id, reading_ts desc);

create table if not exists badge_events (
  event_id     bigserial primary key,
  employee_id  text not null,
  building_id  text not null,
  event_ts     timestamptz not null,
  direction    text not null   -- IN | OUT
);

create index if not exists ix_badge_emp_ts on badge_events(employee_id, event_ts);
create index if not exists ix_badge_bldg_ts on badge_events(building_id, event_ts);

create table if not exists employees (
  employee_id  text primary key,
  team_code    text not null,
  primary_building text,
  work_mode    text default 'HYBRID',  -- IN_OFFICE | HYBRID | REMOTE
  active       boolean default true,
  start_date   date
);

create table if not exists teams (
  team_code        text primary key,
  team_name        text not null,
  primary_building text,
  headcount_target int
);

create table if not exists reservations (
  reservation_id   bigserial primary key,
  space_id         text references openblue.spaces(space_id),
  employee_id      text,
  start_ts         timestamptz not null,
  end_ts           timestamptz not null,
  showed_up        boolean,
  source_system    text default 'condeco'
);

-- ============================================================
-- METRIC VIEWS — these are the framework, executable
-- ============================================================

-- ---- METRIC 1: Reliable seat supply ----
-- Definition: count of seats available for assignment, by building × floor × space type.
-- Excludes out-of-service and capital project inventory.
create or replace view v_reliable_seat_supply as
select
  s.building_id,
  s.floor,
  s.space_type,
  count(*)                                              as seats_in_inventory,
  count(*) filter (where s.status = 'IN_SERVICE')       as reliable_seats,
  count(*) filter (where s.status = 'OUT_OF_SERVICE')   as out_of_service,
  count(*) filter (where s.status = 'CAPITAL_PROJECT')  as in_capital_project
from openblue.spaces s
group by s.building_id, s.floor, s.space_type;

comment on view v_reliable_seat_supply is
  'Metric 1: Reliable seat supply. Source of truth: OpenBlue. Refresh: weekly.';


-- ---- METRIC 2: Daily building utilization ----
-- Definition: distinct employees badged into a building on a day ÷ reliable seats in that building.
create or replace view v_daily_building_utilization as
with daily_headcount as (
  select
    building_id,
    date(event_ts)                              as day,
    extract(dow from event_ts)::int             as dow,
    count(distinct employee_id)                 as headcount
  from badge_events
  where direction = 'IN'
  group by building_id, date(event_ts), extract(dow from event_ts)
),
seat_supply_by_building as (
  select building_id, sum(reliable_seats) as reliable_seats
  from v_reliable_seat_supply
  where space_type in ('OPEN_DESK', 'TEAM_NHD')   -- denominator excludes meeting/amenity
  group by building_id
)
select
  d.building_id,
  d.day,
  case d.dow
    when 0 then 'Sun' when 1 then 'Mon' when 2 then 'Tue' when 3 then 'Wed'
    when 4 then 'Thu' when 5 then 'Fri' when 6 then 'Sat'
  end                                             as day_of_week,
  d.headcount,
  s.reliable_seats,
  d.headcount::numeric / nullif(s.reliable_seats, 0) as utilization_pct
from daily_headcount d
join seat_supply_by_building s using (building_id);

comment on view v_daily_building_utilization is
  'Metric 2 input: daily building utilization by day-of-week.';


-- ---- METRIC 3: Capacity risk by building × day-of-week ----
-- Definition: peak utilization by DOW over rolling 8-week window, classified into risk bands.
create or replace view v_capacity_risk as
with windowed as (
  select *
  from v_daily_building_utilization
  where day >= current_date - interval '8 weeks'
)
select
  building_id,
  day_of_week,
  avg(utilization_pct)   as avg_utilization,
  max(utilization_pct)   as peak_utilization,
  case
    when max(utilization_pct) > 0.85 then 'HIGH'
    when max(utilization_pct) > 0.70 then 'MEDIUM'
    else                                  'LOW'
  end                    as risk_level,
  count(*)               as observations
from windowed
group by building_id, day_of_week;

comment on view v_capacity_risk is
  'Metric 3: Capacity risk index. Thresholds: HIGH > 85% | MEDIUM 70-85% | LOW < 70%.';


-- ---- METRIC 4: Space type performance ----
-- Definition: demand-adjusted utilization by space type.
-- Adjustment: for reservable types, multiply utilization by (1 - no_show_rate).
create or replace view v_space_type_performance as
with sensor_util as (
  select
    s.space_type,
    avg(case when o.occupied then 1.0 else 0.0 end) as utilization_pct
  from openblue.spaces s
  join occupancy_readings o using (space_id)
  where o.reading_ts >= current_date - interval '8 weeks'
    and extract(dow from o.reading_ts) between 1 and 5
    and extract(hour from o.reading_ts) between 9 and 17
  group by s.space_type
),
no_shows as (
  select
    s.space_type,
    1 - (count(*) filter (where r.showed_up) :: numeric / nullif(count(*), 0)) as no_show_pct
  from openblue.spaces s
  join reservations r using (space_id)
  where r.start_ts >= current_date - interval '8 weeks'
  group by s.space_type
)
select
  s.space_type,
  count(*) as inventory_count,
  coalesce(u.utilization_pct, 0)                                      as utilization_pct,
  coalesce(n.no_show_pct, 0)                                          as no_show_pct,
  coalesce(u.utilization_pct, 0) * (1 - coalesce(n.no_show_pct, 0))   as demand_index,
  case
    when u.utilization_pct > 0.75 then 'Under-supplied'
    when u.utilization_pct < 0.40 then 'Over-supplied'
    else                              'Balanced'
  end as verdict
from openblue.spaces s
left join sensor_util u using (space_type)
left join no_shows    n using (space_type)
group by s.space_type, u.utilization_pct, n.no_show_pct;

comment on view v_space_type_performance is
  'Metric 4: Space type performance. Demand-adjusted for booking no-shows.';


-- ---- METRIC 5: Allocation reconciliation ----
-- Definition: assigned seats vs. peak observed attendance, by team.
create or replace view v_team_allocation as
with assigned as (
  select assigned_team as team_code, count(*) as assigned_seats
  from openblue.spaces
  where assigned_team is not null and status = 'IN_SERVICE'
  group by assigned_team
),
peak_attendance as (
  select
    daily.team_code,
    max(daily.headcount) as peak_day_attendance
  from (
    select
      em.team_code,
      date(b.event_ts) as day,
      count(distinct b.employee_id) as headcount
    from badge_events b
    join employees em using (employee_id)
    where b.direction = 'IN'
      and b.event_ts >= current_date - interval '8 weeks'
    group by em.team_code, date(b.event_ts)
  ) daily
  group by daily.team_code
)
select
  t.team_code,
  t.team_name,
  t.primary_building,
  t.headcount_target                              as headcount,
  coalesce(a.assigned_seats, 0)                   as assigned_seats,
  coalesce(p.peak_day_attendance, 0)              as peak_day_attendance,
  coalesce(p.peak_day_attendance, 0) :: numeric
    / nullif(a.assigned_seats, 0)                 as utilization_vs_assigned,
  coalesce(a.assigned_seats, 0)
    - coalesce(p.peak_day_attendance, 0)          as over_under
from teams t
left join assigned        a on a.team_code = t.team_code
left join peak_attendance p on p.team_code = t.team_code
order by over_under desc nulls last;

comment on view v_team_allocation is
  'Metric 5: Allocation reconciliation. Surfaces over-allocation reclaimable without footprint reduction.';


-- ---- MATERIALIZED VIEWS for dashboard speed ----
create materialized view if not exists mv_capacity_risk as
  select * from v_capacity_risk;

create materialized view if not exists mv_team_allocation as
  select * from v_team_allocation;

-- Refresh hooks (called by a scheduled job, daily)
-- refresh materialized view concurrently mv_capacity_risk;
-- refresh materialized view concurrently mv_team_allocation;
