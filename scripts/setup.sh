#!/bin/bash

# Setup script for n8n email automation
# Usage: ./scripts/setup.sh

set -e  # Exit on any error

# Terminal colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get script and project directories
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}n8n Email Automation - Setup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check prerequisites
echo -e "${YELLOW}Checking prerequisites...${NC}"

# Check Docker installation
if ! command -v docker &> /dev/null; then
    echo -e "${RED}❌ Docker is not installed. Please install Docker first.${NC}"
    echo "   Visit: https://docs.docker.com/get-docker/"
    exit 1
fi
echo -e "${GREEN}✓ Docker is installed${NC}"

# Check Docker Compose installation
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo -e "${RED}❌ Docker Compose is not installed. Please install Docker Compose first.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker Compose is available${NC}"

# Check Docker daemon is running
if ! docker info &> /dev/null; then
    echo -e "${RED}❌ Docker daemon is not running. Please start Docker.${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Docker daemon is running${NC}"

echo ""

# Setup environment configuration
echo -e "${YELLOW}Setting up environment configuration...${NC}"

ENV_FILE="$PROJECT_ROOT/.env"
ENV_EXAMPLE="$PROJECT_ROOT/.env.example"

if [ ! -f "$ENV_FILE" ]; then
    if [ -f "$ENV_EXAMPLE" ]; then
        cp "$ENV_EXAMPLE" "$ENV_FILE"
        echo -e "${GREEN}✓ Created .env file from .env.example${NC}"
        echo -e "${YELLOW}⚠ Please edit .env file and update the credentials!${NC}"
    else
        echo -e "${YELLOW}⚠ .env.example not found. Creating basic .env file...${NC}"
        cat > "$ENV_FILE" << EOF
N8N_USERNAME=admin
N8N_PASSWORD=changeme
N8N_HOST=localhost
N8N_PROTOCOL=http
WEBHOOK_URL=http://localhost:5678/
N8N_ENCRYPTION_KEY=$(openssl rand -base64 32 2>/dev/null || echo "changeme-encryption-key")
TZ=UTC
EOF
        echo -e "${GREEN}✓ Created basic .env file${NC}"
        echo -e "${YELLOW}⚠ Please edit .env file and update the credentials!${NC}"
    fi
else
    echo -e "${GREEN}✓ .env file already exists${NC}"
fi

echo ""

# Generate encryption key if needed
echo -e "${YELLOW}Generating encryption key...${NC}"

if grep -q "changeme-encryption-key" "$ENV_FILE" 2>/dev/null; then
    if command -v openssl &> /dev/null; then
        NEW_KEY=$(openssl rand -base64 32)
        # Update key using | as delimiter to avoid issues with / in base64 strings
        if [[ "$OSTYPE" == "darwin"* ]]; then
            sed -i '' "s|N8N_ENCRYPTION_KEY=changeme-encryption-key|N8N_ENCRYPTION_KEY=$NEW_KEY|" "$ENV_FILE"
        else
            sed -i "s|N8N_ENCRYPTION_KEY=changeme-encryption-key|N8N_ENCRYPTION_KEY=$NEW_KEY|" "$ENV_FILE"
        fi
        echo -e "${GREEN}✓ Generated new encryption key${NC}"
    else
        echo -e "${YELLOW}⚠ openssl not found. Using default key. Please update manually!${NC}"
    fi
else
    echo -e "${GREEN}✓ Encryption key already configured${NC}"
fi

echo ""

# Create required directories
echo -e "${YELLOW}Creating required directories...${NC}"

mkdir -p "$PROJECT_ROOT/workflows"
mkdir -p "$PROJECT_ROOT/docs"
mkdir -p "$PROJECT_ROOT/scripts"

echo -e "${GREEN}✓ Directories created${NC}"
echo ""

# Setup summary
echo -e "${BLUE}========================================${NC}"
echo -e "${GREEN}Setup completed successfully!${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "  1. Review and update .env file with your credentials"
echo "  2. Run: docker-compose up -d"
echo "  3. Access n8n at: http://localhost:5678"
echo "  4. Follow the workflow setup guide in docs/WORKFLOW_SETUP.md"
echo ""
echo -e "${YELLOW}Useful commands:${NC}"
echo "  Start:    docker-compose up -d"
echo "  Stop:     docker-compose down"
echo "  Logs:     docker-compose logs -f"
echo "  Restart:  docker-compose restart"
echo ""
