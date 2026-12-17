# GameBazaar

**A PC game marketplace you can host yourself.** Players create verified accounts, buy and install games, trade used game accounts on a second-hand market, and download mods. Admins run the whole store from a built-in panel. It was built as a final semester project.

![Store](docs/img/02-store.jpg)

# Live Website: https://amused-antler-skincare.ngrok-free.dev/

# Website's Deployment:
As of right now the website is hosted on ngrok which transforms a localhost:3000 or simmillar port number address to something that the world wide web can access.
On first try It will present you with a warning asking if you are sure and to be mindful of the link and be wary of whoever sent you the link. Click "Visit Site" and you are here. It also requires the host computer to be on at all times so in the event the website returns an output of not accessible that means the computer is off

## Features

| Area | What it does |
|---|---|
| **Accounts and security** | Sign up with a real email and a 6-digit code, sign in by username or email, forgot-password by emailed code, hashed passwords (scrypt), session cookies, login throttling, player and admin roles. |
| **Store** | Browse, search and filter games. Prices in PKR and other currencies, discounts, featured games, system requirements on each page. |
| **Payments** | Bank transfer by IBAN: the player pays and uploads proof, an admin confirms in the panel. A payment webhook (JazzCash / NayaPay) is built in and can be simulated for demos. |
| **Library and launcher** | Owned games appear in the Library. A small desktop launcher installs games straight into a chosen folder (resumable downloads), makes a Desktop shortcut, and starts the game. A shared **Common runtimes** pack installs DirectX, Visual C++ and so on in one click. |
| **PC check** | Before installing, the player's RAM, free disk and graphics card are compared with the game's requirements and a warning is shown. |
| **Preloved** | Players list a completed game account for sale to other players. |
| **Mods Hub** | Players submit mods; admins verify them before they appear. |
| **Admin panel** | Upload games (single file or whole folder), set prices and requirements, delist / relist / permanently delete, find cover art automatically, confirm bank payments, ban users, configure email, and see live player and sign-up activity. |
| **Storage** | SQLite database, uploaded games on disk, a configurable storage cap, daily backups. |

| | |
|---|---|
| ![Library](docs/img/03-library.jpg) | ![Admin panel](docs/img/04-admin.jpg) |
| ![PC warning](docs/img/05-pc-warning.jpg) | ![Login](docs/img/01-login.jpg) |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React single-page app, Tailwind CSS, bundled with esbuild into one `public/index.html` (source in `client/src`) |
| Backend | Node.js (no framework, **zero runtime dependencies**): REST-style JSON API, static file server, streaming uploads and downloads |
| Database | SQLite (`node:sqlite`), with an automatic JSON-file fallback on older Node |
| Email | Built-in SMTP client (plain, STARTTLS and TLS), works with Gmail App passwords |
| Launcher | PowerShell helper on the player's PC talking to the site over a local HTTP port |
| Deployment | Ngrok deployment |
| Tests | Node's built-in test runner, 30 automated API tests |

## Quick start (your own PC)

Needs [Node.js](https://nodejs.org) 22 or newer (18+ works, with the JSON fallback instead of SQLite).

```bash
git clone https://github.com/YOU/gamebazaar.git
cd gamebazaar
node server.js passwd Polarity YourPassword123    # set the admin password first
node server.js                                     # or double-click start.bat on Windows
```

Open <http://localhost:3000> and sign in as **Polarity**. Other devices on the same Wi-Fi open the address the server prints under "On your network".

## Deploy on a server

See **[DEPLOY.md](DEPLOY.md)**: one command sets up Node, https, a firewall, backups and auto-restart on an Ubuntu VPS.

```bash
sudo bash deploy/setup-vps.sh yourdomain.com
```

## Tests

```bash
npm test
```

Runs 30 tests against a real server on a throw-away database: sign-in and throttling, roles, email verification, delete rules, requirements, the runtime pack, persistence across restarts, and the SQLite import. See [docs/TEST_PLAN.md](docs/TEST_PLAN.md).

## Documentation

| Document | Contents |
|---|---|
| [docs/PROJECT_PLAN.md](docs/PROJECT_PLAN.md) | Goals, scope, features, schedule, risks |
| [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md) | Architecture, data model, key flows, security |
| [docs/API.md](docs/API.md) | Every API endpoint |
| [docs/TEST_PLAN.md](docs/TEST_PLAN.md) | Automated and manual test cases |
| [docs/DEMO_GUIDE.md](docs/DEMO_GUIDE.md) | Demo script and how each part works |
| [DEPLOY.md](DEPLOY.md) | Deployment guide |

## Configuration

Settings are environment variables. All are optional.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port to listen on |
| `HOST` | `0.0.0.0` | Address to listen on (`127.0.0.1` behind a reverse proxy) |
| `DATA_DIR` | `./data` | Where the database, uploads and settings live |
| `STORAGE_CAP_GB` | `200` | Upload storage limit |
| `COOKIE_SECURE` | off | Set to `1` when served over https |
| `MAIL_HOST` `MAIL_PORT` `MAIL_USER` `MAIL_PASS` `MAIL_FROM` | none | Email sending (or use the Admin Panel's Email box) |
| `GB_STORE` | auto | `json` forces the JSON-file engine |

# Credits
M Abdullah Raheel & Hamza Rashid (Team GameBazaar)

## Notes

- Everything players and admins create lives in the `data` folder. It is not in this repository and must never be committed (it contains password hashes and mail settings). `node server.js export` writes a safe `starter/` catalogue (no accounts) that fresh installs load automatically.
- Only host games you have the right to distribute.
