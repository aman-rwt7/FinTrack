/* ── Analytics Page ────────────────────────────────── */

async function loadAnalytics() {
  const now = new Date();
  const year  = now.getFullYear();
  const month = now.getMonth() + 1;

  const [catRes, trendRes, monthlyRes] = await Promise.all([
    api.getCategoryBreakdown(month, year),
    api.getTrends(),
    api.getMonthly(year)
  ]);

  if (catRes.success)     renderCatPie(catRes.data);
  if (monthlyRes.success) renderMonthlyLine(monthlyRes.data);
  if (trendRes.success)   renderTrendsTable(trendRes.insights);
  renderMonthStats(monthlyRes.data, month);
}

/* ── Category Pie ──────────────────────────────────── */
function renderCatPie(data) {
  const ctx = document.getElementById('analyticsPieChart')?.getContext('2d');
  if (!ctx) return;
  if (window._aPie) { window._aPie.destroy(); window._aPie = null; }
  if (!data.length) {
    ctx.canvas.parentElement.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🥧</div><div class="empty-state-text">No expense data this month</div></div>';
    return;
  }

  const { textColor } = chartColors();
  window._aPie = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: data.map(d => d._id),
      datasets: [{ data: data.map(d => d.total), backgroundColor: CATEGORY_COLORS, borderWidth: 0, hoverOffset: 10 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { position: 'bottom', labels: { color: textColor, font: { family: 'Sora', size: 11 }, padding: 14, boxWidth: 12 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${formatMoney(ctx.raw)}` } }
      }
    }
  });
}

/* ── Monthly Line Chart ────────────────────────────── */
function renderMonthlyLine(data) {
  const ctx = document.getElementById('analyticsLineChart')?.getContext('2d');
  if (!ctx) return;
  if (window._aBar) { window._aBar.destroy(); window._aBar = null; }

  const { gridColor, textColor } = chartColors();
  const labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  window._aBar = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Income', data: data.map(d => d.income),
          borderColor: '#1db97c', backgroundColor: 'rgba(29,185,124,0.08)',
          fill: true, tension: 0.4, pointRadius: 4, pointHoverRadius: 6,
          pointBackgroundColor: '#1db97c'
        },
        {
          label: 'Expense', data: data.map(d => d.expense),
          borderColor: '#ff5c3a', backgroundColor: 'rgba(255,92,58,0.08)',
          fill: true, tension: 0.4, pointRadius: 4, pointHoverRadius: 6,
          pointBackgroundColor: '#ff5c3a'
        }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: textColor, font: { family: 'Sora', size: 11 }, boxWidth: 12 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ${formatMoney(ctx.raw)}` } }
      },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor, font: { family: 'Sora', size: 10 } } },
        y: {
          grid: { color: gridColor },
          ticks: {
            color: textColor, font: { family: 'Sora', size: 10 },
            callback: v => '₹' + (v >= 1000 ? (v/1000).toFixed(0)+'k' : v)
          }
        }
      }
    }
  });
}

/* ── Month Stats Summary Strip ─────────────────────── */
function renderMonthStats(data, month) {
  const el = document.getElementById('analyticsMonthStats');
  if (!el || !data.length) return;
  const m = data[month - 1] || { income: 0, expense: 0 };
  const savings = m.income - m.expense;
  const savingsRate = m.income > 0 ? Math.round((savings / m.income) * 100) : 0;
  el.innerHTML = `
    <div class="summary-card income" style="padding:16px 20px">
      <div class="summary-label">This Month Income</div>
      <div class="summary-amount mono" style="font-size:1.4rem">${formatMoney(m.income)}</div>
    </div>
    <div class="summary-card expense" style="padding:16px 20px">
      <div class="summary-label">This Month Expense</div>
      <div class="summary-amount mono" style="font-size:1.4rem">${formatMoney(m.expense)}</div>
    </div>
    <div class="summary-card balance" style="padding:16px 20px">
      <div class="summary-label">Monthly Savings</div>
      <div class="summary-amount mono" style="font-size:1.4rem;color:${savings>=0?'var(--green)':'var(--red)'}">${formatMoney(savings)}</div>
      <div class="summary-change">${savingsRate}% savings rate</div>
    </div>`;
}

/* ── Trends Table ──────────────────────────────────── */
function renderTrendsTable(insights) {
  const el = document.getElementById('trendsTable');
  if (!el) return;
  if (!insights.length) {
    el.innerHTML = '<p class="text-muted" style="font-size:0.85rem;padding:20px 0;text-align:center">No trend data yet — keep adding transactions each month!</p>';
    return;
  }
  el.innerHTML = `
    <div style="overflow-x:auto">
    <table style="width:100%;border-collapse:collapse;font-size:0.875rem">
      <thead>
        <tr style="border-bottom:2px solid var(--border)">
          <th style="padding:12px 10px;text-align:left;color:var(--text2);font-weight:600">Category</th>
          <th style="padding:12px 10px;text-align:right;color:var(--text2);font-weight:600">This Month</th>
          <th style="padding:12px 10px;text-align:right;color:var(--text2);font-weight:600">Last Month</th>
          <th style="padding:12px 10px;text-align:right;color:var(--text2);font-weight:600">Change</th>
          <th style="padding:12px 10px;text-align:left;color:var(--text2);font-weight:600">Insight</th>
        </tr>
      </thead>
      <tbody>
        ${insights.map(ins => {
          const up   = ins.changePercent > 0;
          const clr  = up ? 'var(--red)' : 'var(--green)';
          const icon = CATEGORY_ICONS[ins.category] || '💰';
          const msg  = up
            ? `Spent ${Math.abs(ins.changePercent)}% more on ${ins.category} — consider cutting back`
            : `Great! You saved ${Math.abs(ins.changePercent)}% on ${ins.category} this month`;
          return `<tr style="border-bottom:1px solid var(--border)">
            <td style="padding:12px 10px;font-weight:600">${icon} ${ins.category}</td>
            <td style="padding:12px 10px;text-align:right;font-weight:600">${formatMoney(ins.current)}</td>
            <td style="padding:12px 10px;text-align:right;color:var(--text3)">${formatMoney(ins.previous)}</td>
            <td style="padding:12px 10px;text-align:right;color:${clr};font-weight:700">${up?'↑':'↓'} ${Math.abs(ins.changePercent)}%</td>
            <td style="padding:12px 10px;color:var(--text2);font-size:0.8rem">${msg}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
    </div>`;
}

window.loadAnalytics = loadAnalytics;
