'use client';

import { useMemo, useState, ReactNode } from 'react';

export type Column<T> = {
  key: string;
  label: string;
  sortable?: boolean;
  numeric?: boolean;
  className?: string;
  accessor?: (row: T) => number | string | null | undefined;
  render?: (row: T) => ReactNode;
};

export default function SortableTable<T>({
  columns,
  rows,
  initialSort,
  initialDir = 'desc',
  emptyText = 'No data — load Supabase seed to populate.',
  rowKey,
}: {
  columns: Column<T>[];
  rows: T[];
  initialSort?: string;
  initialDir?: 'asc' | 'desc';
  emptyText?: string;
  rowKey: (row: T, i: number) => string;
}) {
  const [sortKey, setSortKey] = useState<string | undefined>(initialSort);
  const [dir, setDir] = useState<'asc' | 'desc'>(initialDir);

  const sorted = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortable) return rows;
    const accessor = col.accessor ?? ((r: T) => (r as Record<string, unknown>)[sortKey] as number | string | null | undefined);
    const out = [...rows].sort((a, b) => {
      const av = accessor(a);
      const bv = accessor(b);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return av - bv;
      return String(av).localeCompare(String(bv));
    });
    return dir === 'desc' ? out.reverse() : out;
  }, [rows, sortKey, dir, columns]);

  function onHeaderClick(c: Column<T>) {
    if (!c.sortable) return;
    if (sortKey === c.key) {
      setDir(dir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(c.key);
      setDir(c.numeric ? 'desc' : 'asc');
    }
  }

  if (rows.length === 0) {
    return <div className="empty-note">{emptyText}</div>;
  }

  return (
    <table>
      <thead>
        <tr>
          {columns.map((c) => {
            const active = sortKey === c.key;
            const cls = [
              c.numeric ? 'num' : '',
              c.sortable ? 'sortable' : '',
              active ? 'active' : '',
            ]
              .filter(Boolean)
              .join(' ');
            return (
              <th
                key={c.key}
                className={cls}
                onClick={() => onHeaderClick(c)}
                role={c.sortable ? 'button' : undefined}
              >
                {c.label}
                {c.sortable && (
                  <span className="arrow">{active ? (dir === 'asc' ? '↑' : '↓') : '↕'}</span>
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {sorted.map((row, i) => (
          <tr key={rowKey(row, i)}>
            {columns.map((c) => (
              <td key={c.key} className={[c.numeric ? 'num' : '', c.className ?? ''].filter(Boolean).join(' ')}>
                {c.render ? c.render(row) : String((c.accessor ? c.accessor(row) : (row as Record<string, unknown>)[c.key]) ?? '—')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
