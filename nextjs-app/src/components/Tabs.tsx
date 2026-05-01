'use client';

import { useState, ReactNode } from 'react';

export type Tab = { key: string; label: string; content: ReactNode };

export default function Tabs({ tabs, initial }: { tabs: Tab[]; initial?: string }) {
  const [active, setActive] = useState(initial ?? tabs[0]?.key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];
  return (
    <>
      <div className="controls" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.key}
            className={t.key === active ? 'active' : ''}
            onClick={() => setActive(t.key)}
            role="tab"
            aria-selected={t.key === active}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">{current?.content}</div>
    </>
  );
}
