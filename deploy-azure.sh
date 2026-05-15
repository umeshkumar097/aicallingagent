#!/bin/bash
set -e

# Aiclex Business OS - Azure Deployment Script
# Usage: ./deploy-azure.sh [resource-group] [location]

RESOURCE_GROUP=${1:-"aiclex-rg"}
LOCATION=${2:-"centralindia"}
ACR_NAME="aiclexacr${RANDOM:0:4}"
POSTGRES_NAME="aiclex-postgres"
REDIS_NAME="aiclex-redis"
ENV_NAME="aiclex-env"
API_APP="aiclex-api"
WEB_APP="aiclex-web"

echo "🚀 Aiclex Business OS - Azure Deployment"
echo "========================================="
echo "Resource Group: $RESOURCE_GROUP"
echo "Location: $LOCATION"
echo "ACR: $ACR_NAME"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"
command -v az >/dev/null 2>&1 || { echo -e "${RED}Azure CLI is required but not installed. Aborting.${NC}" >&2; exit 1; }
command -v docker >/dev/null 2>&1 || { echo -e "${RED}Docker is required but not installed. Aborting.${NC}" >&2; exit 1; }

# Login to Azure
echo -e "${YELLOW}Logging into Azure...${NC}"
az account show >/dev/null 2>&1 || az login

# Create Resource Group
echo -e "${YELLOW}Creating Resource Group...${NC}"
az group create --name "$RESOURCE_GROUP" --location "$LOCATION" --output none
echo -e "${GREEN}✓ Resource Group created${NC}"

# Create Azure Container Registry
echo -e "${YELLOW}Creating Azure Container Registry...${NC}"
az acr create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$ACR_NAME" \
  --sku Standard \
  --location "$LOCATION" \
  --admin-enabled true \
  --output none

az acr login --name "$ACR_NAME"
echo -e "${GREEN}✓ Container Registry created: $ACR_NAME.azurecr.io${NC}"

# Create PostgreSQL
echo -e "${YELLOW}Creating Azure Database for PostgreSQL...${NC}"
POSTGRES_PASSWORD=$(openssl rand -base64 16 | tr -dc 'a-zA-Z0-9' | head -c 16)

az postgres flexible-server create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$POSTGRES_NAME" \
  --location "$LOCATION" \
  --admin-user aiclexadmin \
  --admin-password "$POSTGRES_PASSWORD" \
  --sku-name Standard_B1ms \
  --tier Burstable \
  --storage-size 32 \
  --version 16 \
  --public-access all \
  --output none

az postgres flexible-server db create \
  --resource-group "$RESOURCE_GROUP" \
  --server-name "$POSTGRES_NAME" \
  --database-name aiclex \
  --output none

# Allow Azure services
az postgres flexible-server firewall-rule create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$POSTGRES_NAME" \
  --rule-name AllowAzureServices \
  --start-ip-address 0.0.0.0 \
  --end-ip-address 255.255.255.255 \
  --output none

echo -e "${GREEN}✓ PostgreSQL created${NC}"

# Create Redis
echo -e "${YELLOW}Creating Azure Cache for Redis...${NC}"
az redis create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$REDIS_NAME" \
  --location "$LOCATION" \
  --sku Basic \
  --vm-size c0 \
  --output none

REDIS_KEY=$(az redis list-keys --resource-group "$RESOURCE_GROUP" --name "$REDIS_NAME" --query primaryKey -o tsv)
echo -e "${GREEN}✓ Redis created${NC}"

# Build and Push Docker Images
echo -e "${YELLOW}Building Docker images...${NC}"

# API Image
echo "Building API image..."
DOCKER_BUILDKIT=1 docker build \
  -f docker/Dockerfile.api \
  -t "$ACR_NAME.azurecr.io/aiclex-api:latest" \
  . 2>&1 | tail -5

docker push "$ACR_NAME.azurecr.io/aiclex-api:latest" 2>&1 | tail -3

# Web Image
echo "Building Web image..."
DOCKER_BUILDKIT=1 docker build \
  -f docker/Dockerfile.web \
  -t "$ACR_NAME.azurecr.io/aiclex-web:latest" \
  . 2>&1 | tail -5

docker push "$ACR_NAME.azurecr.io/aiclex-web:latest" 2>&1 | tail -3

echo -e "${GREEN}✓ Images built and pushed${NC}"

# Create Container Apps Environment
echo -e "${YELLOW}Creating Container Apps Environment...${NC}"
az containerapp env create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$ENV_NAME" \
  --location "$LOCATION" \
  --output none

echo -e "${GREEN}✓ Container Apps Environment created${NC}"

# Get ACR credentials
ACR_USERNAME=$(az acr credential show --name "$ACR_NAME" --query username -o tsv)
ACR_PASSWORD=$(az acr credential show --name "$ACR_NAME" --query passwords[0].value -o tsv)

# Get connection strings
POSTGRES_HOST="$POSTGRES_NAME.postgres.database.azure.com"
DATABASE_URL="postgresql://aiclexadmin:${POSTGRES_PASSWORD}@${POSTGRES_HOST}:5432/aiclex?sslmode=require"
REDIS_HOST="$REDIS_NAME.redis.cache.windows.net"
REDIS_URL="redis://:${REDIS_KEY}@${REDIS_HOST}:6379"

