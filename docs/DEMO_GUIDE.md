# GameBazaar: Demo Guide

Use this to practise. The brief says you must **demonstrate and explain your complete implementation**.

## Before the demo

- [ ] The live site opens over https and `/api/health` answers.
- [ ] You have two accounts ready: the admin (`Polarity`) and a normal player account.
- [ ] Two or three **free or self-made** games are uploaded, each with a cover, a price and system requirements. (Do not show cracked or modded commercial games.)
- [ ] The Email box in the Admin Panel is set up and tested, so sign-up codes arrive.
- [ ] The bank account details are filled in under Payments.
- [ ] The launcher is installed on the demo laptop.
- [ ] The repository is open on GitHub, and you have `npm test` ready in a terminal.
- [ ] A local copy is running as a backup in case the internet fails.

## Suggested running order (about 10 minutes)

| Min | What you do | What you say |
|---|---|---|
| 1 | Show the live address and the GitHub repo | "Frontend, backend, database and APIs are in one repo; it is deployed on a VPS behind https." |
| 2 | **Sign up** a new account with your email, enter the code | "Fake addresses are rejected, a 6-digit code proves the inbox is real, and the password is stored as a scrypt hash." |
| 3 | Browse the store, open a game, point at the requirements | "Admins set requirements per game." |
| 4 | **Buy** the game by bank transfer, add proof | "Local payment: the customer pays, uploads proof, and an admin confirms." |
| 5 | Switch to the admin account, open the Admin Panel, **approve** the order | "Role checks happen on the server. A player calling this gets 403." |
| 6 | Back as the player: Library, install panel, PC-check warning | "The launcher reports RAM, free disk and graphics card; the site compares them with the requirements." |
| 7 | Press Install and Play with the launcher | "It downloads straight from the server using a ticket that only owners can get, and resumes if interrupted." |
| 8 | Admin: upload a game, delist, then **Delete permanently** | "Delete needs the exact title, refuses if a player owns the game, and backs up the database first." |
| 9 | Admin: Players and activity card | "Live counts, who is online, new sign-ups." |
| 10 | Terminal: `npm test` | "30 automated tests; they run against a real server on a throw-away database." |

## How each part works (be ready to explain)

**Architecture.** A browser app (React) calls a Node.js JSON API. The API reads and writes a SQLite database and streams game files from disk. Caddy sits in front for https. See `docs/SYSTEM_DESIGN.md`.

**Authentication.** The password is hashed with scrypt and a random salt, so even the database owner cannot read it. After login the server creates a random session token and sends it in an `HttpOnly` cookie, which JavaScript on the page cannot read. Every API route is tagged `public`, `user` or `admin`, and the server checks the tag before running the handler.

**Authorisation.** The admin panel is hidden in the browser, but that is only cosmetic. The real protection is the server check. The automated tests prove a player gets 403 on admin routes.

**Email verification.** On sign-up the server validates the address, checks the domain can receive mail (DNS), stores a pending sign-up for 15 minutes, and emails a 6-digit code. Five wrong tries cancels it. Only the right code creates the account.

**Database.** SQLite with one table per kind of record. The server holds the data in memory for speed and saves only the changed rows in one transaction, so a crash cannot leave half-written data. Backups run daily and before every delete.

**File uploads and downloads.** Files are streamed, never loaded whole into memory, so a multi-gigabyte game does not use multi-gigabyte RAM. Paths are checked so a request cannot escape the game's folder. Downloads support `Range`, which is what lets the launcher resume.

**Launcher.** A PowerShell helper on the player's PC listens on `127.0.0.1` only. The website talks to it to install and start games. It accepts calls only from the site's own address, and it can only start the file the admin registered as the game's start file.

**PC check.** The launcher reads RAM, free disk space on the games drive and the graphics card name. The page compares them with the game's requirements and shows a warning. Without the launcher the browser gives a rough estimate.

**Payments.** Bank transfer with manual admin confirmation. A webhook endpoint exists for payment providers; it only accepts a body whose HMAC signature matches the server's secret.

**Deployment.** A script installs Node and Caddy, runs the server as a systemd service that restarts on crash and starts on boot, opens only ports 22, 80 and 443, and schedules backups. See `DEPLOY.md`.

## Questions you may be asked

**Why not use MongoDB or Postgres?** The data set is small and one process owns it. SQLite gives real transactions with nothing extra to run. If the store grew, the storage layer (`store.js`) is the only file that would change.

**Why keep data in memory?** Speed and simplicity. The trade-off is that it only works with a single server process, which is fine for this scale.

**Is it secure?** Hashed passwords, HttpOnly cookies, https, throttled logins, role checks on the server, path checks on files, ownership checks on downloads. Not yet done: two-factor login, and rate limiting beyond the login and code endpoints.

**How do you stop non-owners downloading games?** Downloads need a ticket, and tickets are only issued to players who own the game.

**What happens if the server crashes?** systemd restarts it within seconds. The database is transactional, so it is never left half-written.

**Is this an AI project?** No. The brief's AI requirements (RAG, embeddings, agents) apply only to AI-based projects.

**What would you improve next?** Card payments, a compiled launcher with an installer, two-factor login, an automatic payment check instead of manual confirmation, and moving uploads to object storage.

## If something goes wrong during the demo

| Problem | Fix |
|---|---|
| The site does not load | Show the local copy; run `systemctl status gamebazaar` to show monitoring |
| Email code does not arrive | Admin Panel, Email box, "Open sign-ups (offline)" lets you create the account without a code (switch it off afterwards) |
| The launcher does not connect | Show the manual download panel under the game ("Show manual downloads") |
| Wi-Fi is down | Present from the local copy and screenshots in `docs/img` |
