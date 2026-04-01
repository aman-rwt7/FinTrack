/* ── Transactions Page ─────────────────────────────── */
let txPage    = 1;
let txFilters = {};
let txTotal   = 0;
let filtersInitialized = false;

async function loadTransactions(reset = true) {
  if (reset) txPage = 1;
  const params = { page: txPage, limit: 15, ...txFilters };

  const list = document.getElementById('txListFull');
  list.innerHTML = '<div style="display:flex;justify-content:center;padding:40px"><div class="spinner"></div></div>';

  const res = await api.getTransactions(params);
  if (!res.success) { showToast(res.message, 'error'); return; }

  const { transactions, total, pages } = res;
  txTotal = total;

  // Update count badge
  const badge = document.getElementById('txCountBadge');
  if (badge) badge.textContent = `${total} transaction${total !== 1 ? 's' : ''}`;

  if (!transactions.length) {
    list.innerHTML = `<div class="empty-state">
      <div class="empty-state-icon">🔍</div>
      <div class="empty-state-text">No transactions found</div>
      <div style="color:var(--text3);font-size:0.82rem;margin-top:6px">Try adjusting your filters</div>
    </div>`;
  } else {
    list.innerHTML = transactions.map(tx => txItemHTML(tx, true)).join('');
  }

  renderPagination(pages);
}

function renderPagination(pages) {
  const pg = document.getElementById('txPagination');
  if (!pg) return;
  pg.innerHTML = '';
  if (pages <= 1) return;

  const createBtn = (label, page, disabled = false, active = false) => {
    const btn = document.createElement('button');
    btn.className = `page-btn${active ? ' active' : ''}`;
    btn.textContent = label;
    btn.disabled = disabled;
    if (!disabled) btn.onclick = () => { txPage = page; loadTransactions(false); };
    return btn;
  };

  pg.appendChild(createBtn('←', txPage - 1, txPage === 1));
  for (let i = 1; i <= pages; i++) {
    if (pages > 7 && (i > 2 && i < pages - 1 && Math.abs(i - txPage) > 1)) {
      if (i === 3 || i === pages - 2) { const d = document.createElement('span'); d.textContent = '…'; d.style.padding = '0 4px'; pg.appendChild(d); }
      continue;
    }
    pg.appendChild(createBtn(i, i, false, i === txPage));
  }
  pg.appendChild(createBtn('→', txPage + 1, txPage === pages));
}

/* ── Delete ────────────────────────────────────────── */
async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  const res = await api.deleteTransaction(id);
  if (res.success) {
    showToast('Transaction deleted', 'success');
    loadTransactions();
    // Refresh dashboard summary if visible
    if (document.getElementById('page-dashboard').classList.contains('active')) loadDashboard();
  } else {
    showToast(res.message, 'error');
  }
}
window.deleteTransaction = deleteTransaction;

/* ── Add / Edit Modal ──────────────────────────────── */
let editingId   = null;
let editingData = null; // cache transaction data for edit

function openAddModal() {
  editingId   = null;
  editingData = null;
  document.getElementById('modalTitle').textContent = 'Add Transaction';
  document.getElementById('txForm').reset();
  document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
  setTypeBtn('expense');
  document.getElementById('txModal').classList.add('open');
  setTimeout(() => document.getElementById('txTitle').focus(), 100);
}
window.openAddModal = openAddModal;

async function openEditModal(id) {
  // Fetch fresh data — small trick: get single by filtering
  const res = await api.getTransactions({ limit: 1000 });
  if (!res.success) return showToast('Could not load transaction', 'error');

  const tx = res.transactions.find(t => t._id === id);
  if (!tx) return showToast('Transaction not found', 'error');

  editingId   = id;
  editingData = tx;

  document.getElementById('modalTitle').textContent = 'Edit Transaction';
  document.getElementById('txTitle').value    = tx.title;
  document.getElementById('txAmount').value   = tx.amount;
  document.getElementById('txCategory').value = tx.category;
  document.getElementById('txNote').value     = tx.note || '';
  document.getElementById('txDate').value     = new Date(tx.date).toISOString().split('T')[0];
  setTypeBtn(tx.type);
  document.getElementById('txModal').classList.add('open');
}
window.openEditModal = openEditModal;

function closeModal() {
  document.getElementById('txModal').classList.remove('open');
}
window.closeModal = closeModal;

function setTypeBtn(type) {
  document.querySelectorAll('.type-btn').forEach(b => {
    b.classList.remove('active', 'income', 'expense');
  });
  const btn = document.querySelector(`.type-btn[data-type="${type}"]`);
  if (btn) btn.classList.add('active', type);
  document.getElementById('txTypeHidden').value = type;
}
window.setTypeBtn = setTypeBtn;

async function submitTxForm() {
  const title    = document.getElementById('txTitle').value.trim();
  const amount   = parseFloat(document.getElementById('txAmount').value);
  const type     = document.getElementById('txTypeHidden').value;
  const category = document.getElementById('txCategory').value;
  const note     = document.getElementById('txNote').value.trim();
  const date     = document.getElementById('txDate').value;
  const saveBtn  = document.getElementById('txSaveBtn');

  if (!title)         return showToast('Title is required', 'error');
  if (!amount || amount <= 0) return showToast('Enter a valid amount', 'error');

  saveBtn.textContent = 'Saving…';
  saveBtn.disabled    = true;

  const body = { title, amount, type, category, note, date };
  const res  = editingId
    ? await api.updateTransaction(editingId, body)
    : await api.createTransaction(body);

  saveBtn.textContent = 'Save Transaction';
  saveBtn.disabled    = false;

  if (res.success) {
    showToast(editingId ? 'Transaction updated!' : 'Transaction added!', 'success');
    closeModal();
    loadTransactions();
    // Refresh dashboard if it was loaded
    loadDashboard();
  } else {
    showToast(res.message, 'error');
  }
}
window.submitTxForm = submitTxForm;

/* ── Filters ───────────────────────────────────────── */
function initTransactionFilters() {
  if (filtersInitialized) return;
  filtersInitialized = true;

  const applyFilters = () => {
    txFilters = {};
    const s  = document.getElementById('filterSearch')?.value.trim();
    const c  = document.getElementById('filterCategory')?.value;
    const t  = document.getElementById('filterType')?.value;
    const s1 = document.getElementById('filterStart')?.value;
    const s2 = document.getElementById('filterEnd')?.value;
    if (s)  txFilters.search    = s;
    if (c)  txFilters.category  = c;
    if (t)  txFilters.type      = t;
    if (s1) txFilters.startDate = s1;
    if (s2) txFilters.endDate   = s2;
    loadTransactions();
  };

  document.getElementById('filterSearch')?.addEventListener('input', debounce(applyFilters, 420));
  document.getElementById('filterCategory')?.addEventListener('change', applyFilters);
  document.getElementById('filterType')?.addEventListener('change', applyFilters);
  document.getElementById('filterStart')?.addEventListener('change', applyFilters);
  document.getElementById('filterEnd')?.addEventListener('change', applyFilters);
  document.getElementById('clearFiltersBtn')?.addEventListener('click', () => {
    ['filterSearch','filterCategory','filterType','filterStart','filterEnd']
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    txFilters = {};
    loadTransactions();
  });
}
window.initTransactionFilters = initTransactionFilters;
window.loadTransactions        = loadTransactions;

/* ── Keyboard: close modal on Escape ───────────────── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === 'Enter' && document.getElementById('txModal')?.classList.contains('open')) {
    submitTxForm();
  }
});