# Prompt for required env vars
echo ""
echo -e "${YELLOW}Please enter the following environment variables:${NC}"
read -p "GEMINI_API_KEY: " GEMINI_API_KEY
read -p "SARVAM_API_KEY: " SARVAM_API_KEY
read -p "DEEPGRAM_API_KEY: " DEEPGRAM_API_KEY
read -p "PLIVO_AUTH_ID: " PLIVO_AUTH_ID
read -p "PLIVO_AUTH_TOKEN: " PLIVO_AUTH_TOKEN
read -p "PLIVO_PHONE_NUMBER (e.g., +918031339388): " PLIVO_PHONE_NUMBER

# Generate JWT secret
JWT_SECRET=$(openssl rand -base64 32)

# Deploy API
echo -e "${YELLOW}Deploying API Container App...${NC}"
az containerapp create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$API_APP" \
  --image "$ACR_NAME.azurecr.io/aiclex-api:latest" \
  --environment "$ENV_NAME" \
  --registry-login-server "$ACR_NAME.azurecr.io" \
  --registry-username "$ACR_USERNAME" \
  --registry-password "$ACR_PASSWORD" \
  --target-port 4000 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 3 \
  --env-vars \
    "DATABASE_URL=$DATABASE_URL" \
    "REDIS_URL=$REDIS_URL" \
    "REDIS_HOST=$REDIS_HOST" \
    "REDIS_PORT=6379" \
    "NODE_ENV=production" \
    "PORT=4000" \
    "JWT_SECRET=$JWT_SECRET" \
    "GEMINI_API_KEY=$GEMINI_API_KEY" \
    "SARVAM_API_KEY=$SARVAM_API_KEY" \
    "DEEPGRAM_API_KEY=$DEEPGRAM_API_KEY" \
    "PLIVO_AUTH_ID=$PLIVO_AUTH_ID" \
    "PLIVO_AUTH_TOKEN=$PLIVO_AUTH_TOKEN" \
    "PLIVO_PHONE_NUMBER=$PLIVO_PHONE_NUMBER" \
    "DEFAULT_CALL_PROVIDER=plivo" \
  --output none

API_FQDN=$(az containerapp show --resource-group "$RESOURCE_GROUP" --name "$API_APP" --query properties.configuration.ingress.fqdn -o tsv)
API_URL="https://$API_FQDN"
echo -e "${GREEN}✓ API deployed at: $API_URL${NC}"

# Deploy Web
echo -e "${YELLOW}Deploying Web Container App...${NC}"
az containerapp create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$WEB_APP" \
  --image "$ACR_NAME.azurecr.io/aiclex-web:latest" \
  --environment "$ENV_NAME" \
  --registry-login-server "$ACR_NAME.azurecr.io" \
  --registry-username "$ACR_USERNAME" \
  --registry-password "$ACR_PASSWORD" \
  --target-port 3000 \
  --ingress external \
  --min-replicas 1 \
  --max-replicas 2 \
  --env-vars \
    "NEXT_PUBLIC_API_URL=${API_URL}/api/v1" \
  --output none

WEB_FQDN=$(az containerapp show --resource-group "$RESOURCE_GROUP" --name "$WEB_APP" --query properties.configuration.ingress.fqdn -o tsv)
WEB_URL="https://$WEB_FQDN"
echo -e "${GREEN}✓ Web deployed at: $WEB_URL${NC}"

# Update API with FRONTEND_URL
echo -e "${YELLOW}Updating API with frontend URL...${NC}"
az containerapp update \
  --resource-group "$RESOURCE_GROUP" \
  --name "$API_APP" \
  --set-env-vars \
    "API_URL=$API_URL" \
    "FRONTEND_URL=$WEB_URL" \
  --output none

# Run database migrations
echo -e "${YELLOW}Running database migrations...${NC}"
az containerapp exec \
  --resource-group "$RESOURCE_GROUP" \
  --name "$API_APP" \
  --command "npx prisma migrate deploy" \
  --output none || echo -e "${YELLOW}Migration may need to be run manually${NC}"

echo ""
echo -e "${GREEN}=========================================${NC}"
echo -e "${GREEN}✅ Deployment Complete!${NC}"
echo -e "${GREEN}=========================================${NC}"
echo ""
echo -e "${GREEN}Web App:${NC} $WEB_URL"
echo -e "${GREEN}API:${NC} $API_URL"
echo -e "${GREEN}ACR:${NC} $ACR_NAME.azurecr.io"
echo ""
echo "Important Notes:"
echo "1. Update Plivo webhook URL to: ${API_URL}/api/v1/webhooks/plivo/answer"
echo "2. Database Password saved locally, store it securely"
echo "3. JWT Secret generated, save it for future reference"
echo ""
echo -e "${YELLOW}To view logs:${NC}"
echo "az containerapp logs show --resource-group $RESOURCE_GROUP --name $API_APP --follow"
echo "az containerapp logs show --resource-group $RESOURCE_GROUP --name $WEB_APP --follow"
echo ""

# Save deployment info
cat > "deployment-info-${RESOURCE_GROUP}.txt" << EOF
Deployment Date: $(date)
Resource Group: $RESOURCE_GROUP
Location: $LOCATION

URLs:
  Web App: $WEB_URL
  API: $API_URL

Registry:
  ACR: $ACR_NAME.azurecr.io
  Username: $ACR_USERNAME

Database:
  Host: $POSTGRES_HOST
  Username: aiclexadmin
  Password: $POSTGRES_PASSWORD

Redis:
  Host: $REDIS_HOST

Secrets:
  JWT Secret: $JWT_SECRET

Environment Variables:
  DATABASE_URL=$DATABASE_URL
  REDIS_URL=$REDIS_URL
EOF

echo -e "${GREEN}Deployment info saved to: deployment-info-${RESOURCE_GROUP}.txt${NC}"
