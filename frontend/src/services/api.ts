import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const userService = {
  getUsers: () => api.get('/users'),
  createUser: (data: any) => api.post('/users', data),
};

export const groupService = {
  getGroups: () => api.get('/groups'),
  createGroup: (data: any) => api.post('/groups', data),
  getMembers: (groupId: string) => api.get(`/groups/${groupId}/members`),
  addMember: (groupId: string, userId: number) => api.post(`/groups/${groupId}/members`, { user_id: userId }),
  getExpenses: (groupId: string) => api.get(`/groups/${groupId}/expenses`),
  createExpense: (groupId: string, data: any) => api.post(`/groups/${groupId}/expenses`, data),
  getSettlement: (groupId: string) => api.get(`/groups/${groupId}/settlement`),
};

export const paymentService = {
  getPayments: (groupId: string) => api.get(`/groups/${groupId}/payments`),
  createPayment: (groupId: string, data: any) => api.post(`/groups/${groupId}/payments`, data),
  approvePayment: (groupId: string, paymentId: number) => api.post(`/groups/${groupId}/payments/${paymentId}/approve`),
  disputePayment: (groupId: string, paymentId: number) => api.post(`/groups/${groupId}/payments/${paymentId}/dispute`),
};

export default api;
