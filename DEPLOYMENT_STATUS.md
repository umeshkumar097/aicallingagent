# Aiclex Business OS - VPS Deployment Status

## Deployment Date: 2026-05-15
## Server: 20.33.60.25 (Ubuntu 24.04 LTS)

## ✅ Successfully Deployed Components

### 1. Docker Containers (All Running)
- **aiclex-api** (NestJS API) - Running on port 4000
- **aiclex-web** (Next.js Frontend) - Running on port 3000
- **aiclex-db** (PostgreSQL 16) - Running on port 5432
- **aiclex-redis** (Redis 7) - Running on port 6379

### 2. Nginx Reverse Proxy
- **aiclex.co.in** → localhost:3000 (Frontend)
- **app.aiclex.co.in** → localhost:4000 (API)

### 3. DNS Configuration
- ✅ aiclex.co.in → 20.33.60.25
- ✅ app.aiclex.co.in → 20.33.60.25

### 4. Database
- ✅ PostgreSQL 16 running
- ✅ Redis running
- ✅ Prisma migrations applied
- ✅ Database seeded

### 5. Environment Variables Configured
- ✅ API_URL, FRONTEND_URL
- ✅ JWT_SECRET
- ✅ GEMINI_API_KEY, GEMINI_MODEL
- ✅ SARVAM_API_KEY, DEEPGRAM_API_KEY
- ✅ PLIVO_AUTH_ID, PLIVO_AUTH_TOKEN, PLIVO_PHONE_NUMBER
- ✅ DATABASE_URL, REDIS_URL

## ⚠️ Pending: SSL Certificates

### Issue
SSL certificate generation failed due to IPv6 DNS record (AAAA record).

### Error
```
Detail: 2a02:4780:84::32: Invalid response from http://aiclex.co.in/.well-known/acme-challenge/...
```

### Solution Required
**You need to remove the IPv6 (AAAA) DNS record from your domain settings.**

#### Steps:
1. Login to your domain registrar (where you bought aiclex.co.in)
2. Go to DNS Management
3. Find and delete the AAAA record:
   - Type: AAAA
   - Name: @ (or aiclex.co.in)
   - Value: 2a02:4780:84::32
4. Also delete AAAA record for app.aiclex.co.in if exists
5. Wait 5-10 minutes for DNS propagation
6. Then run SSL setup:
```bash
ssh aiclex@20.33.60.25
sudo certbot --nginx -d aiclex.co.in -d app.aiclex.co.in --agree-tos --email admin@aiclex.co.in
```

## 🔗 Access URLs

### Without SSL (HTTP)
- Frontend: http://aiclex.co.in
- API: http://app.aiclex.co.in
- API Health: http://app.aiclex.co.in/api/v1/billing/plans

### With SSL (HTTPS) - After fixing DNS
- Frontend: https://aiclex.co.in
- API: https://app.aiclex.co.in

## 🛠️ Useful Commands

```bash
# SSH to server
ssh aiclex@20.33.60.25

# View container status
sudo docker compose -f /home/aiclex/aiclex/docker-compose.prod.yml ps

# View API logs
sudo docker logs aiclex-api -f

# View Web logs
sudo docker logs aiclex-web -f

# Restart containers
sudo docker compose -f /home/aiclex/aiclex/docker-compose.prod.yml restart

# Rebuild containers
sudo docker compose -f /home/aiclex/aiclex/docker-compose.prod.yml up -d --build

# Run database migrations
sudo docker exec -w /app/packages/database aiclex-api prisma migrate deploy

# Nginx reload
sudo nginx -t && sudo systemctl reload nginx

# SSL certificate status
sudo certbot certificates
```

## 🔐 Environment File Location
```
/home/aiclex/aiclex/.env
```

## 📁 Project Location
```
/home/aiclex/aiclex/
```

## 📊 Resource Usage
```bash
# Check Docker stats
sudo docker stats --no-stream

# Check disk usage
df -h

# Check memory
free -h
```

## 🚨 Troubleshooting

### If API is not responding:
```bash
sudo docker logs aiclex-api --tail 50
```

### If Web is not loading:
```bash
sudo docker logs aiclex-web --tail 50
```

### If database connection fails:
```bash
sudo docker exec aiclex-db pg_isready -U aiclex
```

### Reset everything:
```bash
cd /home/aiclex/aiclex
sudo docker compose -f docker-compose.prod.yml down
sudo docker compose -f docker-compose.prod.yml up -d
```

## 📝 Next Steps

1. **Remove IPv6 DNS records** from domain registrar
2. **Run Certbot** to get SSL certificates
3. **Update Plivo webhook URL** to use HTTPS:
   - https://app.aiclex.co.in/api/v1/webhooks/plivo/answer
4. **Test the application** at https://aiclex.co.in
5. **Set up monitoring** (optional)
6. **Configure backups** for PostgreSQL (optional)

## 💰 VPS Cost
- Server: ~$5-10/month (depends on provider)
- No Azure costs (using your own VPS)

## 📞 Support
- Plivo Docs: https://www.plivo.com/docs/
- Sarvam AI: https://docs.sarvam.ai/
- Next.js: https://nextjs.org/docs
- NestJS: https://docs.nestjs.com/
