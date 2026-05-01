import { ROADMAP } from '@/lib/config';

export default function RoadmapPage() {
  return (
    <section>
      <header className="doc-header">
        <div className="doc-meta">
          <span><span className="dot" />Section 05</span>
          <span>Roadmap</span>
        </div>
        <h1 className="doc-title">
          A 12–18 month path from <em>data integrity to design feedback.</em>
        </h1>
        <p className="doc-deck">
          Three phases, sequenced from foundation to forward-looking. Each phase carries
          explicit deliverables, a definition of &ldquo;good,&rdquo; and the moment the
          capability is durable enough to live without contractor support.
        </p>
      </header>

      <div>
        {ROADMAP.map((p) => (
          <div className="phase" key={p.phase}>
            <div>
              <div className="phase-num">{p.phase}</div>
              <div className="phase-time">{p.timeframe}</div>
            </div>
            <div>
              <h3 className="phase-title">{p.title}</h3>
              <div className="h4" style={{ marginTop: 16 }}>Objectives</div>
              <ul>
                {p.objectives.map((o) => (
                  <li key={o}>{o}</li>
                ))}
              </ul>
              <div className="h4" style={{ marginTop: 16 }}>Deliverables</div>
              <div style={{ marginBottom: 16 }}>
                {p.deliverables.map((d) => (
                  <span
                    key={d}
                    style={{
                      display: 'inline-block',
                      margin: '2px 6px 2px 0',
                      padding: '4px 10px',
                      background: 'var(--bone)',
                      borderRadius: 2,
                      fontSize: 12,
                      color: 'var(--ink-soft)',
                    }}
                  >
                    {d}
                  </span>
                ))}
              </div>
              <div className="good-looks">
                <div className="good-looks-label">What &ldquo;good&rdquo; looks like</div>
                {p.good_looks_like}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="ascii-rule" style={{ margin: '64px 0 32px' }}>
        — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · — · —
      </div>

      <div className="section-num">§ 05.4 — Sustainment</div>
      <h2 className="section-title">Designed to outlast the contract.</h2>
      <p>
        Every artifact in this engagement — the metric definitions, SQL views, source
        readiness scorecard, and the dashboard layer — is documented and version-controlled.
        By month 15, ownership transitions to the permanent FM analytics team. The
        contractor&apos;s job is to make the role redundant, not indispensable.
      </p>
      <p>
        <strong>The success criterion:</strong> a year after handoff, leaders are still
        using these metrics, with these definitions, to make these decisions — and the team
        that owns them is internal.
      </p>
    </section>
  );
}
