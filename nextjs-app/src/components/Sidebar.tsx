'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { section: 'Document', items: [
    { num: '01', label: 'Executive summary', href: '/' },
    { num: '02', label: 'Metrics framework', href: '/framework' },
    { num: '03', label: 'Source readiness', href: '/readiness' },
  ]},
  { section: 'Console', items: [
    { num: '04', label: 'Workspace console', href: '/console' },
  ]},
  { section: 'Forward', items: [
    { num: '05', label: 'Roadmap', href: '/roadmap' },
  ]},
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <div className="brand">
        Workspace<br /><em>Analytics</em>
      </div>
      <div className="brand-sub">Console · Q1 2026</div>

      <nav className="nav">
        {NAV.map((group) => (
          <div key={group.section}>
            <div className="nav-section">{group.section}</div>
            {group.items.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={isActive ? 'active' : ''}
                >
                  <span className="num">{item.num}</span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="footer">
        Prepared by<br />
        <strong style={{ color: 'var(--bone)' }}>Umesh Narayanappa</strong><br /><br />
        <a href="https://www.linkedin.com/in/umeshn" target="_blank" rel="noreferrer">
          linkedin.com/in/umeshn
        </a>
      </div>
    </aside>
  );
}
