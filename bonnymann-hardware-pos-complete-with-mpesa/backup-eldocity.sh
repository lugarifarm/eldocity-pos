#!/bin/bash

# Eldocity POS Complete Backup Script
# This creates a complete backup including code, dependencies, and environment

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_DIR="$(pwd)"
PROJECT_NAME="eldocity-pos"
BACKUP_DATE=$(date +"%Y%m%d-%H%M%S")
BACKUP_DIR="$HOME/backups"
BACKUP_NAME="${PROJECT_NAME}-backup-${BACKUP_DATE}"
BACKUP_PATH="${BACKUP_DIR}/${BACKUP_NAME}"

echo -e "${BLUE}🔄 Starting Eldocity POS Backup...${NC}"
echo -e "${YELLOW}Project: ${PROJECT_DIR}${NC}"
echo -e "${YELLOW}Backup: ${BACKUP_PATH}${NC}"

# Create backup directory
mkdir -p "$BACKUP_DIR"
mkdir -p "$BACKUP_PATH"

echo -e "${BLUE}📁 Creating directory structure...${NC}"

# Function to copy with progress
copy_with_progress() {
    local src="$1"
    local dst="$2"
    local desc="$3"
    
    echo -e "${YELLOW}Copying ${desc}...${NC}"
    if [ -d "$src" ]; then
        cp -r "$src" "$dst/"
    elif [ -f "$src" ]; then
        cp "$src" "$dst/"
    else
        echo -e "${RED}Warning: ${src} not found${NC}"
    fi
}

# 1. Copy source code (excluding node_modules and build artifacts)
echo -e "${BLUE}📝 Backing up source code...${NC}"
rsync -av \
    --exclude 'node_modules' \
    --exclude '.next' \
    --exclude '.git' \
    --exclude 'dist' \
    --exclude 'build' \
    --exclude '*.log' \
    --exclude '.DS_Store' \
    --exclude 'Thumbs.db' \
    "$PROJECT_DIR/" "$BACKUP_PATH/source/"

# 2. Copy package files for exact dependency restoration
echo -e "${BLUE}📦 Backing up package configuration...${NC}"
copy_with_progress "$PROJECT_DIR/package.json" "$BACKUP_PATH" "package.json"
copy_with_progress "$PROJECT_DIR/package-lock.json" "$BACKUP_PATH" "package-lock.json"
copy_with_progress "$PROJECT_DIR/yarn.lock" "$BACKUP_PATH" "yarn.lock (if exists)"

# 3. Copy environment files
echo -e "${BLUE}🔐 Backing up environment configuration...${NC}"
copy_with_progress "$PROJECT_DIR/.env.local" "$BACKUP_PATH" "environment variables"
copy_with_progress "$PROJECT_DIR/.env" "$BACKUP_PATH" "environment file"
copy_with_progress "$PROJECT_DIR/.env.example" "$BACKUP_PATH" "environment example"

# 4. Copy configuration files
echo -e "${BLUE}⚙️ Backing up configuration files...${NC}"
copy_with_progress "$PROJECT_DIR/next.config.js" "$BACKUP_PATH" "Next.js config"
copy_with_progress "$PROJECT_DIR/tailwind.config.js" "$BACKUP_PATH" "Tailwind config"
copy_with_progress "$PROJECT_DIR/postcss.config.js" "$BACKUP_PATH" "PostCSS config"
copy_with_progress "$PROJECT_DIR/tsconfig.json" "$BACKUP_PATH" "TypeScript config"
copy_with_progress "$PROJECT_DIR/.eslintrc.json" "$BACKUP_PATH" "ESLint config"
copy_with_progress "$PROJECT_DIR/README.md" "$BACKUP_PATH" "README"

# 5. Create system information file
echo -e "${BLUE}💻 Recording system information...${NC}"
cat > "$BACKUP_PATH/SYSTEM_INFO.txt" << EOF
# Eldocity POS Backup Information
# Created: $(date)
# System: $(uname -a)
# Node Version: $(node --version 2>/dev/null || echo "Not found")
# NPM Version: $(npm --version 2>/dev/null || echo "Not found")
# Current Directory: $(pwd)
# Backup Location: $BACKUP_PATH

# Environment Variables (without sensitive data)
$(env | grep -E '^(NODE_ENV|NEXT_|npm_)' | head -10)

# Git Status (if available)
$(git status --porcelain 2>/dev/null || echo "Not a git repository")

# Git Commit (if available)
$(git rev-parse HEAD 2>/dev/null || echo "No git commit found")

# Package.json Scripts
$(cat package.json | grep -A 10 '"scripts"' 2>/dev/null || echo "No package.json found")
EOF

# 6. Create restoration script
echo -e "${BLUE}🔧 Creating restoration script...${NC}"
cat > "$BACKUP_PATH/RESTORE.sh" << 'EOF'
#!/bin/bash

# Eldocity POS Restoration Script
# Run this script to restore your backup

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

RESTORE_DIR="${1:-./eldocity-pos-restored}"

echo -e "${BLUE}🔄 Starting Eldocity POS Restoration...${NC}"
echo -e "${YELLOW}Restore to: ${RESTORE_DIR}${NC}"

