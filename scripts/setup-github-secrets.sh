#!/bin/bash
# GitHub Secrets Setup Script for Azure Deployment
# Usage: ./setup-github-secrets.sh

echo "🔐 GitHub Secrets Setup for Azure Deployment"
echo "============================================="
echo ""

# Check if gh CLI is installed
if ! command -v gh &> /dev/null; then
    echo "❌ GitHub CLI (gh) is not installed"
    echo "Install it: https://cli.github.com/"
    exit 1
fi

# Check if logged in
echo "Checking GitHub login..."
gh auth status || (echo "Please login: gh auth login" && exit 1)

REPO=$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null)
if [ -z "$REPO" ]; then
    echo "❌ Not in a GitHub repository"
    exit 1
fi

echo "Repository: $REPO"
echo ""

# Check Azure CLI
if ! command -v az &> /dev/null; then
    echo "❌ Azure CLI is not installed"
    exit 1
fi

az account show >/dev/null 2>&1 || (echo "Please login: az login" && exit 1)

# Get Azure subscription
SUBSCRIPTION=$(az account show --query id -o tsv)
echo "Azure Subscription: $SUBSCRIPTION"

# Prompt for resource group
echo ""
read -p "Enter Azure Resource Group name: " RESOURCE_GROUP
read -p "Enter Azure Container Registry name: " ACR_NAME

# Get ACR credentials
echo "Fetching ACR credentials..."
ACR_USERNAME=$(az acr credential show --name "$ACR_NAME" --query username -o tsv)
ACR_PASSWORD=$(az acr credential show --name "$ACR_NAME" --query passwords[0].value -o tsv)

# Create Azure Service Principal for GitHub Actions
echo ""
echo "Creating Azure Service Principal for GitHub Actions..."
SP_NAME="github-actions-$REPO"
SP_OUTPUT=$(az ad sp create-for-rbac \
    --name "$SP_NAME" \
    --role contributor \
    --scopes "/subscriptions/$SUBSCRIPTION/resourceGroups/$RESOURCE_GROUP" \
    --sdk-auth 2>/dev/null)

if [ -z "$SP_OUTPUT" ]; then
    echo "❌ Failed to create Service Principal"
    exit 1
fi

echo "✅ Service Principal created"

# Set secrets
echo ""
echo "Setting GitHub secrets..."

echo "AZURE_CREDENTIALS..."
echo "$SP_OUTPUT" | gh secret set AZURE_CREDENTIALS --repo "$REPO"

echo "AZURE_RESOURCE_GROUP..."
echo "$RESOURCE_GROUP" | gh secret set AZURE_RESOURCE_GROUP --repo "$REPO"

echo "AZURE_ACR_NAME..."
echo "$ACR_NAME" | gh secret set AZURE_ACR_NAME --repo "$REPO"

echo "AZURE_ACR_USERNAME..."
echo "$ACR_USERNAME" | gh secret set AZURE_ACR_USERNAME --repo "$REPO"

echo "AZURE_ACR_PASSWORD..."
echo "$ACR_PASSWORD" | gh secret set AZURE_ACR_PASSWORD --repo "$REPO"

echo ""
echo "✅ All secrets set successfully!"
echo ""
echo "Secrets configured:"
echo "  - AZURE_CREDENTIALS"
echo "  - AZURE_RESOURCE_GROUP"
echo "  - AZURE_ACR_NAME"
echo "  - AZURE_ACR_USERNAME"
echo "  - AZURE_ACR_PASSWORD"
echo ""
echo "Next steps:"
echo "1. Push your code to GitHub"
echo "2. The workflow will automatically deploy to Azure"
echo "3. Monitor deployment in GitHub Actions tab"
