export interface User {
  id: string;
  email?: string;
  phone?: string;
  name?: string;
  avatarUrl?: string;
  role: 'ADMIN' | 'MANAGER' | 'AGENT' | 'SUPPORT';
  isActive: boolean;
  organizationId: string;
  teamId?: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  firstName: string;
  lastName?: string;
  phone: string;
  email?: string;
  company?: string;
  city?: string;
  state?: string;
  source: string;
  stage: string;
  score: number;
  notes?: string;
  tags: string[];
  assignedToId?: string;
  assignedTo?: User;
  createdById?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Call {
  id: string;
  direction: string;
  status: string;
  duration: number;
  toNumber: string;
  fromNumber: string;
  recordingUrl?: string;
  transcript?: string;
  aiSummary?: string;
  sentimentScore?: number;
  sentimentLabel?: string;
  leadScore?: number;
  leadId: string;
  userId?: string;
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
}

export interface Conversation {
  id: string;
  waConvId?: string;
  unread: number;
  lastMessageAt?: string;
  leadId: string;
  lead: Lead;
  messages: Message[];
}

export interface Message {
  id: string;
  waMessageId?: string;
  direction: 'INBOUND' | 'OUTBOUND';
  type: string;
  content?: string;
  mediaUrl?: string;
  createdAt: string;
}

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  isActive: boolean;
  triggerType: string;
  triggerConfig?: any;
  actions: any[];
  executionCount: number;
  lastExecutedAt?: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  type: string;
  status: string;
  scheduledAt?: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  planType: string;
  status: string;
  currentPeriodEnd?: string;
  aiMinutesUsed: number;
  aiMinutesLimit: number;
  whatsappMessagesUsed: number;
  whatsappMessagesLimit: number;
  teamMembersUsed: number;
  teamMembersLimit: number;
  leadsLimit: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
  currency: string;
  status: string;
  paidAt?: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  role: string;
  avatarUrl?: string;
  isActive: boolean;
  teamId?: string;
}

export interface Agent {
  id: string;
  name: string;
  description?: string;
  systemPrompt: string;
  voiceId?: string;
  voiceGender?: string;
  ttsProvider: string;
  sttProvider: string;
  callProvider: string;
  fromNumber?: string;
  language: string;
  temperature: number;
  maxDuration: number;
  isActive: boolean;
  webhookUrl?: string;
  webhookHeaders?: Record<string, string>;
  tone?: string;
  backgroundNoise?: boolean;
  createdAt: string;
  updatedAt: string;
  organizationId: string;
}

export interface KycDocument {
  id: string;
  businessName: string;
  businessType: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstin?: string;
  pan?: string;
  documentUrl?: string;
  businessDocumentUrl?: string;
  status: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  notes?: string;
  submittedAt: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface PhoneNumber {
  id: string;
  number: string;
  country: string;
  provider: string;
  providerId?: string;
  monthlyCost: number;
  setupFee: number;
  minuteCost: number;
  markupPct: number;
  capabilities?: { sms: boolean; voice: boolean; mms?: boolean };
  webhookUrl?: string;
  status: 'ACTIVE' | 'RELEASED' | 'PENDING';
  purchasedAt: string;
  renewsAt?: string;
  releasedAt?: string;
  assignedAgentId?: string;
  assignedAgent?: { id: string; name: string };
  organizationId: string;
}

export interface NumberSearchResult {
  number: string;
  countryCode: string;
  region: string;
  monthlyCost: number;
  setupFee: number;
  capabilities: { sms: boolean; voice: boolean; mms: boolean };
  stock: number;
  provider: string;
  gstRate: number;
  priceWithGst: number;
  priceBreakdown: {
    base: number;
    markup: number;
    gst: number;
    total: number;
  };
}

export interface Wallet {
  balance: number;
  currency: string;
  autoRenew: boolean;
}

export interface WalletTransaction {
  id: string;
  amount: number;
  type: 'CREDIT' | 'DEBIT';
  description?: string;
  paymentMethod?: string;
  status: string;
  createdAt: string;
}

export interface AnalyticsData {
  totalLeads: number;
  newLeadsThisMonth: number;
  callsCompleted: number;
  callConversionRate: number;
  whatsappMessages: number;
  whatsappResponseRate: number;
  revenueGenerated: number;
  teamPerformance: { userId: string; name: string; leads: number; calls: number; conversions: number }[];
  leadFunnel: { stage: string; count: number }[];
  dailyCalls: { date: string; count: number }[];
  campaignROI: { campaignId: string; name: string; roi: number }[];
}
