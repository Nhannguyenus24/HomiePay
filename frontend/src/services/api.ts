import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT from localStorage to outgoing requests
api.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (e) {
    // ignore
  }
  return config;
});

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
