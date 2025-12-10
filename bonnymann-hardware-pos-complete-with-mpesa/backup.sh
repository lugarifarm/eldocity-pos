#!/bin/bash
# Simple Backup Script for Bonnymann POS
# Usage: ./backup.sh [destination]

SOURCE_DIR="/home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="bonnymann-pos-backup-$TIMESTAMP"

# Default backup location
DEFAULT_BACKUP_DIR="$HOME/Backups"
BACKUP_DIR="${1:-$DEFAULT_BACKUP_DIR}"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

echo "📦 Creating backup..."
echo "Source: $SOURCE_DIR"
echo "Destination: $BACKUP_DIR"

# Create archive (excluding node_modules and .next to save space)
cd "$(dirname $SOURCE_DIR)"
tar -czf "$BACKUP_DIR/$BACKUP_NAME.tar.gz" \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='.git' \
  --exclude='*.log' \
  "$(basename $SOURCE_DIR)"

# Check if backup was successful
if [ $? -eq 0 ]; then
    BACKUP_SIZE=$(du -h "$BACKUP_DIR/$BACKUP_NAME.tar.gz" | cut -f1)
    echo "✅ Backup created successfully!"
    echo "📁 Location: $BACKUP_DIR/$BACKUP_NAME.tar.gz"
    echo "📊 Size: $BACKUP_SIZE"
    
    # List recent backups
    echo ""
    echo "Recent backups:"
    ls -lh "$BACKUP_DIR"/bonnymann-pos-backup-*.tar.gz 2>/dev/null | tail -5
else
    echo "❌ Backup failed!"
    exit 1
fi

