#!/usr/bin/env bash
# GameBazaar one-shot setup for a fresh Ubuntu 22.04 / 24.04 (or Debian 12) VPS.
#
#   sudo bash deploy/setup-vps.sh yourdomain.com     -> https site with a free automatic certificate
#   sudo bash deploy/setup-vps.sh                    -> plain http on the server's IP address
#
# It installs Node 22 and Caddy, runs GameBazaar as a service that starts on boot and restarts if it
# crashes, keeps all data in /var/lib/gamebazaar, and turns on the firewall.
set -euo pipefail

DOMAIN="${1:-}"
APP_DIR=/opt/gamebazaar
DATA_DIR=/var/lib/gamebazaar
SRC="$(cd "$(dirname "$0")/.." && pwd)"

[ "$(id -u)" = 0 ] || { echo "Please run this with sudo."; exit 1; }
[ -f "$SRC/server.js" ] || { echo "Run this from inside the GameBazaar folder (server.js not found)."; exit 1; }

echo "==> Installing packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg rsync ufw debian-keyring debian-archive-keyring apt-transport-https

echo "==> Node.js 22"
if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v

echo "==> Caddy (web server that fetches the https certificate by itself)"
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y
  apt-get install -y caddy
fi

echo "==> Copying the app to $APP_DIR"
id gamebazaar >/dev/null 2>&1 || useradd --system --home "$APP_DIR" --shell /usr/sbin/nologin gamebazaar
mkdir -p "$APP_DIR" "$DATA_DIR"
rsync -a --delete --exclude data --exclude .git --exclude client/node_modules "$SRC"/ "$APP_DIR"/
chown -R gamebazaar:gamebazaar "$APP_DIR" "$DATA_DIR"
chmod 700 "$DATA_DIR"

SECURE=0; [ -n "$DOMAIN" ] && SECURE=1
# the in-app storage limit: 80% of the free disk space, so uploads can never fill the server
FREE_GB=$(df -BG --output=avail "$DATA_DIR" | tail -1 | tr -dc '0-9')
CAP=$(( ${FREE_GB:-10} * 8 / 10 )); [ "$CAP" -lt 1 ] && CAP=1
echo "Storage limit set to ${CAP} GB"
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
Environment=COOKIE_SECURE=$SECURE
Environment=STORAGE_CAP_GB=$CAP
Environment=NODE_OPTIONS=--disable-warning=ExperimentalWarning
Restart=always
RestartSec=3
# only the data folder is writable, the rest of the system is read-only to this service
ProtectSystem=full
ProtectHome=true
NoNewPrivileges=true
PrivateTmp=true
ReadWritePaths=$DATA_DIR

[Install]
WantedBy=multi-user.target
UNIT

echo "==> Web server"
if [ -n "$DOMAIN" ]; then
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
	encode gzip
	reverse_proxy 127.0.0.1:3000 {
		flush_interval -1
	}
}
CADDY
else
cat > /etc/caddy/Caddyfile <<CADDY
:80 {
	encode gzip
	reverse_proxy 127.0.0.1:3000 {
		flush_interval -1
	}
}
CADDY
fi

echo "==> Admin password"
if [ ! -f "$DATA_DIR/gamebazaar.sqlite" ]; then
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

echo "==> Firewall (SSH, http, https only; port 3000 stays private)"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable

systemctl daemon-reload
systemctl enable --now gamebazaar
systemctl restart caddy
sleep 2

echo
if curl -fs http://127.0.0.1:3000/api/health >/dev/null; then
  echo "GameBazaar is running."
  if [ -n "$DOMAIN" ]; then echo "Open: https://$DOMAIN   (the first visit can take a minute while the certificate is issued)"
  else echo "Open: http://$(curl -s https://api.ipify.org || hostname -I | awk '{print $1}')"; fi
  echo "Sign in as Polarity with the password you just chose."
else
  echo "The service did not start. Look at:  journalctl -u gamebazaar -n 50 --no-pager"
  exit 1
fi
