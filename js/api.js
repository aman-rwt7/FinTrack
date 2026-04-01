// ── API Configuration ────────────────────────────────
const API_BASE = 'http://localhost:5000/api';

const api = {
  getToken: () => localStorage.getItem('token'),
  getUser: () => JSON.parse(localStorage.getItem('user') || 'null'),

  headers() {
    const h = { 'Content-Type': 'application/json' };
    const t = this.getToken();
    if (t) h['Authorization'] = `Bearer ${t}`;
    return h;
  },

  async request(method, path, body) {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        method, headers: this.headers(),
        body: body ? JSON.stringify(body) : undefined
      });
      const data = await res.json();
      if (!data.success && res.status === 401) {
        // Auto-logout on 401
        localStorage.clear();
        window.location.reload();
      }
      return data;
    } catch (err) {
      return { success: false, message: 'Network error. Is the server running?' };
    }
  },

  get: (path) => api.request('GET', path),
  post: (path, body) => api.request('POST', path, body),
  put: (path, body) => api.request('PUT', path, body),
  delete: (path) => api.request('DELETE', path),

  // Auth
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),

  // Transactions
  getTransactions: (params = {}) => api.get('/transactions?' + new URLSearchParams(params)),
  createTransaction: (data) => api.post('/transactions', data),
  updateTransaction: (id, data) => api.put(`/transactions/${id}`, data),
  deleteTransaction: (id) => api.delete(`/transactions/${id}`),
  getSummary: () => api.get('/transactions/summary'),

  // Analytics
  getMonthly: (year) => api.get(`/analytics/monthly?year=${year}`),
  getCategoryBreakdown: (month, year) => api.get(`/analytics/category?month=${month}&year=${year}`),
  getTrends: () => api.get('/analytics/trends'),

  // Budget
  getBudgets: (month, year) => api.get(`/budget?month=${month}&year=${year}`),
  setBudget: (data) => api.post('/budget', data),
  deleteBudget: (id) => api.delete(`/budget/${id}`),
};

window.api = api;
