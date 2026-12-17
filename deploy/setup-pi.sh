#!/usr/bin/env bash
# GameBazaar setup for a Raspberry Pi (or any home Linux box) that is NOT directly reachable from the internet.
# The public https address comes from Tailscale Funnel, so no router settings or domain are needed.
#
#   sudo bash deploy/setup-pi.sh
#
# It installs Node 22, runs GameBazaar as a service (starts on boot, restarts on crash), keeps all data in
# /var/lib/gamebazaar, schedules backups and installs Tailscale. Afterwards follow the three commands it prints.
set -euo pipefail

APP_DIR=/opt/gamebazaar
DATA_DIR=/var/lib/gamebazaar
SRC="$(cd "$(dirname "$0")/.." && pwd)"

[ "$(id -u)" = 0 ] || { echo "Please run this with sudo."; exit 1; }
[ -f "$SRC/server.js" ] || { echo "Run this from inside the GameBazaar folder (server.js not found)."; exit 1; }

echo "==> Installing packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg rsync ufw

echo "==> Node.js 22"
if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v

echo "==> Copying the app to $APP_DIR"
id gamebazaar >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin gamebazaar
mkdir -p "$APP_DIR" "$DATA_DIR"
rsync -a --delete --exclude data --exclude .git --exclude client/node_modules "$SRC"/ "$APP_DIR"/
chown -R gamebazaar:gamebazaar "$APP_DIR" "$DATA_DIR"
chmod 700 "$DATA_DIR"

FREE_GB=$(df -BG --output=avail "$DATA_DIR" | tail -1 | tr -dc '0-9')
CAP=$(( ${FREE_GB:-10} * 8 / 10 )); [ "$CAP" -lt 1 ] && CAP=1
echo "Storage limit set to ${CAP} GB (80% of free disk)"

echo "==> Service"
cat > /etc/systemd/system/gamebazaar.service <<UNIT
[Unit]
Description=GameBazaar
After=network-online.target
Wants=network-online.target

[Service]
User=gamebazaar
WorkingDirectory=$APP_DIR
ExecStart=/usr/bin/node $APP_DIR/server.js
Environment=PORT=3000
Environment=HOST=127.0.0.1
Environment=DATA_DIR=$DATA_DIR
Environment=COOKIE_SECURE=1
Environment=STORAGE_CAP_GB=$CAP
Environment=NODE_OPTIONS=--disable-warning=ExperimentalWarning
Restart=always
RestartSec=3
ProtectSystem=full
ProtectHome=true
NoNewPrivileges=true
PrivateTmp=true
ReadWritePaths=$DATA_DIR

[Install]
WantedBy=multi-user.target
UNIT

echo "==> Admin password"
if [ ! -f "$DATA_DIR/gamebazaar.sqlite" ] && [ ! -f "$DATA_DIR/db.json" ]; then
  while true; do
    read -r -s -p "Choose a password for the admin account Polarity (8+ characters): " PW; echo
    [ "${#PW}" -ge 8 ] && break
    echo "Too short, try again."
  done
  sudo -u gamebazaar env DATA_DIR="$DATA_DIR" NODE_OPTIONS=--disable-warning=ExperimentalWarning node "$APP_DIR/server.js" passwd Polarity "$PW"
  unset PW
else
  echo "Data already exists, keeping your accounts."
fi

echo "==> Daily backup"
install -m 755 "$APP_DIR/deploy/backup.sh" /etc/cron.daily/gamebazaar-backup

echo "==> Firewall (SSH only; the public address goes out through Tailscale, nothing needs to come in)"
ufw allow OpenSSH >/dev/null
ufw --force enable

systemctl daemon-reload
systemctl enable --now gamebazaar

echo "==> Tailscale"
command -v tailscale >/dev/null 2>&1 || curl -fsSL https://tailscale.com/install.sh | sh
sleep 2

if curl -fs http://127.0.0.1:3000/api/health >/dev/null; then
  echo
  echo "GameBazaar is running on this machine (http://localhost:3000)."
else
  echo "The service did not start. Look at:  journalctl -u gamebazaar -n 50 --no-pager"; exit 1
fi

cat <<'NEXT'

Now make it public. Run these three commands, one at a time:

  1.  sudo tailscale up
        -> it prints a link. Open it on your phone or PC and sign in (Google, Microsoft or GitHub).

  2.  In the Tailscale admin page (https://login.tailscale.com/admin/dns) make sure
      "MagicDNS" is on and press "Enable HTTPS". (One time only.)

  3.  sudo tailscale funnel --bg 3000
        -> the first time it prints a link to approve Funnel. Open it, approve, and run the command again.

  Then:  sudo tailscale funnel status
        -> shows your public address, like  https://polarity.tail1234.ts.net
NEXT
