#!/usr/bin/env bash
set -euo pipefail

if [ ! -f /swapfile ]; then
  sudo fallocate -l 2G /swapfile
  sudo chmod 600 /swapfile
  sudo mkswap /swapfile
  sudo swapon /swapfile
  echo "/swapfile none swap sw 0 0" | sudo tee -a /etc/fstab > /dev/null
fi

if ! command -v docker > /dev/null; then
  sudo apt-get update
  sudo apt-get install -y docker.io docker-compose-v2 docker-buildx
fi
sudo usermod -aG docker "$USER"

chmod +x "$HOME/tgrecap/deploy/backup.sh"
line="30 4 * * * $HOME/tgrecap/deploy/backup.sh"
(crontab -l 2> /dev/null | grep -vF "deploy/backup.sh" || true; echo "$line") | crontab -
