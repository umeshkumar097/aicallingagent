# Aiclex Business OS - Azure Deployment Guide

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Azure Front   │────▶│  Azure Container│────▶│  Azure Database │
│   Door / CDN    │     │     Apps        │     │   PostgreSQL    │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                              │
                              ▼
                        ┌─────────────────┐
                        │  Azure Cache    │
                        │    Redis        │
                        └─────────────────┘
```

## Step 1: Prerequisites

1. **Azure CLI installed**
   ```bash
   brew install azure-cli  # macOS
   # or
   curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash  # Ubuntu
   ```

2. **Login to Azure**
   ```bash
   az login
   az account set --subscription "your-subscription-id"
   ```

3. **Docker installed**
   ```bash
   docker --version
   ```

## Step 2: Create Azure Resources

### 2.1 Create Resource Group
```bash
az group create \
  --name aiclex-rg \
  --location centralindia
```

### 2.2 Create Azure Database for PostgreSQL
```bash
# Create PostgreSQL server
az postgres flexible-server create \
  --resource-group aiclex-rg \
  --name aiclex-postgres \
  --location centralindia \
  --admin-user aiclexadmin \
  --admin-password "YourStrongPassword123!" \
  --sku-name Standard_B1ms \
  --tier Burstable \
  --storage-size 32 \
  --version 16

# Allow Azure services access
az postgres flexible-server firewall-rule create \
  --resource-group aiclex-rg \
  --name aiclex-postgres \
  --rule-name AllowAzureServices \
  --start-ip-address 0.0.0.0 \
  --end-ip-address 255.255.255.255

# Create database
az postgres flexible-server db create \
  --resource-group aiclex-rg \
  --server-name aiclex-postgres \
  --database-name aiclex
```

### 2.3 Create Azure Cache for Redis
```bash
az redis create \
  --resource-group aiclex-rg \
  --name aiclex-redis \
  --location centralindia \
  --sku Basic \
  --vm-size c0
```

### 2.4 Create Azure Container Registry (ACR)
```bash
az acr create \
  --resource-group aiclex-rg \
  --name aiclexacr \
  --sku Standard \
  --location centralindia \
  --admin-enabled true

# Login to ACR
az acr login --name aiclexacr
```

## Step 3: Build & Push Docker Images

### 3.1 Build API Image
```bash
# Build
DOCKER_BUILDKIT=1 docker build \
  -f docker/Dockerfile.api \
  -t aiclexacr.azurecr.io/aiclex-api:latest \
  .

# Push
docker push aiclexacr.azurecr.io/aiclex-api:latest
```

### 3.2 Build Web Image
```bash
# Build
DOCKER_BUILDKIT=1 docker build \
  -f docker/Dockerfile.web \
  -t aiclexacr.azurecr.io/aiclex-web:latest \
  .

# Push
docker push aiclexacr.azurecr.io/aiclex-web:latest
```

## Step 4: Deploy to Azure Container Apps

### 4.1 Create Container Apps Environment
```bash
az containerapp env create \
  --resource-group aiclex-rg \
  --name aiclex-env \
  --location centralindia
```

### 4.2 Deploy API App
```bash
# Get Redis connection string
REDIS_KEY=$(az redis list-keys --resource-group aiclex-rg --name aiclex-redis --query primaryKey -o tsv)

# Get ACR credentials
ACR_USERNAME=$(az acr credential show --name aiclexacr --query username -o tsv)
ACR_PASSWORD=$(az acr credential show --name aiclexacr --query passwords[0].value -o tsv)

# Create API app
az containerapp create \
  --resource-group aiclex-rg \
  --name aiclex-api \
  --image aiclexacr.azurecr.io/aiclex-api:latest \
  --environment aiclex-env \
  --registry-login-server aiclexacr.azurecr.io \
  --registry-username "$ACR_USERNAME" \
  --registry-password "$ACR_PASSWORD" \
  --target-port 4000 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 3 \
  --env-vars \
    "DATABASE_URL=postgresql://aiclexadmin:YourStrongPassword123!@aiclex-postgres.postgres.database.azure.com:5432/aiclex" \
    "REDIS_URL=redis://:${REDIS_KEY}@aiclex-redis.redis.cache.windows.net:6379" \
    "REDIS_HOST=aiclex-redis.redis.cache.windows.net" \
    "REDIS_PORT=6379" \
    "NODE_ENV=production" \
    "PORT=4000" \
    "API_URL=https://aiclex-api.centralindia.azurecontainerapps.io" \
    "FRONTEND_URL=https://aiclex-web.centralindia.azurecontainerapps.io" \
    "JWT_SECRET=your-super-secret-jwt-key-change-this" \
    "GEMINI_API_KEY=${GEMINI_API_KEY}" \
    "DEEPGRAM_API_KEY=${DEEPGRAM_API_KEY}" \
    "SARVAM_API_KEY=${SARVAM_API_KEY}" \
    "PLIVO_AUTH_ID=${PLIVO_AUTH_ID}" \
    "PLIVO_AUTH_TOKEN=${PLIVO_AUTH_TOKEN}" \
    "PLIVO_PHONE_NUMBER=${PLIVO_PHONE_NUMBER}" \
    "DEFAULT_CALL_PROVIDER=plivo"
