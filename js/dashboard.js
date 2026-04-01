/* ── Dashboard ─────────────────────────────────────── */

function txItemHTML(tx, showActions = false) {
  const icon = CATEGORY_ICONS[tx.category] || '💰';
  const sign = tx.type === 'income' ? '+' : '-';
  const d = new Date(tx.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const actions = showActions ? `
    <div class="tx-actions">
      <button class="btn btn-ghost btn-sm btn-icon" onclick="openEditModal('${tx._id}')">✏️</button>
      <button class="btn btn-danger btn-sm btn-icon" onclick="deleteTransaction('${tx._id}')">🗑️</button>
    </div>` : '';
  return `<div class="tx-item" id="tx-${tx._id}">
    <div class="tx-icon cat-${tx.category}">${icon}</div>
    <div class="tx-info">
      <div class="tx-title">${escapeHTML(tx.title)}</div>
      <div class="tx-meta">${tx.category} · ${d}${tx.note ? ' · ' + escapeHTML(tx.note) : ''}</div>
    </div>
    <div class="tx-amount ${tx.type}">${sign}${formatMoney(tx.amount)}</div>
    ${actions}
  </div>`;
}
window.txItemHTML = txItemHTML;

function escapeHTML(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

async function loadDashboard() {
  const [summaryRes, txRes, trendRes] = await Promise.all([
    api.getSummary(),
    api.getTransactions({ limit: 8 }),
    api.getTrends()
  ]);

  if (summaryRes.success) {
    const { income = 0, expense = 0, balance = 0 } = summaryRes.summary;
    document.getElementById('totalBalance').textContent  = formatMoney(balance);
    document.getElementById('totalIncome').textContent   = formatMoney(income);
    document.getElementById('totalExpense').textContent  = formatMoney(expense);
    // Color balance card
    const balEl = document.querySelector('.summary-card.balance .summary-amount');
    if (balEl) balEl.style.color = balance >= 0 ? 'var(--green)' : 'var(--red)';
  }

  if (txRes.success) renderRecentTx(txRes.transactions);
  if (trendRes.success) renderInsights(trendRes.insights);

  await loadDashboardCharts();
}

async function loadDashboardCharts() {
  const now = new Date();
  const [monthlyRes, catRes] = await Promise.all([
    api.getMonthly(now.getFullYear()),
    api.getCategoryBreakdown(now.getMonth() + 1, now.getFullYear())
  ]);
  if (monthlyRes.success) renderBarChart('barChart', monthlyRes.data, '_barChart');
  if (catRes.success)     renderDoughnutChart('pieChart', catRes.data, '_pieChart');
}

function renderRecentTx(txs) {
  const el = document.getElementById('recentTxList');
  if (!el) return;
  if (!txs.length) {
    el.innerHTML = `<div class="empty-state">
      <div class="empty-state-icon">💸</div>
      <div class="empty-state-text">No transactions yet. Add your first one!</div>
    </div>`;
    return;
  }
  el.innerHTML = txs.map(tx => txItemHTML(tx, false)).join('');
}

function renderInsights(insights) {
  const el = document.getElementById('insightList');
  if (!el) return;
  if (!insights.length) {
    el.innerHTML = `<div class="text-muted" style="font-size:0.85rem;padding:16px 0;text-align:center">
      Add transactions for 2+ months to see trends here.
    </div>`;
    return;
  }
  el.innerHTML = insights.slice(0, 5).map(ins => {
    const dir    = ins.changePercent > 0 ? 'up' : 'down';
    const arrow  = ins.changePercent > 0 ? '↑' : '↓';
    const icon   = CATEGORY_ICONS[ins.category] || '💰';
    const verb   = ins.changePercent > 0 ? 'more' : 'less';
    return `<div class="insight-item">
      <span class="insight-badge ${dir}">${arrow} ${Math.abs(ins.changePercent)}%</span>
      <span>${icon} <strong>${ins.category}</strong>: ${formatMoney(ins.current)} this month — ${Math.abs(ins.changePercent)}% ${verb} than last</span>
    </div>`;
  }).join('');
}

/* ── Bar Chart (Monthly) ───────────────────────────── */
function renderBarChart(canvasId, data, storeKey) {
  const ctx = document.getElementById(canvasId)?.getContext('2d');
  if (!ctx) return;
  if (window[storeKey]) { window[storeKey].destroy(); window[storeKey] = null; }

  const { gridColor, textColor } = chartColors();
  const labels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  window[storeKey] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Income',  data: data.map(d => d.income),  backgroundColor: 'rgba(29,185,124,0.85)', borderRadius: 5, borderSkipped: false },
        { label: 'Expense', data: data.map(d => d.expense), backgroundColor: 'rgba(255,92,58,0.85)',  borderRadius: 5, borderSkipped: false }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: textColor, font: { family: 'Sora', size: 11 }, boxWidth: 12 } } },
      scales: {
        x: { grid: { color: gridColor }, ticks: { color: textColor, font: { family: 'Sora', size: 10 } } },
        y: {
          grid: { color: gridColor },
          ticks: { color: textColor, font: { family: 'Sora', size: 10 }, callback: v => '₹' + (v/1000 >= 1 ? (v/1000).toFixed(0)+'k' : v) }
        }
      }
    }
  });
}

/* ── Doughnut Chart (Category) ─────────────────────── */
function renderDoughnutChart(canvasId, data, storeKey) {
  const ctx = document.getElementById(canvasId)?.getContext('2d');
  if (!ctx) return;
  if (window[storeKey]) { window[storeKey].destroy(); window[storeKey] = null; }
  if (!data.length) { ctx.canvas.parentElement.innerHTML = '<div class="empty-state"><div class="empty-state-icon">🥧</div><div class="empty-state-text">No expense data this month</div></div>'; return; }

  const { textColor } = chartColors();

  window[storeKey] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: data.map(d => d._id),
      datasets: [{ data: data.map(d => d.total), backgroundColor: CATEGORY_COLORS, borderWidth: 0, hoverOffset: 8 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '68%',
      plugins: {
        legend: {
          position: 'right',
          labels: { color: textColor, font: { family: 'Sora', size: 11 }, padding: 12, boxWidth: 12 }
        },
        tooltip: {
          callbacks: { label: ctx => ` ${ctx.label}: ${formatMoney(ctx.raw)}` }
        }
      }
    }
  });
}

/* ── Shared chart color helper ─────────────────────── */
function chartColors() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    gridColor: dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)',
    textColor: dark ? '#9c9890' : '#6b6860'
  };
}

window.loadDashboard       = loadDashboard;
window.renderBarChart      = renderBarChart;
window.renderDoughnutChart = renderDoughnutChart;
window.chartColors         = chartColors;
