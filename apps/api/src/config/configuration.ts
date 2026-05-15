export default () => ({
  port: parseInt(process.env.PORT || '4000', 10),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
  apiUrl: process.env.API_URL || `http://localhost:${parseInt(process.env.PORT || '4000', 10)}`,
  jwt: {
    secret: process.env.JWT_SECRET || 'super-secret-jwt-key',
    expiration: process.env.JWT_EXPIRATION || '7d',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10) || 6379,
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  database: {
    url: process.env.DATABASE_URL,
  },
  deepgram: {
    apiKey: process.env.DEEPGRAM_API_KEY,
  },
  azureStt: {
    key: process.env.AZURE_STT_KEY,
    key2: process.env.AZURE_STT_KEY2,
    region: process.env.AZURE_STT_REGION || 'centralindia',
    endpoint: process.env.AZURE_STT_ENDPOINT,
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || 'gpt-4o',
  },
  elevenlabs: {
    apiKey: process.env.ELEVENLABS_API_KEY,
    voiceId: process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM',
  },
  sarvam: {
    apiKey: process.env.SARVAM_API_KEY,
    ttsVoice: process.env.SARVAM_TTS_VOICE || 'shubh',
    ttsModel: process.env.SARVAM_TTS_MODEL || 'bulbul:v3',
    sttModel: process.env.SARVAM_STT_MODEL || 'saaras:v3',
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID,
    authToken: process.env.TWILIO_AUTH_TOKEN,
    phoneNumber: process.env.TWILIO_PHONE_NUMBER,
  },
  exotel: {
    apiKey: process.env.EXOTEL_API_KEY,
    apiToken: process.env.EXOTEL_API_TOKEN,
    sid: process.env.EXOTEL_SID,
  },
  knowlarity: {
    apiKey: process.env.KNOWLARITY_API_KEY,
    apiSecret: process.env.KNOWLARITY_API_SECRET,
    number: process.env.KNOWLARITY_NUMBER,
  },
  defaultCallProvider: process.env.DEFAULT_CALL_PROVIDER || 'twilio',
  whatsapp: {
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
    apiKey: process.env.WHATSAPP_API_KEY,
    webhookVerifyToken: process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || 'aiclex_verify_2024',
  },
  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  },
  plivo: {
    authId: process.env.PLIVO_AUTH_ID,
    authToken: process.env.PLIVO_AUTH_TOKEN,
    phoneNumber: process.env.PLIVO_PHONE_NUMBER,
    markupPct: parseFloat(process.env.PLIVO_MARKUP_PCT || '20'),
  },
  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  },
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  },
  storage: {
    r2: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      bucketName: process.env.R2_BUCKET_NAME || 'aiclex-uploads',
      endpoint: process.env.R2_ENDPOINT,
      publicUrl: process.env.R2_PUBLIC_URL,
    },
    s3: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      region: process.env.AWS_REGION || 'ap-south-1',
      bucket: process.env.AWS_S3_BUCKET,
    },
  },
  webhooks: {
    facebookVerifyToken: process.env.FACEBOOK_LEADS_VERIFY_TOKEN,
    googleFormsSecret: process.env.GOOGLE_FORMS_WEBHOOK_SECRET,
  },
});
