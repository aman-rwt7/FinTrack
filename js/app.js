/* ── Theme ─────────────────────────────────────────── */
const theme = {
  current: localStorage.getItem('theme') || 'light',
  apply() {
    document.documentElement.setAttribute('data-theme', this.current);
    const btn = document.getElementById('themeBtn');
    if (btn) btn.textContent = this.current === 'dark' ? '☀️' : '🌙';
    // Rebuild charts on theme switch
    if (window._barChart) { window._barChart.destroy(); window._barChart = null; }
    if (window._pieChart) { window._pieChart.destroy(); window._pieChart = null; }
    if (window._aPie)     { window._aPie.destroy();     window._aPie = null; }
    if (window._aBar)     { window._aBar.destroy();     window._aBar = null; }
  },
  toggle() {
    this.current = this.current === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', this.current);
    this.apply();
    // Re-render current page charts
    const active = document.querySelector('.page.active')?.id;
    if (active === 'page-dashboard')   window.loadDashboard?.();
    if (active === 'page-analytics')   window.loadAnalytics?.();
  }
};

/* ── Toast ─────────────────────────────────────────── */
function showToast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => {
    el.style.animation = 'toastOut 0.3s forwards';
    setTimeout(() => el.remove(), 300);
  }, 3500);
}
window.showToast = showToast;

/* ── Currency Formatter ────────────────────────────── */
function formatMoney(n = 0) {
  return '₹' + Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}
window.formatMoney = formatMoney;

/* ── Category Icons/Colors ─────────────────────────── */
const CATEGORY_ICONS = {
  Food: '🍔', Travel: '✈️', Shopping: '🛍️', Bills: '💡',
  Entertainment: '🎬', Health: '💊', Education: '📚',
  Salary: '💼', Investment: '📈', Other: '💰'
};
const CATEGORY_COLORS = [
  '#ff5c3a','#3a7bff','#1db97c','#f5a623',
  '#9b59b6','#e74c3c','#16a085','#2980b9','#d35400','#7f8c8d'
];
window.CATEGORY_ICONS = CATEGORY_ICONS;
window.CATEGORY_COLORS = CATEGORY_COLORS;

/* ── Navigation ────────────────────────────────────── */
function navigate(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const page = document.getElementById(`page-${pageId}`);
  if (page) page.classList.add('active');
  document.querySelectorAll(`[data-page="${pageId}"]`).forEach(n => n.classList.add('active'));
  // Close mobile sidebar
  document.getElementById('sidebar')?.classList.remove('open');
  // Load page data
  if (pageId === 'dashboard')    window.loadDashboard?.();
  if (pageId === 'transactions') { window.loadTransactions?.(); window.initTransactionFilters?.(); }
  if (pageId === 'analytics')    window.loadAnalytics?.();
  if (pageId === 'budget')       window.loadBudget?.();
}
window.navigate = navigate;

/* ── Auth Guard ────────────────────────────────────── */
function checkAuth() {
  const token = api.getToken();
  const user  = api.getUser();
  if (!token || !user) { window.location.href = 'auth.html'; return false; }
  document.getElementById('sidebarUserName').textContent    = user.name;
  document.getElementById('sidebarUserEmail').textContent   = user.email;
  document.getElementById('userAvatarInitial').textContent  = user.name[0].toUpperCase();
  return true;
}

function logout() {
  localStorage.clear();
  window.location.href = 'auth.html';
}
window.logout = logout;

/* ── Debounce helper ───────────────────────────────── */
function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
window.debounce = debounce;

/* ── Init ──────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  if (!checkAuth()) return;
  theme.apply();
  navigate('dashboard');

  document.getElementById('themeBtn')?.addEventListener('click', () => theme.toggle());
  document.getElementById('logoutBtn')?.addEventListener('click', logout);
  document.getElementById('hamburger')?.addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
});
