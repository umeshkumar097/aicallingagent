export const LEAD_STAGES = {
  NEW_LEAD: { label: 'New Lead', color: '#6366f1', order: 0 },
  HOT_LEAD: { label: 'Hot Lead', color: '#ef4444', order: 1 },
  INTERESTED: { label: 'Interested', color: '#f59e0b', order: 2 },
  FOLLOW_UP: { label: 'Follow-up', color: '#3b82f6', order: 3 },
  APPOINTMENT_BOOKED: { label: 'Appointment Booked', color: '#10b981', order: 4 },
  CLOSED: { label: 'Closed', color: '#22c55e', order: 5 },
  LOST: { label: 'Lost', color: '#6b7280', order: 6 },
} as const;

export const LEAD_SOURCES = [
  { value: 'MANUAL', label: 'Manual Entry' },
  { value: 'CSV_IMPORT', label: 'CSV Import' },
  { value: 'FACEBOOK_ADS', label: 'Facebook Ads' },
  { value: 'GOOGLE_FORM', label: 'Google Form' },
  { value: 'LANDING_PAGE', label: 'Landing Page' },
  { value: 'WHATSAPP', label: 'WhatsApp' },
  { value: 'AI_CALL', label: 'AI Call' },
  { value: 'REFERRAL', label: 'Referral' },
  { value: 'WEBSITE', label: 'Website' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const USER_ROLES = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'MANAGER', label: 'Manager' },
  { value: 'AGENT', label: 'Sales Agent' },
  { value: 'SUPPORT', label: 'Support' },
] as const;

export const CALL_STATUS_LABELS: Record<string, string> = {
  QUEUED: 'Queued',
  RINGING: 'Ringing',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  BUSY: 'Busy',
  NO_ANSWER: 'No Answer',
  CANCELLED: 'Cancelled',
};

export const INDIAN_LANGUAGES = [
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hinglish', label: 'Hinglish', nativeLabel: 'हिंग्लिश' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ' },
] as const;

export const PLAN_LIMITS = {
  STARTER: {
    aiMinutes: 100,
    whatsappMessages: 1000,
    teamMembers: 5,
    leads: 500,
    price: 999,
  },
  GROWTH: {
    aiMinutes: 500,
    whatsappMessages: 5000,
    teamMembers: 15,
    leads: 5000,
    price: 2999,
  },
  ENTERPRISE: {
    aiMinutes: 5000,
    whatsappMessages: 50000,
    teamMembers: 100,
    leads: 100000,
    price: 9999,
  },
} as const;

export const WORKFLOW_TRIGGER_LABELS: Record<string, string> = {
  NEW_LEAD: 'New Lead Created',
  FORM_FILLED: 'Form Submitted',
  WHATSAPP_RECEIVED: 'WhatsApp Message Received',
  CALL_COMPLETED: 'Call Completed',
  LEAD_STAGE_CHANGED: 'Lead Stage Changed',
  SCHEDULED: 'Scheduled (Time-based)',
};

export const WORKFLOW_ACTION_LABELS: Record<string, string> = {
  SEND_WHATSAPP: 'Send WhatsApp Message',
  TRIGGER_AI_CALL: 'Trigger AI Call',
  ASSIGN_TEAM_MEMBER: 'Assign to Team Member',
  CREATE_TASK: 'Create Task',
  SEND_EMAIL: 'Send Email',
  MOVE_LEAD_STAGE: 'Move Lead Stage',
  ADD_LABEL: 'Add Label',
  NOTIFY_MANAGER: 'Notify Manager',
  WEBHOOK: 'Webhook Call',
};

export const API_ROUTES = {
  AUTH: {
    SEND_OTP: '/auth/send-otp',
    VERIFY_OTP: '/auth/verify-otp',
    GOOGLE: '/auth/google',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  LEADS: {
    BASE: '/leads',
    IMPORT: '/leads/import',
    STAGES: '/leads/stages',
    LABELS: '/leads/labels',
    ACTIVITIES: '/leads/activities',
    FOLLOW_UPS: '/leads/follow-ups',
  },
  CALLS: {
    BASE: '/calls',
    INITIATE: '/calls/initiate',
    BULK: '/calls/bulk',
    TRANSCRIPT: '/calls/transcript',
    RECORDING: '/calls/recording',
  },
  WHATSAPP: {
    BASE: '/whatsapp',
    INBOX: '/whatsapp/inbox',
    SEND: '/whatsapp/send',
    TEMPLATES: '/whatsapp/templates',
    WEBHOOK: '/whatsapp/webhook',
  },
  WORKFLOWS: {
    BASE: '/workflows',
    EXECUTE: '/workflows/execute',
    LOGS: '/workflows/logs',
  },
  CAMPAIGNS: {
    BASE: '/campaigns',
    LEADS: '/campaigns/leads',
  },
  ANALYTICS: {
    BASE: '/analytics',
    DASHBOARD: '/analytics/dashboard',
    LEADS: '/analytics/leads',
    CALLS: '/analytics/calls',
    WHATSAPP: '/analytics/whatsapp',
    TEAM: '/analytics/team',
    REVENUE: '/analytics/revenue',
  },
  BILLING: {
    BASE: '/billing',
    PLANS: '/billing/plans',
    SUBSCRIPTION: '/billing/subscription',
    INVOICES: '/billing/invoices',
    RAZORPAY_ORDER: '/billing/razorpay-order',
    RAZORPAY_WEBHOOK: '/billing/razorpay-webhook',
  },
  TEAM: {
    BASE: '/team',
    MEMBERS: '/team/members',
    INVITE: '/team/invite',
    ROLES: '/team/roles',
  },
  ADMIN: {
    USERS: '/admin/users',
    SUBSCRIPTIONS: '/admin/subscriptions',
    REVENUE: '/admin/revenue',
    USAGE: '/admin/usage',
    API_KEYS: '/admin/api-keys',
    LOGS: '/admin/logs',
    SETTINGS: '/admin/settings',
  },
  INTEGRATIONS: {
    BASE: '/integrations',
    FACEBOOK: '/integrations/facebook',
    GOOGLE_FORMS: '/integrations/google-forms',
    STATUS: '/integrations/status',
  },
} as const;
