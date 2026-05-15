# Aiclex Business OS

> **India's AI Sales & WhatsApp Automation Platform**

A production-ready Indian SaaS platform for AI-powered calling and WhatsApp CRM automation, built for coaches, real estate companies, education institutes, clinics, agencies, and local businesses.

## 🚀 Features

### 🤖 AI Calling Agent
- Outbound calls in Hindi, Hinglish, English, Gujarati, Punjabi, Marathi
- Deepgram speech-to-text → OpenAI response → ElevenLabs text-to-speech
- Natural Indian tone, handles interruptions, qualifies leads
- Automatic CRM updates and WhatsApp follow-ups after calls
- Multiple provider support: Twilio, Exotel, Knowlarity

### 💬 WhatsApp-First CRM
- Shared team inbox with WhatsApp-style UI
- Bulk campaigns with message templates
- AI chatbot for auto-replies
- Missed call auto-messaging
- Real-time conversation management

### 📊 Lead Management
- Kanban board + Table view
- CSV import with Indian phone format support
- Lead scoring, labels, and custom fields
- Follow-up reminders and auto-assignment
- Source tracking (Facebook Ads, Google Forms, Landing Pages)

### ⚡ Workflow Automation
- Visual drag-and-drop workflow builder
- Triggers: New Lead, Form Filled, WhatsApp Received, Call Completed, Stage Change
- Actions: Send WhatsApp, Trigger AI Call, Assign Member, Create Task, Webhook

### 👥 Team Management
- Role-based access (Admin, Manager, Agent, Support)
- Team performance analytics
- Auto lead assignment (round-robin)
- Activity tracking

### 📈 Analytics
- Real-time dashboard with key metrics
- Lead funnel visualization
- Call analytics and sentiment analysis
- WhatsApp response analytics
- Team performance leaderboard
- Campaign ROI tracking

### 💰 Billing
- Razorpay integration with UPI support
- GST invoice generation
- Usage-based tracking (AI minutes, WhatsApp messages)
- Starter / Growth / Enterprise plans

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 15, TypeScript, Tailwind CSS, ShadCN UI, Framer Motion |
| **Backend** | NestJS, Node.js, REST API, WebSocket (Socket.IO) |
| **Database** | PostgreSQL, Prisma ORM |
| **AI** | OpenAI GPT-4o, Deepgram STT, ElevenLabs TTS |
| **Calling** | Twilio, Exotel, Knowlarity (adapter pattern) |
| **WhatsApp** | Meta WhatsApp Cloud API |
| **Payments** | Razorpay (UPI, Cards, Netbanking, GST invoices) |
| **Queue** | BullMQ + Redis |
| **Storage** | Cloudflare R2 / AWS S3 |
| **Deployment** | Docker, PM2, Nginx, Cloudflare |

## 📁 Project Structure

```
aiclex-business-os/
├── apps/
│   ├── web/                    # Next.js 15 Frontend
│   │   ├── src/app/            # App Router pages
│   │   ├── src/components/     # React components
│   │   ├── src/lib/            # Utilities & API client
│   │   └── src/store/          # Zustand state management
│   │
│   └── api/                    # NestJS Backend
│       ├── src/modules/        # Feature modules
│       ├── src/common/         # Guards, decorators, filters
│       └── src/prisma/         # Database service
│
├── packages/
│   ├── database/               # Prisma schema & client
│   ├── shared/                 # Shared constants & types
│   └── config/                 # Shared configs
│
├── docker/                     # Docker & deployment configs
└── docs/                       # Documentation
```

## 🚦 Getting Started

### Prerequisites
- Node.js 20+
- pnpm 9+
- PostgreSQL 16
- Redis 7

### Installation

```bash
# Clone the repository
git clone https://github.com/yourorg/aiclex-business-os.git
cd aiclex-business-os

# Install dependencies
pnpm install

# Setup environment variables
cp .env.example .env
# Edit .env with your configuration

# Setup database
pnpm db:generate
pnpm db:migrate

# Start development servers
pnpm dev
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **API**: http://localhost:4000/api/v1
- **API Docs**: http://localhost:4000/api/docs (if Swagger enabled)

### Docker Development

```bash
# Start PostgreSQL and Redis only
docker compose -f docker/docker-compose.dev.yml up -d

# Run migrations
pnpm db:migrate

# Start dev servers
pnpm dev
```

## 🌐 Indian Market Features

- **Indian Languages**: Hindi, Hinglish, Gujarati, Punjabi, Marathi, Tamil, Telugu, Bengali
- **Indian Phone Format**: +91 validation, STD code support
- **Indian Pricing**: INR currency, GST invoices, UPI payments
- **Indian Providers**: Exotel, Knowlarity, Razorpay, MSG91
- **Mobile-First**: Optimized for Indian mobile users
- **Low Bandwidth**: Fast loading on 4G/3G networks

## 🔒 Security

- OTP-based authentication (phone + Google)
- JWT with refresh tokens
- Rate limiting on auth endpoints
- Webhook signature verification
- Encrypted credential storage
- Role-based access control
- Audit logging
- SQL injection protection (Prisma)

## 📦 Deployment

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for complete deployment guide.

## 📄 License

MIT License - see LICENSE file.

## 🤝 Support

- **Email**: support@aiclex.in
- **Website**: https://aiclex.in
- **WhatsApp**: +91-XXXXXXXXXX
