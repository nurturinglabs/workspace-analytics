'use client';

import { SpaceTypePerformanceRow } from '@/lib/supabase';
import { spaceTypeLabel, spaceTypeCategory } from '@/lib/config';
import SortableTable, { Column } from './SortableTable';

const COLUMNS: Column<SpaceTypePerformanceRow>[] = [
  {
    key: 'space_type',
    label: 'Space type',
    sortable: true,
    accessor: (r) => spaceTypeLabel(r.space_type),
    render: (r) => <strong style={{ color: 'var(--ink)' }}>{spaceTypeLabel(r.space_type)}</strong>,
  },
  {
    key: 'category',
    label: 'Category',
    sortable: true,
    accessor: (r) => spaceTypeCategory(r.space_type),
    render: (r) => (
      <span style={{ color: 'var(--ink-mute)', fontSize: 12, textTransform: 'capitalize' }}>
        {spaceTypeCategory(r.space_type)}
      </span>
    ),
  },
  {
    key: 'inventory_count',
    label: 'Inventory',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.inventory_count) || 0,
    render: (r) => Number(r.inventory_count).toLocaleString(),
  },
  {
    key: 'utilization_pct',
    label: 'Utilization',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.utilization_pct) || 0,
    render: (r) => `${Math.round(Number(r.utilization_pct) * 100)}%`,
  },
  {
    key: 'no_show_pct',
    label: 'No-show',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.no_show_pct) || 0,
    render: (r) => `${Math.round(Number(r.no_show_pct) * 100)}%`,
  },
  {
    key: 'demand_index',
    label: 'Demand index',
    sortable: true,
    numeric: true,
    accessor: (r) => Number(r.demand_index) || 0,
    render: (r) => <strong>{(Number(r.demand_index) * 100).toFixed(1)}</strong>,
  },
  {
    key: 'verdict',
    label: 'Verdict',
    sortable: true,
    accessor: (r) => r.verdict,
    render: (r) => {
      const cls = r.verdict.toLowerCase().replace('-', '');
      return <span className={`badge ${cls}`}>{r.verdict}</span>;
    },
  },
];

export default function SpacePerfTable({ rows }: { rows: SpaceTypePerformanceRow[] }) {
  return (
    <SortableTable
      columns={COLUMNS}
      rows={rows}
      initialSort="demand_index"
      initialDir="desc"
      rowKey={(r) => r.space_type}
    />
  );
}
