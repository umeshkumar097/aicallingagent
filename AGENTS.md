# Aiclex Business OS - Agent Guide

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Next.js    │────▶│   NestJS    │────▶│  PostgreSQL │
│   (Web)     │     │   (API)     │     │  (Database) │
│   :3000     │     │   :4000     │     │   :5432     │
└─────────────┘     └─────────────┘     └─────────────┘
                            │
                            ▼
                      ┌─────────────┐
                      │    Redis    │
                      │   :6379     │
                      └─────────────┘
```

## Tech Stack

- **Frontend**: Next.js 15 + React 19 + TypeScript + TailwindCSS
- **Backend**: NestJS 10 + Prisma + TypeScript
- **Database**: PostgreSQL 16
- **Cache**: Redis 7
- **AI**: Google Gemini 2.5 Flash (LLM)
- **Voice**: Sarvam AI (STT/TTS)
- **Calls**: Plivo (Inbound/Outbound)
- **Storage**: Cloudflare R2 (optional)

## Local Development

### Prerequisites
- Node.js 20+
- pnpm 9+
- PostgreSQL (local or Docker)
- Redis (local or Docker)

### Quick Start

```bash
# Install dependencies
pnpm install

# Start DB + Redis
docker-compose -f docker/docker-compose.dev.yml up -d

# Generate Prisma client
cd packages/database && npx prisma generate && cd ../..

# Run migrations
npx prisma migrate dev

# Start dev servers
pnpm dev
```

### Environment Variables

Create `.env` in project root and `apps/api/.env`:

```env
# Required
DATABASE_URL=postgresql://aiclex@localhost:5432/aiclex
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-key
GEMINI_API_KEY=AIza...
SARVAM_API_KEY=...
PLIVO_AUTH_ID=...
PLIVO_AUTH_TOKEN=...
PLIVO_PHONE_NUMBER=+918031339388

# Optional
DEEPGRAM_API_KEY=...
API_URL=http://localhost:4000
FRONTEND_URL=http://localhost:3000
```

## Deployment

### Docker (Local/Server)

```bash
# Build images
DOCKER_BUILDKIT=1 docker build -f docker/Dockerfile.api -t aiclex-api .
DOCKER_BUILDKIT=1 docker build -f docker/Dockerfile.web -t aiclex-web .

# Run with docker-compose
docker-compose -f docker/docker-compose.yml up -d
```

### Azure (Production)

See [AZURE_DEPLOYMENT.md](docs/AZURE_DEPLOYMENT.md) for full guide.

**Quick deploy script:**
```bash
# One-command deployment
chmod +x deploy-azure.sh
./deploy-azure.sh aiclex-rg centralindia
```

**Required Azure Resources:**
- Azure Container Apps (API + Web)
- Azure Database for PostgreSQL (Flexible Server)
- Azure Cache for Redis
- Azure Container Registry

**GitHub Actions CI/CD:**
```bash
# Setup secrets
chmod +x scripts/setup-github-secrets.sh
./scripts/setup-github-secrets.sh
```

## API Endpoints

### Auth
- `POST /api/v1/auth/dev-login` - Dev login (no OTP needed)
- `POST /api/v1/auth/send-otp`
- `POST /api/v1/auth/verify-otp`

### Leads
- `GET /api/v1/leads` - List leads (paginated)
- `POST /api/v1/leads` - Create lead
- `PATCH /api/v1/leads/:id` - Update lead
- `POST /api/v1/leads/import` - CSV import

### Calls
- `POST /api/v1/calls/initiate` - Initiate call (via leadId)
- `POST /api/v1/calls/single` - Single number call
- `POST /api/v1/calls/csv` - CSV bulk calls
- `POST /api/v1/calls/webhook` - Public webhook trigger
- `GET /api/v1/calls` - Call logs

### Agents
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/agents/:id` - Get agent

## Database Schema

### Key Models
- **Organization** - Multi-tenant root
- **User** - Team members
- **Lead** - CRM contacts
- **Call** - Call records (inbound/outbound)
- **Agent** - AI agent configuration
- **Campaign** - Bulk calling campaigns

### Prisma Commands
```bash
# Generate client
npx prisma generate

# Create migration
npx prisma migrate dev --name add_feature

# Deploy migration (production)
npx prisma migrate deploy

# Studio (GUI)
npx prisma studio
```

## Call Flow (Plivo)

### Inbound
1. Call comes to Plivo number
2. Plivo hits `/webhooks/plivo/answer`
3. Server returns XML with `<Speak>` (greeting)
4. User speaks → `<Record>` captures audio
5. Audio sent to Sarvam STT → Transcript
6. Transcript sent to Gemini → AI Response
7. Response sent to Sarvam TTS → Audio
8. `<Play>` plays audio → Repeat step 4

### Outbound
1. API call to `/calls/initiate` or `/calls/single`
2. Server creates Call record (status: QUEUED)
3. Plivo API initiates call to number
4. Call status updates: QUEUED → RINGING → IN_PROGRESS
5. Plivo hits answer URL → Same flow as inbound
6. On hangup, status: COMPLETED/FAILED

## Environment Setup

### Dev Mode
- Local PostgreSQL + Redis
- ngrok for Plivo webhooks
- No Docker needed for dev

### Production
- Azure Container Apps / VPS
- Azure PostgreSQL + Redis
- Public domain with SSL
- Plivo webhook URL pointing to API domain

## Debugging

### API Logs
```bash
# Local
pnpm --filter @aiclex/api dev

# Docker
docker logs aiclex-api

# Azure
az containerapp logs show --resource-group aiclex-rg --name aiclex-api --follow
```

### Database
```bash
# Local
psql -U aiclex -d aiclex

# Azure
psql "host=aiclex-postgres.postgres.database.azure.com port=5432 dbname=aiclex user=aiclexadmin sslmode=require"
```

## Important Notes

1. **Plivo webhooks require public URL** - Use ngrok in dev
2. **Database migrations must run before app starts** - Prisma migrate deploy
3. **Redis required for BullMQ queues** - Campaign processing
4. **Sarvam API key required for Indian language STT/TTS**
5. **Gemini API key required for AI responses**
6. **JWT_SECRET must be strong and consistent across deployments**

## Cost Optimization

- Use Azure Burstable DB tier for low traffic
- Container Apps scale to 0 when not in use
- Use Cloudflare R2 instead of S3 (cheaper egress)
- Plivo charges per minute for calls

## Support

- [Plivo Docs](https://www.plivo.com/docs/)
- [Sarvam AI Docs](https://docs.sarvam.ai/)
- [Gemini API Docs](https://ai.google.dev/)
- [Prisma Docs](https://www.prisma.io/docs/)
