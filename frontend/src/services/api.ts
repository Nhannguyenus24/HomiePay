// Minimal fetch-based API client — no axios, so it adds ~0 KB of vendor weight.
// It keeps the small slice of the axios surface the app actually uses:
//   - methods return { data }
//   - a non-2xx response throws an error with `.response = { status, data }`
//   - the JWT from localStorage is attached automatically.

// Same-origin by default: the Go binary serves both the SPA and the API, so a
// relative "/api" needs no host and no CORS. Override with VITE_API_BASE_URL at
// build time if the API is hosted separately. In dev, Vite proxies /api -> :8080.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

type ApiResponse<T = any> = { data: T; status: number };

async function request<T = any>(method: string, url: string, body?: unknown): Promise<ApiResponse<T>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const token = localStorage.getItem('token');
    if (token) headers['Authorization'] = `Bearer ${token}`;
  } catch {
    // ignore (e.g. localStorage unavailable)
  }

  const res = await fetch(`${API_BASE_URL}${url}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  // Parse JSON when present; fall back to raw text (some endpoints reply plain).
  const raw = await res.text();
  let data: any = undefined;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  if (!res.ok) {
    const error = new Error(`Request failed with status ${res.status}`) as Error & {
      response?: { status: number; data: any };
    };
    error.response = { status: res.status, data };
    throw error;
  }

  return { data, status: res.status };
}

const api = {
  get: <T = any>(url: string) => request<T>('GET', url),
  post: <T = any>(url: string, body?: unknown) => request<T>('POST', url, body),
  put: <T = any>(url: string, body?: unknown) => request<T>('PUT', url, body),
  delete: <T = any>(url: string) => request<T>('DELETE', url),
};

export const userService = {
  getUsers: () => api.get('/users'),
  getUser: (id: string | number) => api.get(`/users/${id}`),
  createUser: (data: any) => api.post('/users', data),
  updateUser: (id: string | number, data: any) => api.put(`/users/${id}`, data),
  getGlobalSettlement: (userId: number) => api.get(`/users/${userId}/settlement`),
};

export const groupService = {
  getGroups: () => api.get('/groups'),
  createGroup: (data: any) => api.post('/groups', data),
  getMembers: (groupId: string) => api.get(`/groups/${groupId}/members`),
  addMember: (groupId: string, userId: number) => api.post(`/groups/${groupId}/members`, { user_id: userId }),
  addVirtualMember: (groupId: string, data: any) => api.post(`/groups/${groupId}/virtual-members`, data),
  removeMember: (groupId: string, userId: number) => api.delete(`/groups/${groupId}/members/${userId}`),
  getExpenses: (groupId: string) => api.get(`/groups/${groupId}/expenses`),
  getExpense: (groupId: string, expenseId: number) => api.get(`/groups/${groupId}/expenses/${expenseId}`),
  createExpense: (groupId: string, data: any) => api.post(`/groups/${groupId}/expenses`, data),
  updateExpense: (groupId: string, expenseId: number, data: any) => api.put(`/groups/${groupId}/expenses/${expenseId}`, data),
  deleteExpense: (groupId: string, expenseId: number) => api.delete(`/groups/${groupId}/expenses/${expenseId}`),
  getSettlement: (groupId: string) => api.get(`/groups/${groupId}/settlement`),
  getRankings: (groupId: string) => api.get(`/groups/${groupId}/rankings`),
  getAnalytics: (groupId: string) => api.get(`/groups/${groupId}/analytics`),
  exportExpenses: (groupId: string) => `${API_BASE_URL}/groups/${groupId}/expenses/export`,
};

export const paymentService = {
  getPayments: (groupId: string) => api.get(`/groups/${groupId}/payments`),
  createPayment: (groupId: string, data: any) => api.post(`/groups/${groupId}/payments`, data),
  approvePayment: (groupId: string, paymentId: number) => api.post(`/groups/${groupId}/payments/${paymentId}/approve`),
  disputePayment: (groupId: string, paymentId: number) => api.post(`/groups/${groupId}/payments/${paymentId}/dispute`),
};

export const reminderService = {
  getConfig: (groupId: string) => api.get(`/groups/${groupId}/reminders/config`),
  updateConfig: (groupId: string, data: any) => api.put(`/groups/${groupId}/reminders/config`, data),
  trigger: (groupId: string) => api.post(`/groups/${groupId}/reminders/trigger`),
};

export default api;
