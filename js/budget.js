/* ── Budget Page ───────────────────────────────────── */

async function loadBudget() {
  const now = new Date();
  const res = await api.getBudgets(now.getMonth() + 1, now.getFullYear());
  if (!res.success) { showToast(res.message, 'error'); return; }
  renderBudgets(res.budgets);
}

function renderBudgets(budgets) {
  const el = document.getElementById('budgetGrid');
  if (!el) return;

  if (!budgets.length) {
    el.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-state-icon">🎯</div>
      <div class="empty-state-text">No budgets set for this month</div>
      <div style="color:var(--text3);font-size:0.82rem;margin-top:6px">Use the form above to add a spending limit</div>
    </div>`;
    return;
  }

  el.innerHTML = budgets.map(b => {
    const pct     = b.percentage;
    const barCls  = b.exceeded ? 'exceeded' : pct > 75 ? 'warning' : 'safe';
    const icon    = CATEGORY_ICONS[b.category] || '💰';
    const statusHTML = b.exceeded
      ? `<div class="budget-warning">⚠️ Over budget by <strong>${formatMoney(b.spent - b.limit)}</strong></div>`
      : `<div style="font-size:0.78rem;color:var(--text3);margin-top:6px">${formatMoney(b.remaining)} remaining · ${pct}% used</div>`;

    return `<div class="budget-item">
      <div class="budget-item-header">
        <span class="budget-category">${icon} ${b.category}</span>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="budget-amounts">${formatMoney(b.spent)} / ${formatMoney(b.limit)}</span>
          <button class="btn btn-ghost btn-sm btn-icon" title="Remove" onclick="removeBudget('${b._id}')">🗑️</button>
        </div>
      </div>
      <div class="budget-bar-bg">
        <div class="budget-bar ${barCls}" style="width:${Math.min(pct,100)}%"></div>
      </div>
      ${statusHTML}
    </div>`;
  }).join('');
}

async function addBudget() {
  const category = document.getElementById('budgetCategory').value;
  const limit    = parseFloat(document.getElementById('budgetLimit').value);
  const saveBtn  = document.getElementById('budgetSaveBtn');

  if (!category) return showToast('Select a category', 'error');
  if (!limit || limit <= 0) return showToast('Enter a valid limit', 'error');

  saveBtn.textContent = 'Saving…';
  saveBtn.disabled    = true;

  const now = new Date();
  const res = await api.setBudget({
    category, limit,
    month: now.getMonth() + 1,
    year:  now.getFullYear()
  });

  saveBtn.textContent = 'Set Budget';
  saveBtn.disabled    = false;

  if (res.success) {
    showToast(`Budget set for ${category}!`, 'success');
    document.getElementById('budgetCategory').value = '';
    document.getElementById('budgetLimit').value    = '';
    loadBudget();
  } else {
    showToast(res.message, 'error');
  }
}

async function removeBudget(id) {
  if (!confirm('Remove this budget limit?')) return;
  const res = await api.deleteBudget(id);
  if (res.success) { showToast('Budget removed', 'success'); loadBudget(); }
  else showToast(res.message, 'error');
}

window.loadBudget   = loadBudget;
window.addBudget    = addBudget;
window.removeBudget = removeBudget;
