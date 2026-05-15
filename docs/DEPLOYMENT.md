# Aiclex Business OS - Deployment Guide

## Prerequisites

- Ubuntu 22.04 LTS or later
- Node.js 20+
- pnpm 9+
- Docker & Docker Compose (optional)
- PostgreSQL 16
- Redis 7
- Nginx
- Cloudflare account (recommended for DNS + CDN)
- Domain name (e.g., aiclex.in)

## Quick Deployment (Docker)

```bash
# Clone the repository
git clone https://github.com/yourorg/aiclex-business-os.git
cd aiclex-business-os

# Copy environment variables
cp .env.example .env
# Edit .env with your production credentials

# Start all services
docker compose -f docker/docker-compose.yml up -d

# Run database migrations
docker exec aiclex-api npx prisma migrate deploy

# Verify
curl http://localhost:3000
curl http://localhost:4000/api/v1/auth/me
```

## Manual Deployment

### 1. Install Dependencies

```bash
npm install -g pnpm@9 pm2
pnpm install
```

### 2. Setup Database

```bash
# Create PostgreSQL database
createdb aiclex

# Run migrations
pnpm db:migrate

# Generate Prisma client
pnpm db:generate
```

### 3. Configure Environment

```bash
cp .env.example .env
vim .env  # Add all required values
```

### 4. Build

```bash
pnpm build
```

### 5. Start with PM2

```bash
# Start API
pm2 start dist/main.js --name aiclex-api -i max

# Start Web
cd apps/web && pm2 start node_modules/.bin/next --name aiclex-web -- start

# Save PM2 configuration
pm2 save
pm2 startup
```

### 6. Configure Nginx

```bash
sudo cp docker/nginx.conf /etc/nginx/sites-available/aiclex.in
sudo ln -s /etc/nginx/sites-available/aiclex.in /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 7. SSL Certificate

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d aiclex.in -d www.aiclex.in
```

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| DATABASE_URL | Yes | PostgreSQL connection string |
| REDIS_URL | Yes | Redis connection string |
| JWT_SECRET | Yes | JWT signing secret |
| OPENAI_API_KEY | Yes | OpenAI API key for AI agent |
| DEEPGRAM_API_KEY | Yes | Deepgram API key for speech-to-text |
| ELEVENLABS_API_KEY | Yes | ElevenLabs API key for text-to-speech |
| TWILIO_ACCOUNT_SID | No | Twilio account (calling provider) |
| WHATSAPP_PHONE_NUMBER_ID | Yes | Meta WhatsApp Cloud API number |
| RAZORPAY_KEY_ID | Yes | Razorpay payment gateway |
| RAZORPAY_KEY_SECRET | Yes | Razorpay secret key |

## Production Checklist

- [ ] Strong JWT_SECRET (32+ characters)
- [ ] PostgreSQL running with proper backups
- [ ] Redis configured with password
- [ ] SSL certificates installed
- [ ] Cloudflare proxy enabled
- [ ] Rate limiting configured
- [ ] Monitoring setup (PM2 + Sentry)
- [ ] Database backups scheduled (cron)
- [ ] Log rotation configured
- [ ] Firewall rules applied (UFW)
- [ ] Fail2ban installed for SSH

## Monitoring

```bash
# PM2 monitoring
pm2 monit
pm2 logs aiclex-api
pm2 logs aiclex-web

# System monitoring
htop
journalctl -u nginx -f

# API health check
curl https://aiclex.in/health
```

## Backups

```bash
# Database backup
pg_dump aiclex > backup_$(date +%Y%m%d).sql

# Restore
psql aiclex < backup_20240101.sql
```

## Scaling

For higher traffic:
- Use Kubernetes instead of Docker Compose
- Configure PostgreSQL read replicas
- Use Redis Cluster
- Enable CDN caching on Cloudflare
- Horizontally scale API with PM2 cluster mode
