// === Navigation ===
const navButtons = document.querySelectorAll('.nav-btn');
const views = document.querySelectorAll('.view');
navButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.view;
    navButtons.forEach(b => b.classList.toggle('active', b === btn));
    views.forEach(v => v.classList.toggle('active', v.id === `view-${target}`));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // re-render charts for the now-visible view (Chart.js needs visible canvases)
    if (target === 'dashboard') renderDashboardCharts();
    if (target === 'executive') renderExecutiveCharts();
  });
});

// === Dashboard tab switching ===
document.querySelectorAll('.ctrl-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.ctrl-btn').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('.dash-tab').forEach(t => t.classList.toggle('active', t.id === `tab-${tab}`));
    renderDashboardCharts();
  });
});

// === Chart.js global defaults — editorial style ===
Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
Chart.defaults.font.size = 11;
Chart.defaults.color = '#6b6b62';
Chart.defaults.borderColor = '#e6e0cd';
Chart.defaults.elements.point.radius = 0;
Chart.defaults.elements.point.hoverRadius = 4;

const COLORS = {
  ink: '#1a1a17',
  ochre: '#b8711a',
  ochreSoft: '#d4a155',
  terra: '#a8442a',
  moss: '#5a6b3a',
  slate: '#4a5568',
  bone: '#ebe6d8'
};

let chartInstances = {};
function destroyChart(id) {
  if (chartInstances[id]) {
    chartInstances[id].destroy();
    delete chartInstances[id];
  }
}

// === EXECUTIVE: hero stats + 3 charts ===
function renderExecutiveStats() {
  const data = window.NSM_DATA;
  // Total seats
  const totalSeats = data.SPACES.length;
  document.getElementById('stat-seats').textContent = totalSeats.toLocaleString();
  // Peak utilization (Wednesdays)
  const wed = data.daily_campus.filter(d => d.day_of_week === 'Wed');
  const peak = wed.reduce((a, d) => a + d.utilization_pct, 0) / wed.length;
  document.getElementById('stat-peak').textContent = `${Math.round(peak * 100)}%`;
  // Off-peak (Mon + Fri)
  const offpeak = data.daily_campus.filter(d => d.day_of_week === 'Mon' || d.day_of_week === 'Fri');
  const off = offpeak.reduce((a, d) => a + d.utilization_pct, 0) / offpeak.length;
  document.getElementById('stat-offpeak').textContent = `${Math.round(off * 100)}%`;
}

function renderExecutiveCharts() {
  const data = window.NSM_DATA;

  // Chart 1: trend line — campus utilization over 90 days
  destroyChart('chart-trend');
  const trendCanvas = document.getElementById('chart-trend');
  if (trendCanvas) {
    chartInstances['chart-trend'] = new Chart(trendCanvas, {
      type: 'line',
      data: {
        labels: data.daily_campus.map(d => d.date),
        datasets: [{
          label: 'Campus utilization',
          data: data.daily_campus.map(d => Math.round(d.utilization_pct * 100)),
          borderColor: COLORS.ink,
          backgroundColor: 'rgba(184, 113, 26, 0.08)',
          borderWidth: 1.5,
          fill: true,
          tension: 0.25
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: COLORS.ink, padding: 10, titleFont: { size: 11 }, bodyFont: { size: 12 },
            callbacks: { label: ctx => `${ctx.parsed.y}% utilized` }
          }
        },
        scales: {
          x: {
            ticks: {
              autoSkip: true, maxTicksLimit: 8, font: { size: 10, family: "'JetBrains Mono', monospace" },
              callback: function(value, index) {
                const label = this.getLabelForValue(value);
                const d = new Date(label);
                return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              }
            },
            grid: { display: false }
          },
          y: {
            beginAtZero: true, max: 100,
            ticks: { font: { size: 10, family: "'JetBrains Mono', monospace" }, callback: v => `${v}%` },
            grid: { color: '#e6e0cd', drawBorder: false }
          }
        }
      }
    });
  }

  // Chart 2: space type performance — horizontal bars
  destroyChart('chart-spacetype');
  const spaceCanvas = document.getElementById('chart-spacetype');
  if (spaceCanvas) {
    const sorted = [...data.v_space_type_perf].sort((a, b) => b.utilization_pct - a.utilization_pct);
    chartInstances['chart-spacetype'] = new Chart(spaceCanvas, {
      type: 'bar',
      data: {
        labels: sorted.map(s => s.label),
        datasets: [{
          data: sorted.map(s => Math.round(s.utilization_pct * 100)),
          backgroundColor: sorted.map(s => s.utilization_pct > 0.75 ? COLORS.terra : s.utilization_pct < 0.40 ? COLORS.slate : COLORS.moss),
          borderWidth: 0,
          barThickness: 14
        }]
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: COLORS.ink, padding: 10,
            callbacks: { label: ctx => `${ctx.parsed.x}% utilized` }
          }
        },
        scales: {
          x: { beginAtZero: true, max: 100, ticks: { font: { size: 9, family: "'JetBrains Mono', monospace" }, callback: v => `${v}%` }, grid: { color: '#e6e0cd', drawBorder: false } },
          y: { ticks: { font: { size: 11 } }, grid: { display: false } }
        }
      }
    });
  }

  // Chart 3: allocation — top 6 teams over/under
  destroyChart('chart-allocation');
  const allocCanvas = document.getElementById('chart-allocation');
  if (allocCanvas) {
    const top6 = [...data.v_seat_supply].sort((a, b) => b.over_under - a.over_under).slice(0, 6);
    chartInstances['chart-allocation'] = new Chart(allocCanvas, {
      type: 'bar',
      data: {
        labels: top6.map(t => t.team_name),
        datasets: [
          {
            label: 'Assigned seats',
            data: top6.map(t => t.assigned_seats),
            backgroundColor: COLORS.bone,
            borderColor: COLORS.ink,
            borderWidth: 1,
            barThickness: 14
          },
          {
            label: 'Peak attendance',
            data: top6.map(t => t.peak_day_attendance),
            backgroundColor: COLORS.ochre,
            borderWidth: 0,
            barThickness: 14
          }
        ]
      },
      options: {
        indexAxis: 'y', responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'bottom', labels: { font: { size: 11 }, boxWidth: 10, boxHeight: 10 } },
          tooltip: { backgroundColor: COLORS.ink, padding: 10 }
        },
        scales: {
          x: { beginAtZero: true, ticks: { font: { size: 9, family: "'JetBrains Mono', monospace" } }, grid: { color: '#e6e0cd', drawBorder: false } },
          y: { ticks: { font: { size: 11 } }, grid: { display: false } }
        }
      }
    });
  }
}

