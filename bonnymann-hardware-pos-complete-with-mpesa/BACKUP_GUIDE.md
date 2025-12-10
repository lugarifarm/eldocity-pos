# Source Code Backup Guide for Ubuntu Linux

## 🎯 Easiest Methods (Ranked)

### Method 1: Git (Recommended - Best Practice) ⭐

**Why:** Version control, history, easy recovery, cloud backup

```bash
# If not already a git repository
cd /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa
git init
git add .
git commit -m "Initial backup"

# Push to remote (GitHub, GitLab, etc.)
git remote add origin https://github.com/yourusername/your-repo.git
git push -u origin main
```

**Daily backup:**
```bash
git add .
git commit -m "Backup: $(date +%Y-%m-%d)"
git push
```

### Method 2: Simple Archive (Quick & Easy) 📦

**Create a timestamped backup:**
```bash
cd /home/ariba/App_Dev
tar -czf bonnymann-pos-backup-$(date +%Y%m%d-%H%M%S).tar.gz bonnymann-hardware-pos-complete-with-mpesa/
```

**Backup to external drive:**
```bash
# Find your external drive
lsblk

# Mount it (if not auto-mounted)
sudo mkdir /mnt/backup
sudo mount /dev/sdb1 /mnt/backup

# Copy backup
cp bonnymann-pos-backup-*.tar.gz /mnt/backup/
```

### Method 3: rsync (Efficient Incremental Backup) 🔄

**Backup to external drive or network location:**
```bash
# Backup to external drive
rsync -av --progress \
  /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa/ \
  /mnt/backup/bonnymann-pos-backup/

# Backup to another location
rsync -av --progress \
  /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa/ \
  /home/ariba/Backups/bonnymann-pos/
```

**Options:**
- `-a` = archive mode (preserves permissions, timestamps)
- `-v` = verbose
- `--progress` = show progress
- `--delete` = remove files in destination that don't exist in source

### Method 4: Cloud Storage Sync ☁️

**Using rclone (supports Google Drive, Dropbox, OneDrive, etc.):**
```bash
# Install rclone
sudo apt install rclone

# Configure (first time only)
rclone config

# Sync to cloud
rclone sync /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa \
  remote:backups/bonnymann-pos \
  --progress
```

**Using Google Drive (via Google Drive for Linux):**
```bash
# Install
sudo apt install google-drive-ocamlfuse

# Mount
mkdir ~/gdrive
google-drive-ocamlfuse ~/gdrive

# Copy
cp -r /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa ~/gdrive/backups/
```

### Method 5: Automated Backup Script 🤖

**Create a backup script:**
```bash
#!/bin/bash
# save as: ~/backup-code.sh

BACKUP_DIR="/home/ariba/Backups"
SOURCE_DIR="/home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_NAME="bonnymann-pos-backup-$TIMESTAMP"

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Create archive
tar -czf "$BACKUP_DIR/$BACKUP_NAME.tar.gz" -C "$(dirname $SOURCE_DIR)" "$(basename $SOURCE_DIR)"

# Keep only last 7 backups
cd "$BACKUP_DIR"
ls -t bonnymann-pos-backup-*.tar.gz | tail -n +8 | xargs -r rm

echo "✅ Backup created: $BACKUP_NAME.tar.gz"
```

**Make it executable:**
```bash
chmod +x ~/backup-code.sh
```

**Run manually:**
```bash
~/backup-code.sh
```

**Schedule with cron (daily at 2 AM):**
```bash
crontab -e
# Add this line:
0 2 * * * /home/ariba/backup-code.sh >> /home/ariba/backup.log 2>&1
```

## 🚀 Quick One-Liner Commands

### Create backup archive:
```bash
cd /home/ariba/App_Dev && tar -czf ~/bonnymann-pos-$(date +%Y%m%d).tar.gz bonnymann-hardware-pos-complete-with-mpesa/
```

### Copy to USB drive:
```bash
cp -r /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa /media/ariba/USB-DRIVE/
```

### Sync to another folder:
```bash
rsync -av /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa/ /home/ariba/Backups/bonnymann-pos/
```

## 📋 Recommended Setup

**Best Practice Combination:**

1. **Git for version control** (daily commits)
2. **Weekly archive** to external drive
3. **Cloud sync** for off-site backup

**Example workflow:**
```bash
# Daily: Git commit
git add . && git commit -m "Daily backup: $(date)" && git push

# Weekly: Archive to external drive
tar -czf /mnt/backup/bonnymann-pos-weekly-$(date +%Y%m%d).tar.gz \
  /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa/

# Monthly: Cloud sync
rclone sync /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa \
  remote:backups/bonnymann-pos-monthly/
```

## ⚠️ Important Notes

1. **Exclude node_modules** (can be regenerated):
   ```bash
   tar -czf backup.tar.gz --exclude='node_modules' --exclude='.next' \
     bonnymann-hardware-pos-complete-with-mpesa/
   ```

2. **Include .env files** (but keep them secure):
   - Don't commit `.env.local` to public Git repos
   - Store separately in secure location

3. **Test your backups** - Periodically restore to verify they work

## 🔍 Check Backup Size

```bash
# Check size before backing up
du -sh /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa

# Check backup size
du -sh ~/bonnymann-pos-*.tar.gz
```

## 📦 Restore from Backup

```bash
# Extract archive
tar -xzf bonnymann-pos-backup-20241107.tar.gz

# Or restore from rsync backup
rsync -av /mnt/backup/bonnymann-pos-backup/ \
  /home/ariba/App_Dev/bonnymann-hardware-pos-complete-with-mpesa/
```

