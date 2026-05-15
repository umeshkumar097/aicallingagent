import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

let token: string | null = null;

export function setAuthToken(newToken: string | null) {
  token = newToken;
  if (typeof window !== 'undefined') {
    if (newToken) {
      localStorage.setItem('aiclex_token', newToken);
    } else {
      localStorage.removeItem('aiclex_token');
    }
  }
}

export function getAuthToken(): string | null {
  if (token) return token;
  if (typeof window !== 'undefined') {
    token = localStorage.getItem('aiclex_token');
  }
  return token;
}

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const t = getAuthToken();
  if (t) {
    config.headers.Authorization = `Bearer ${t}`;
  }
  return config;
});

const PUBLIC_ROUTES = ['/auth/login', '/auth/register', '/auth/send-otp', '/auth/verify-otp', '/auth/google'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const url = error.config?.url || '';
      const isPublicRoute = PUBLIC_ROUTES.some((route) => url.startsWith(route));
      if (!isPublicRoute) {
        setAuthToken(null);
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export default api;

export async function sendOtp(phone: string) {
  const { data } = await api.post('/auth/send-otp', { phone });
  return data;
}

export async function verifyOtp(phone: string, otp: string) {
  const { data } = await api.post('/auth/verify-otp', { phone, otp });
  if (data.accessToken) {
    setAuthToken(data.accessToken);
  }
  return data;
}

export async function registerUser(payload: { email: string; password: string; phone: string; name?: string }) {
  const { data } = await api.post('/auth/register', payload);
  if (data.accessToken) {
    setAuthToken(data.accessToken);
  }
  return data;
}

export async function emailLogin(payload: { email: string; password: string }) {
  const { data } = await api.post('/auth/login', payload);
  if (data.accessToken) {
    setAuthToken(data.accessToken);
  }
  return data;
}

export async function googleLogin(token: string) {
  const { data } = await api.post('/auth/google', { token });
  if (data.data?.token) {
    setAuthToken(data.data.token);
  }
  return data;
}

export async function getMe() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function getLeads(params?: Record<string, any>) {
  const { data } = await api.get('/leads', { params });
  return data;
}

export async function getLead(id: string) {
  const { data } = await api.get(`/leads/${id}`);
  return data;
}

export async function createLead(leadData: Record<string, any>) {
  const { data } = await api.post('/leads', leadData);
  return data;
}

export async function updateLead(id: string, leadData: Record<string, any>) {
  const { data } = await api.patch(`/leads/${id}`, leadData);
  return data;
}

export async function deleteLead(id: string) {
  const { data } = await api.delete(`/leads/${id}`);
  return data;
}

export async function importLeads(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/leads/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function getLeadStages() {
  const { data } = await api.get('/leads/stages');
  return data;
}

export async function getCalls(params?: Record<string, any>) {
  const { data } = await api.get('/calls', { params });
  return data;
}

export async function initiateCall(leadId: string, language?: string, agentId?: string) {
  const { data } = await api.post('/calls/initiate', { leadId, language, agentId });
  return data;
}

export async function initiateSingleCall(phoneNumber: string, name?: string, language?: string, agentId?: string) {
  const { data } = await api.post('/calls/single', { phoneNumber, name, language, agentId });
  return data;
}

export async function initiateCsvBulkCall(phoneNumbers: string[], campaignName?: string, language?: string, agentId?: string) {
  const { data } = await api.post('/calls/csv', { phoneNumbers, campaignName, language, agentId });
  return data;
}

export async function getWhatsAppInbox() {
  const { data } = await api.get('/whatsapp/inbox');
  return data;
}

export async function sendWhatsAppMessage(payload: Record<string, any>) {
  const { data } = await api.post('/whatsapp/send', payload);
  return data;
}

export async function getWorkflows() {
  const { data } = await api.get('/workflows');
  return data;
}

export async function createWorkflow(workflowData: Record<string, any>) {
  const { data } = await api.post('/workflows', workflowData);
  return data;
}

export async function getAnalytics(type: string, params?: Record<string, any>) {
  const { data } = await api.get(`/analytics/${type}`, { params });
  return data;
}

export async function getCampaigns(params?: Record<string, any>) {
  const { data } = await api.get('/campaigns', { params });
  return data;
}

export async function createCampaign(payload: Record<string, any>) {
  const { data } = await api.post('/campaigns', payload);
  return data;
}

export async function getSubscription() {
  const { data } = await api.get('/billing/subscription');
  return data;
}

export async function getPlans() {
  const { data } = await api.get('/billing/plans');
  return data;
}

export async function getInvoices() {
  const { data } = await api.get('/billing/invoices');
  return data;
}

export async function getTeam() {
  const { data } = await api.get('/team/members');
  return data;
}

export async function getAdminUsers(params?: Record<string, any>) {
  const { data } = await api.get('/admin/users', { params });
  return data;
}

export async function updateUserRole(userId: string, role: string) {
  const { data } = await api.patch(`/admin/users/${userId}`, { role });
  return data;
}

export async function getAdminWallets(params?: Record<string, any>) {
  const { data } = await api.get('/admin/wallet', { params });
  return data;
}

export async function adminAddWalletFunds(organizationId: string, amount: number, note?: string) {
  const { data } = await api.post('/admin/wallet/add-funds', { organizationId, amount, note });
  return data;
}

export async function getAgents() {
  const { data } = await api.get('/agents');
  return data;
}

export async function getAgent(id: string) {
  const { data } = await api.get(`/agents/${id}`);
  return data;
}

export async function createAgent(agentData: Record<string, any>) {
  const { data } = await api.post('/agents', agentData);
  return data;
}

export async function updateAgent(id: string, agentData: Record<string, any>) {
  const { data } = await api.patch(`/agents/${id}`, agentData);
  return data;
}

export async function deleteAgent(id: string) {
  const { data } = await api.delete(`/agents/${id}`);
  return data;
}

export async function testAgent(id: string, message: string, conversation?: { role: string; content: string }[]) {
  const { data } = await api.post(`/agents/${id}/test`, { message, conversation });
  return data;
}

export async function getSarvamVoices() {
  const { data } = await api.get('/sarvam/voices');
  return (data.voices || []).map((v: any) => ({ value: v.name, label: v.label }));
}

// KYC
export async function getKycStatus() {
  const { data } = await api.get('/kyc');
  return data;
}

export async function submitKyc(payload: {
  businessName: string;
  businessType?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin?: string;
  pan?: string;
  documentUrl?: string;
  businessDocumentUrl?: string;
}) {
  const { data } = await api.post('/kyc', payload);
  return data;
}

export async function getKycHistory() {
  const { data } = await api.get('/kyc/history');
  return data;
}

// Phone Numbers
export async function getPhoneNumbers() {
  const { data } = await api.get('/phone-numbers');
  return data;
}

export async function searchPhoneNumbers(params?: {
  country?: string;
  pattern?: string;
  region?: string;
}) {
  const { data } = await api.get('/phone-numbers/search', { params });
  return data;
}

export async function purchasePhoneNumber(number: string, provider: string = 'plivo', paymentIntentId?: string) {
  const { data } = await api.post('/phone-numbers/purchase', { number, provider, paymentIntentId });
  return data;
}

export async function assignAgentToNumber(phoneNumberId: string, agentId: string) {
  const { data } = await api.post('/phone-numbers/assign-agent', { phoneNumberId, agentId });
  return data;
}

export async function releasePhoneNumber(id: string) {
  const { data } = await api.delete(`/phone-numbers/${id}`);
  return data;
}

export async function renewPhoneNumber(id: string) {
  const { data } = await api.post(`/phone-numbers/${id}/renew`);
  return data;
}

export async function createPhoneNumberPayment(number: string, provider: string = 'plivo') {
  const { data } = await api.post('/phone-numbers/create-payment', { number, provider });
  return data;
}

export async function getStripePublishableKey() {
  const { data } = await api.get('/phone-numbers/stripe-key');
  return data;
}

// Wallet
export async function getWallet() {
  const { data } = await api.get('/wallet');
  return data;
}

export async function createWalletTopup(amount: number) {
  const { data } = await api.post('/wallet/create-topup', { amount });
  return data;
}

export async function confirmWalletTopup(paymentIntentId: string) {
  const { data } = await api.post('/wallet/confirm-topup', { paymentIntentId });
  return data;
}

export async function getWalletTransactions() {
  const { data } = await api.get('/wallet/transactions');
  return data;
}

export async function setWalletAutoRenew(autoRenew: boolean) {
  const { data } = await api.post('/wallet/auto-renew', { autoRenew });
  return data;
}
