#!/bin/sh
# Starts the server and a free Cloudflare tunnel, then prints the public link.
cd "$(dirname "$0")"
command -v node >/dev/null 2>&1 || { echo "Install Node.js first: https://nodejs.org"; exit 1; }
command -v cloudflared >/dev/null 2>&1 || { echo "Install cloudflared first (brew install cloudflared, or https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)"; exit 1; }
node server.js &
SRV=$!
trap 'kill $SRV 2>/dev/null; kill $TUN 2>/dev/null' EXIT INT TERM
sleep 2
cloudflared tunnel --no-autoupdate --url http://localhost:3000 2>&1 | tee tunnel.log | grep --line-buffered -Eo 'https://[a-z0-9-]+\.trycloudflare\.com' | grep -v '^https://api\.' &
TUN=$!
echo "Send your friend the https://....trycloudflare.com link printed above. Ctrl+C stops everything."
wait $SRV