// === SOURCE READINESS ===
function renderReadiness() {
  const data = window.NSM_DATA;
  const tbody = document.getElementById('readiness-rows');
  if (!tbody) return;

  tbody.innerHTML = data.v_source_readiness.map(s => `
    <tr>
      <td><strong style="color: var(--ink);">${s.source}</strong></td>
      <td style="color: var(--ink-mute); font-size: 12px;">${s.purpose}</td>
      <td class="num">${Math.round(s.coverage * 100)}%</td>
      <td class="num">${Math.round(s.integrity_score * 100)}%</td>
      <td class="mono" style="font-size: 11px;">${s.refresh_cadence}</td>
      <td>${s.api_available ? '<span style="color: var(--moss);">✓</span>' : '<span style="color: var(--terra);">—</span>'}</td>
      <td><span class="badge ${s.status.toLowerCase().replace('_','')}">${s.status.replace('_', ' ')}</span></td>
    </tr>
  `).join('');

  const detail = document.getElementById('readiness-detail');
  detail.innerHTML = data.v_source_readiness.map(s => `
    <div class="metric-card">
      <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px;">
        <div class="name">${s.source}</div>
        <span class="badge ${s.status.toLowerCase().replace('_','')}">${s.status.replace('_', ' ')}</span>
      </div>
      <p style="font-size: 14px; color: var(--ink-soft); margin: 8px 0 16px;">${s.purpose}</p>
      <div class="meta-row">
        <div>
          <div class="meta-label">Coverage</div>
          <div class="meta-value">${Math.round(s.coverage * 100)}% of expected scope</div>
        </div>
        <div>
          <div class="meta-label">Data integrity</div>
          <div class="meta-value">${Math.round(s.integrity_score * 100)}% (sampling-based estimate)</div>
        </div>
      </div>
      <div style="margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--rule-soft);">
        <div class="meta-label">Known gaps &amp; caveats</div>
        <div class="meta-value" style="margin-top: 6px;">${s.gaps}</div>
      </div>
      <div style="margin-top: 12px;">
        <div class="meta-label">Decisions this source can support</div>
        <div class="meta-value" style="margin-top: 6px;">${s.decisions_supported.map(d => `<span style="display: inline-block; margin: 2px 4px 2px 0; padding: 2px 8px; background: var(--bone); border-radius: 2px; font-size: 12px;">${d}</span>`).join('')}</div>
      </div>
    </div>
  `).join('');
}