```

### 4.3 Deploy Web App
```bash
# Create web app (point to API URL)
az containerapp create \
  --resource-group aiclex-rg \
  --name aiclex-web \
  --image aiclexacr.azurecr.io/aiclex-web:latest \
  --environment aiclex-env \
  --registry-login-server aiclexacr.azurecr.io \
  --registry-username "$ACR_USERNAME" \
  --registry-password "$ACR_PASSWORD" \
  --target-port 3000 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 2 \
  --env-vars \
    "NEXT_PUBLIC_API_URL=https://aiclex-api.centralindia.azurecontainerapps.io/api/v1"
```

## Step 5: Database Migration

```bash
# Get API container app URL
API_URL=$(az containerapp show --resource-group aiclex-rg --name aiclex-api --query properties.configuration.ingress.fqdn -o tsv)

# Run migrations (exec into container)
az containerapp exec \
  --resource-group aiclex-rg \
  --name aiclex-api \
  --command "npx prisma migrate deploy"
```

Or run locally with prod DB:
```bash
DATABASE_URL="postgresql://aiclexadmin:YourStrongPassword123!@aiclex-postgres.postgres.database.azure.com:5432/aiclex" \
  npx prisma migrate deploy
```

## Step 6: Custom Domain & SSL (Optional)

```bash
# Add custom domain to web app
az containerapp hostname add \
  --resource-group aiclex-rg \
  --name aiclex-web \
  --hostname app.aiclex.com

# Create managed certificate
az containerapp hostname bind \
  --resource-group aiclex-rg \
  --name aiclex-web \
  --hostname app.aiclex.com \
  --environment aiclex-env \
  --validation-method CNAME
```

## Step 7: Update Plivo Webhook URL

After deployment, update your Plivo application webhook URL to:
```
https://aiclex-api.centralindia.azurecontainerapps.io/api/v1/webhooks/plivo/answer
```

## Step 8: Monitoring & Logs

```bash
# View logs
az containerapp logs show --resource-group aiclex-rg --name aiclex-api --follow

# View web logs
az containerapp logs show --resource-group aiclex-rg --name aiclex-web --follow

# Monitor metrics
az monitor metrics list \
  --resource $(az containerapp show --resource-group aiclex-rg --name aiclex-api --query id -o tsv) \
  --metric ContainerAppCpuUsage
```

## Environment Variables Reference

### Required for API
| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/db` |
| `REDIS_URL` | Redis connection string | `redis://:key@host:6379` |
| `JWT_SECRET` | JWT signing secret | Generate with `openssl rand -base64 32` |
| `API_URL` | Public API URL | `https://api.aiclex.com` |
| `FRONTEND_URL` | Public web URL | `https://app.aiclex.com` |
| `GEMINI_API_KEY` | Google Gemini API key | `AIza...` |
| `SARVAM_API_KEY` | Sarvam AI API key | `...` |
| `DEEPGRAM_API_KEY` | Deepgram API key | `...` |
| `PLIVO_AUTH_ID` | Plivo auth ID | `MANTE3ZJQWZJYTNMNKMI` |
| `PLIVO_AUTH_TOKEN` | Plivo auth token | `...` |
| `PLIVO_PHONE_NUMBER` | Plivo phone number | `+918031339388` |

### Required for Web
| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Public API URL | `https://api.aiclex.com/api/v1` |

## Cost Estimation (Monthly, Central India)

| Service | Tier | Cost (₹) |
|---------|------|----------|
| Container Apps (API) | 1 replica, 0.5 CPU, 1GB RAM | ~₹1,500 |
| Container Apps (Web) | 1 replica, 0.25 CPU, 0.5GB RAM | ~₹750 |
| PostgreSQL Flexible | Burstable B1ms, 32GB | ~₹1,800 |
| Redis Cache | Basic C0 | ~₹550 |
| Container Registry | Standard | ~₹400 |
| **Total** | | **~₹5,000/month** |

## Troubleshooting

### Issue: Container won't start
```bash
# Check logs
az containerapp logs show --resource-group aiclex-rg --name aiclex-api

# Check events
az containerapp show --resource-group aiclex-rg --name aiclex-api --query properties.latestRevisionFqdn
```

### Issue: Database connection failed
- Verify firewall rules allow Azure services
- Check DATABASE_URL format: `postgresql://username:password@hostname:5432/dbname?sslmode=require`
- Azure PostgreSQL requires SSL: add `?sslmode=require` to connection string

### Issue: Redis connection failed
- Use Azure Redis hostname (not IP)
- Include auth key in URL: `redis://:key@host:6380?ssl=true` (Azure Redis uses SSL on port 6380)

## CI/CD with GitHub Actions

See `.github/workflows/deploy-azure.yml` for automated deployment pipeline.

## Support

- Azure Container Apps docs: https://learn.microsoft.com/azure/container-apps/
- Azure PostgreSQL docs: https://learn.microsoft.com/azure/postgresql/
- Azure Redis docs: https://learn.microsoft.com/azure/azure-cache-for-redis/
