'use client';

import { TeamAllocationRow } from '@/lib/supabase';
import SortableTable, { Column } from './SortableTable';

const COLUMNS: Column<TeamAllocationRow>[] = [
  {
    key: 'team_name',
    label: 'Team',
    sortable: true,
    accessor: (r) => r.team_name,
    render: (r) => <strong style={{ color: 'var(--ink)' }}>{r.team_name}</strong>,
  },
  {
    key: 'primary_building',
    label: 'Primary building',
    sortable: true,
    accessor: (r) => r.primary_building ?? '',
    render: (r) => <span className="mono">{r.primary_building ?? '—'}</span>,
  },
  {
    key: 'headcount',
    label: 'Headcount',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.headcount ?? 0),
    render: (r) => (r.headcount != null ? Number(r.headcount).toLocaleString() : '—'),
  },
  {
    key: 'assigned_seats',
    label: 'Assigned seats',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.assigned_seats) || 0,
    render: (r) => Number(r.assigned_seats).toLocaleString(),
  },
  {
    key: 'peak_day_attendance',
    label: 'Peak attendance',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.peak_day_attendance) || 0,
    render: (r) => Number(r.peak_day_attendance).toLocaleString(),
  },
  {
    key: 'utilization_vs_assigned',
    label: 'Util / assigned',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.utilization_vs_assigned ?? 0),
    render: (r) => {
      const u = Number(r.utilization_vs_assigned ?? 0);
      const color = u < 0.6 ? 'var(--terra)' : u > 0.85 ? 'var(--ochre)' : 'var(--moss)';
      return <span style={{ color, fontWeight: 500 }}>{Math.round(u * 100)}%</span>;
    },
  },
  {
    key: 'reclaimable',
    label: 'Reclaimable',
    sortable: true,
    numeric: true,
    accessor: (r) => Math.max(0, Number(r.over_under) || 0),
    render: (r) => {
      const recl = Math.max(0, Number(r.over_under) || 0);
      const color = recl > 50 ? 'var(--terra)' : 'var(--ink)';
      return <strong style={{ color }}>{recl > 0 ? recl.toLocaleString() : '—'}</strong>;
    },
  },
];

export default function AllocationTable({ rows }: { rows: TeamAllocationRow[] }) {
  return (
    <SortableTable
      columns={COLUMNS}
      rows={rows}
      initialSort="reclaimable"
      initialDir="desc"
      rowKey={(r) => r.team_code}
    />
  );
}