// === DASHBOARD ===
function renderDashboardCharts() {
  const data = window.NSM_DATA;

  // Heatmap
  const heatmap = document.getElementById('heatmap');
  if (heatmap && heatmap.children.length === 0) {
    const dows = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const buildings = data.BUILDINGS;
    let html = '<div class="heat-header"></div>';
    dows.forEach(d => html += `<div class="heat-header">${d}</div>`);
    buildings.forEach(b => {
      html += `<div class="heat-label">${b.name}</div>`;
      dows.forEach(dow => {
        const row = data.v_capacity_risk.find(r => r.building_id === b.id && r.day_of_week === dow);
        const pct = Math.round(row.peak_utilization * 100);
        const color = row.risk_level === 'HIGH' ? COLORS.terra : row.risk_level === 'MEDIUM' ? COLORS.ochre : COLORS.moss;
        html += `<div class="heat-cell" style="background: ${color};">${pct}%</div>`;
      });
    });
    heatmap.innerHTML = html;
  }

  // Seat supply chart
  destroyChart('chart-supply');
  const supplyCanvas = document.getElementById('chart-supply');
  if (supplyCanvas && document.querySelector('#tab-seatsupply.active')) {
    const buildingTotals = {};
    data.BUILDINGS.forEach(b => buildingTotals[b.id] = { name: b.name });
    data.SPACE_TYPES.forEach(st => {
      data.BUILDINGS.forEach(b => {
        const count = data.SPACES.filter(s => s.building_id === b.id && s.space_type === st.code).length;
        buildingTotals[b.id][st.label] = count;
      });
    });
    const labels = data.SPACE_TYPES.map(st => st.label);
    const buildingColors = [COLORS.ink, COLORS.ochre, COLORS.moss, COLORS.slate];
    const datasets = data.BUILDINGS.map((b, i) => ({
      label: b.name,
      data: labels.map(l => buildingTotals[b.id][l]),
      backgroundColor: buildingColors[i],
      borderWidth: 0,
      barThickness: 16
    }));
    chartInstances['chart-supply'] = new Chart(supplyCanvas, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 11 }, boxWidth: 10, boxHeight: 10, padding: 16 } },
          tooltip: { backgroundColor: COLORS.ink, padding: 10 }
        },
        scales: {
          x: { stacked: true, ticks: { font: { size: 10 }, maxRotation: 45, minRotation: 45 }, grid: { display: false } },
          y: { stacked: true, ticks: { font: { size: 10, family: "'JetBrains Mono', monospace" } }, grid: { color: '#e6e0cd', drawBorder: false } }
        }
      }
    });
  }

  // Space perf table
  const spaceTbody = document.getElementById('spaceperf-rows');
  if (spaceTbody && spaceTbody.children.length === 0) {
    const sorted = [...data.v_space_type_perf].sort((a, b) => b.demand_index - a.demand_index);
    spaceTbody.innerHTML = sorted.map(s => `
      <tr>
        <td><strong style="color: var(--ink);">${s.label}</strong></td>
        <td style="color: var(--ink-mute); font-size: 12px; text-transform: capitalize;">${s.category}</td>
        <td class="num">${s.inventory_count.toLocaleString()}</td>
        <td class="num">${Math.round(s.utilization_pct * 100)}%</td>
        <td class="num">${Math.round(s.no_show_pct * 100)}%</td>
        <td class="num"><strong>${s.demand_index.toFixed(1)}</strong></td>
        <td><span class="badge ${s.verdict.toLowerCase().replace('-','')}">${s.verdict}</span></td>
      </tr>
    `).join('');
  }

  // Allocation table
  const allocTbody = document.getElementById('alloc-rows');
  if (allocTbody && allocTbody.children.length === 0) {
    const sorted = [...data.v_seat_supply].sort((a, b) => b.over_under - a.over_under);
    allocTbody.innerHTML = sorted.map(t => {
      const reclaimable = t.over_under > 0 ? t.over_under : 0;
      const utilColor = t.utilization_vs_assigned < 0.6 ? 'var(--terra)' : t.utilization_vs_assigned > 0.85 ? 'var(--ochre)' : 'var(--moss)';
      return `
        <tr>
          <td><strong style="color: var(--ink);">${t.team_name}</strong></td>
          <td class="mono">${t.primary_building}</td>
          <td class="num">${t.headcount.toLocaleString()}</td>
          <td class="num">${t.assigned_seats.toLocaleString()}</td>
          <td class="num">${t.peak_day_attendance.toLocaleString()}</td>
          <td class="num"><span style="color: ${utilColor}; font-weight: 500;">${Math.round(t.utilization_vs_assigned * 100)}%</span></td>
          <td class="num"><strong style="color: ${reclaimable > 50 ? 'var(--terra)' : 'var(--ink)'};">${reclaimable > 0 ? reclaimable.toLocaleString() : '—'}</strong></td>
        </tr>
      `;
    }).join('');
  }
}

// === ROADMAP ===
function renderRoadmap() {
  const data = window.NSM_DATA;
  const wrap = document.getElementById('roadmap-phases');
  if (!wrap) return;
  wrap.innerHTML = data.v_roadmap.map(p => `
    <div class="phase">
      <div>
        <div class="phase-num">${p.phase}</div>
        <div class="phase-time">${p.timeframe}</div>
      </div>
      <div>
        <h3 class="phase-title">${p.title}</h3>
        <div class="h4" style="margin-top: 16px;">Objectives</div>
        <ul>${p.objectives.map(o => `<li>${o}</li>`).join('')}</ul>
        <div class="h4" style="margin-top: 16px;">Deliverables</div>
        <div style="margin-bottom: 16px;">${p.deliverables.map(d => `<span style="display: inline-block; margin: 2px 6px 2px 0; padding: 4px 10px; background: var(--bone); border-radius: 2px; font-size: 12px; color: var(--ink-soft);">${d}</span>`).join('')}</div>
        <div class="good-looks">
          <div class="good-looks-label">What "good" looks like</div>
          ${p.good_looks_like}
        </div>
      </div>
    </div>
  `).join('');
}

// === INIT ===
document.addEventListener('DOMContentLoaded', () => {
  renderExecutiveStats();
  renderExecutiveCharts();
  renderReadiness();
  renderRoadmap();
});
