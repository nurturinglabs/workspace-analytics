import { sourceReadiness } from '@/lib/supabase';

function statusClass(status: string) {
  return status.toLowerCase().replace('_', '');
}
function statusLabel(status: string) {
  return status.replace('_', ' ');
}

export default function ReadinessPage() {
  return (
    <section>
      <header className="doc-header">
        <div className="doc-meta">
          <span><span className="dot" />Section 03</span>
          <span>Data source readiness</span>
        </div>
        <h1 className="doc-title">
          An honest scorecard <em>of what we can measure today.</em>
        </h1>
        <p className="doc-deck">
          Six data sources evaluated on coverage, integrity, refresh cadence, and the
          decisions each can credibly support. The point is not to grade systems — it&apos;s
          to be precise about which numbers we trust today, and which need investment before
          they earn the right to drive a decision.
        </p>
      </header>

      <div className="panel">
        <div className="panel-title">
          <h3>Source assessment summary</h3>
          <span className="label">As of Q1 2026</span>
        </div>
        <table>
          <thead>
            <tr>
              <th>Source</th>
              <th>Purpose</th>
              <th className="num">Coverage</th>
              <th className="num">Integrity</th>
              <th>Refresh</th>
              <th>API</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sourceReadiness.map((s) => (
              <tr key={s.source}>
                <td><strong style={{ color: 'var(--ink)' }}>{s.source}</strong></td>
                <td style={{ color: 'var(--ink-mute)', fontSize: 12 }}>{s.purpose}</td>
                <td className="num">{Math.round(s.coverage * 100)}%</td>
                <td className="num">{Math.round(s.integrity_score * 100)}%</td>
                <td className="mono" style={{ fontSize: 11 }}>{s.refresh_cadence}</td>
                <td>
                  {s.api_available ? (
                    <span style={{ color: 'var(--moss)' }}>✓</span>
                  ) : (
                    <span style={{ color: 'var(--terra)' }}>—</span>
                  )}
                </td>
                <td>
                  <span className={`badge ${statusClass(s.status)}`}>{statusLabel(s.status)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="section-num">§ 03.1 — Detail by source</div>
      <h2 className="section-title">Where each source can — and can&apos;t — be trusted today.</h2>

      <div>
        {sourceReadiness.map((s) => (
          <div className="metric-card" key={s.source}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'baseline',
                marginBottom: 4,
              }}
            >
              <div className="name">{s.source}</div>
              <span className={`badge ${statusClass(s.status)}`}>{statusLabel(s.status)}</span>
            </div>
            <p style={{ fontSize: 14, color: 'var(--ink-soft)', margin: '8px 0 16px' }}>
              {s.purpose}
            </p>
            <div className="meta-row">
              <div>
                <div className="meta-label">Coverage</div>
                <div className="meta-value">{Math.round(s.coverage * 100)}% of expected scope</div>
              </div>
              <div>
                <div className="meta-label">Data integrity</div>
                <div className="meta-value">
                  {Math.round(s.integrity_score * 100)}% (sampling-based estimate)
                </div>
              </div>
            </div>
            <div
              style={{
                marginTop: 16,
                paddingTop: 16,
                borderTop: '1px solid var(--rule-soft)',
              }}
            >
              <div className="meta-label">Known gaps &amp; caveats</div>
              <div className="meta-value" style={{ marginTop: 6 }}>{s.gaps}</div>
            </div>
            <div style={{ marginTop: 12 }}>
              <div className="meta-label">Decisions this source can support</div>
              <div className="meta-value" style={{ marginTop: 6 }}>
                {s.decisions_supported.map((d) => (
                  <span
                    key={d}
                    style={{
                      display: 'inline-block',
                      margin: '2px 4px 2px 0',
                      padding: '2px 8px',
                      background: 'var(--bone)',
                      borderRadius: 2,
                      fontSize: 12,
                    }}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="section-num" style={{ marginTop: 48 }}>§ 03.2 — Implications for the framework</div>
      <p>
        Three of six sources are decision-ready today: <strong>OpenBlue, badge feed, and HR
        roster</strong>. These three combined are sufficient to deliver Phase 1 of the
        framework — seat supply, peak utilization, capacity risk, and allocation
        reconciliation. <strong>Sensors and reservations</strong> are partial — usable for
        directional space type performance but not yet for binding decisions.{' '}
        <strong>Wi-Fi association</strong> data is not ready and should not be relied on
        until the privacy and de-duplication issues are resolved.
      </p>
      <p>
        <strong>The practical sequence:</strong> ship Phase 1 metrics on the three ready
        sources, layer sensor data into Phase 2 once coverage hits 90%+, defer Wi-Fi to Phase
        3 contingent on privacy review.
      </p>
    </section>
  );
}
