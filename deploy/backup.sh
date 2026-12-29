#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
target="$HOME/backups"
mkdir -p "$target"
sudo python3 - "$root/data/recap.db" "$target/recap-$(date +%F).db" << 'PY'
import sqlite3
import sys

source = sqlite3.connect(sys.argv[1])
copy = sqlite3.connect(sys.argv[2])
source.backup(copy)
copy.close()
source.close()
PY
find "$target" -name "recap-*.db" -mtime +7 -delete
