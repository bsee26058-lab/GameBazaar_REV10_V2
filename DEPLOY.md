# Deploying GameBazaar on a VPS

This puts GameBazaar on an always-on server with a public https address. It takes about 15 minutes.

## What you need

| Thing | Notes |
|---|---|
| A VPS | Ubuntu 24.04 (or 22.04 / Debian 12), at least 1 GB RAM, 20 GB disk. Any provider works (Hetzner, DigitalOcean, Vultr, Contabo, Oracle free tier, and so on). |
| A domain name | Optional but recommended, so you get https. A free one from duckdns.org works. Point its **A record** at the VPS's IP address. |
| Your code on GitHub | Or copy the folder over with `scp`. |

Without a domain the site is served on `http://<the VPS IP>`. Everything works, but passwords travel unencrypted, so use a domain for a real deployment.

## Steps

1. **Log in to the VPS**: `ssh root@YOUR_SERVER_IP`
2. **Get the code**:
   ```bash
   apt-get update && apt-get install -y git
   git clone https://github.com/YOU/gamebazaar.git
   cd gamebazaar
   ```
3. **Run the setup script**:
   ```bash
   sudo bash deploy/setup-vps.sh yourdomain.com
   ```
   (Leave out `yourdomain.com` to serve on the IP address.) It asks you to choose the admin password for `Polarity`.
4. **Open** `https://yourdomain.com` and sign in as Polarity.
5. **Turn on email** in Admin Panel, Email box (Gmail App password), and press Send test.
6. **Add games** with Admin Panel, Upload a game. Use small free or homemade games for a demo.

## What the script sets up

```
Internet ──► Caddy (ports 80/443, https certificate) ──► GameBazaar (Node, 127.0.0.1:3000) ──► /var/lib/gamebazaar
                                                                                                   ├─ gamebazaar.sqlite  (database)
                                                                                                   ├─ files/             (uploaded games)
                                                                                                   ├─ media/             (covers)
                                                                                                   └─ mail.json          (email settings)
```

- GameBazaar runs as its own low-privilege user, starts on boot, and restarts if it crashes (`systemd`).
- Only ports 22, 80 and 443 are open. Port 3000 is not reachable from outside.
- A backup of the database is copied to `/var/backups/gamebazaar` every day, and the server also keeps 7 daily copies in `data/backups`.

## Everyday commands

| Task | Command |
|---|---|
| See if it is running | `systemctl status gamebazaar` |
| Read the log | `journalctl -u gamebazaar -f` |
| Health check | `curl http://127.0.0.1:3000/api/health` |
| Restart | `sudo systemctl restart gamebazaar` |
| Update to newer code | `cd gamebazaar && git pull && sudo bash deploy/update-vps.sh` |
| Change an admin password | `sudo -u gamebazaar env DATA_DIR=/var/lib/gamebazaar node /opt/gamebazaar/server.js passwd Polarity NEWPASS` |
| Look inside the database | `sqlite3 /var/lib/gamebazaar/gamebazaar.sqlite ".tables"` |

## If something goes wrong

- **Site does not load**: check `systemctl status gamebazaar` and `systemctl status caddy`. Make sure the domain's A record points at this server.
- **Certificate error**: the domain must already resolve to the VPS before Caddy starts. Run `sudo systemctl restart caddy` after fixing DNS.
- **Email codes are not arriving**: some providers block outgoing SMTP. Try port 587 (STARTTLS) in the Email box, or ask the provider to unblock port 465.
- **Big uploads fail**: check free disk space with `df -h`. The storage limit inside GameBazaar is set by `STORAGE_CAP_GB` (default 200).

## Running it on your own PC instead

Nothing changes there: `start.bat` (Windows) or `start.sh` (Mac/Linux). The same code runs in both places.

## Free hosting for students

- **Azure for Students**: $100 credit for 12 months plus free hours on small Ubuntu VMs, no credit card, sign up with your university email (check [the current offer](https://azure.microsoft.com/en-us/free/students)). Create an **Ubuntu 24.04** VM (size B1s or similar). In the VM's **Networking** tab add inbound rules for ports **80** and **443** (and 22 for SSH). Azure has its own firewall in front of the VM, so this is needed as well as the script's firewall.
- **No domain?** Use your server's IP as a free name: for IP `20.1.2.3` run `sudo bash deploy/setup-vps.sh 20-1-2-3.sslip.io`. That gives you real https with no domain to buy.
- **Free domain:** the [GitHub Student Developer Pack](https://education.github.com/pack) includes a free first-year domain (claim it only when you need it, because the year starts when you claim).
- Oracle Cloud's Always Free VM also works, but it needs a credit card for sign-up.

## Raspberry Pi or a home PC (no public IP needed)

If the server is at home, use Tailscale Funnel to get a public https address without touching the router:

```bash
sudo bash deploy/setup-pi.sh
```

It sets up the service like the VPS script does but without Caddy, then prints the three Tailscale commands that publish it. Funnel is free, needs a Tailscale account, and only serves ports 443, 8443 and 10000 (the public address always works over plain https). Bandwidth is limited, so keep demo games small. The Pi must stay powered on and online.

## Start GameBazaar and ngrok automatically on Windows

Files in the project folder (next to `start.bat`):

| File | What it does |
|---|---|
| `run-public.bat` | Starts the server and ngrok together in two minimized windows. Both restart themselves if they stop. |
| `run-public-hidden.vbs` | The same, with no windows at all. |
| `autostart-on.bat` | Makes the hidden version start about 30 seconds after you sign in to Windows. |
| `autostart-off.bat` | Turns that off again. |
| `stop-gamebazaar.bat` | Stops the server and ngrok right now. |

ngrok must already be installed and signed in (`ngrok config add-authtoken ...`). The address is set at the top of `ngrok-loop.bat`.