# Create restore directory
mkdir -p "$RESTORE_DIR"

# Copy source code
echo -e "${BLUE}📝 Restoring source code...${NC}"
cp -r source/* "$RESTORE_DIR/"

# Copy configuration files
echo -e "${BLUE}⚙️ Restoring configuration...${NC}"
for file in package.json package-lock.json yarn.lock .env.local .env next.config.js tailwind.config.js postcss.config.js tsconfig.json .eslintrc.json README.md; do
    if [ -f "$file" ]; then
        cp "$file" "$RESTORE_DIR/"
        echo "✓ Restored $file"
    fi
done

# Navigate to restore directory
cd "$RESTORE_DIR"

# Install dependencies
echo -e "${BLUE}📦 Installing dependencies...${NC}"
if [ -f "package-lock.json" ]; then
    npm ci
elif [ -f "yarn.lock" ]; then
    yarn install --frozen-lockfile
else
    npm install
fi

echo -e "${GREEN}✅ Restoration complete!${NC}"
echo -e "${YELLOW}Next steps:${NC}"
echo "1. cd $RESTORE_DIR"
echo "2. Check your .env.local file for environment variables"
echo "3. npm run dev (to start development server)"
echo "4. npm run build (to test production build)"

echo -e "${BLUE}📋 System info from backup:${NC}"
if [ -f "SYSTEM_INFO.txt" ]; then
    cat SYSTEM_INFO.txt
fi
EOF

chmod +x "$BACKUP_PATH/RESTORE.sh"

# 7. Create deployment info
echo -e "${BLUE}🚀 Recording deployment information...${NC}"
cat > "$BACKUP_PATH/DEPLOYMENT.md" << EOF
# Eldocity POS Deployment Guide

## Quick Restore
\`\`\`bash
# Extract and restore
tar -xzf ${BACKUP_NAME}.tar.gz
cd ${BACKUP_NAME}
./RESTORE.sh
\`\`\`

## Manual Deployment Steps

### 1. Environment Setup
\`\`\`bash
# Install Node.js 18+ and npm
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
\`\`\`

### 2. Project Setup
\`\`\`bash
# Restore project
./RESTORE.sh my-eldocity-pos

# Navigate to project
cd my-eldocity-pos

# Install dependencies
npm ci

# Set up environment
cp .env.example .env.local
# Edit .env.local with your values
\`\`\`

### 3. Development
\`\`\`bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
\`\`\`

### 4. Production Deployment (Vercel)
\`\`\`bash
npm install -g vercel
vercel login
vercel --prod
\`\`\`

## Environment Variables Required
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- Any M-Pesa integration keys

## Features Included
- ✅ Chrome-optimized layout with working sidebar
- ✅ M-Pesa payment integration
- ✅ Inventory management
- ✅ Customer management  
- ✅ Sales processing
- ✅ Reports and analytics
- ✅ SMS campaigns
- ✅ Invoice generation

Backup created: $(date)
EOF

# 8. Create compressed archive
echo -e "${BLUE}📦 Creating compressed archive...${NC}"
cd "$BACKUP_DIR"
tar -czf "${BACKUP_NAME}.tar.gz" "$BACKUP_NAME"

# Calculate sizes
ARCHIVE_SIZE=$(du -h "${BACKUP_NAME}.tar.gz" | cut -f1)
FOLDER_SIZE=$(du -h "$BACKUP_NAME" | tail -1 | cut -f1)

# 9. Create quick access script
cat > "$BACKUP_DIR/restore-${BACKUP_DATE}.sh" << EOF
#!/bin/bash
# Quick restore script for backup ${BACKUP_DATE}

cd "$BACKUP_DIR"
tar -xzf "${BACKUP_NAME}.tar.gz"
cd "${BACKUP_NAME}"
./RESTORE.sh "\$1"
EOF

chmod +x "$BACKUP_DIR/restore-${BACKUP_DATE}.sh"

# 10. Summary
echo -e "${GREEN}✅ Backup completed successfully!${NC}"
echo -e "${BLUE}📊 Backup Summary:${NC}"
echo -e "   📁 Location: ${BACKUP_PATH}"
echo -e "   📦 Archive: ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz"
echo -e "   💾 Archive Size: ${ARCHIVE_SIZE}"
echo -e "   📂 Folder Size: ${FOLDER_SIZE}"
echo -e "   📅 Date: ${BACKUP_DATE}"

echo -e "\n${YELLOW}🔧 Quick Restoration Commands:${NC}"
echo -e "   Full restore:    ${BACKUP_DIR}/restore-${BACKUP_DATE}.sh"
echo -e "   Manual restore:  tar -xzf ${BACKUP_DIR}/${BACKUP_NAME}.tar.gz && cd ${BACKUP_NAME} && ./RESTORE.sh"

echo -e "\n${BLUE}📋 Backed up components:${NC}"
echo "   ✅ Complete source code"
echo "   ✅ Package.json and lock files"
echo "   ✅ Environment configuration"
echo "   ✅ Next.js and build configs"
echo "   ✅ System information"
echo "   ✅ Automated restore script"
echo "   ✅ Deployment documentation"

echo -e "\n${GREEN}🎉 Your Eldocity POS app is now safely backed up!${NC}"

