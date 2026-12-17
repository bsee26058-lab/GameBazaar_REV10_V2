#!/usr/bin/env bash
# Put a newer copy of the code on the server. Your data in /var/lib/gamebazaar is never touched.
#   sudo bash deploy/update-vps.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Please run this with sudo."; exit 1; }
SRC="$(cd "$(dirname "$0")/.." && pwd)"
rsync -a --delete --exclude data --exclude .git --exclude client/node_modules "$SRC"/ /opt/gamebazaar/
chown -R gamebazaar:gamebazaar /opt/gamebazaar
systemctl restart gamebazaar
sleep 2
curl -fs http://127.0.0.1:3000/api/health && echo && echo "Updated and running."
