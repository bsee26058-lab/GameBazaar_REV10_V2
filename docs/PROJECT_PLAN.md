# GameBazaar: Project Plan

**Course project:** Final Semester Project
**Student:** [your name and ID]   **Supervisor:** [instructor]
**Repository:** [GitHub link]   **Live site:** [https://yourdomain.com]

## 1. Problem and goal

Buying and sharing PC games locally is awkward. Stores charge in foreign currency, card payments are hard to use in Pakistan, and games are large downloads that players install by hand. LAN gaming groups also need one place to keep games.

**Goal:** a self-hostable PC game marketplace where players can sign up safely, pay by local bank transfer, install games with one click, and where one admin can run the entire store from a web page without any extra software.

### Objectives

1. Secure accounts with email verification and separate player and admin roles.
2. A store with search, pricing, discounts and honest system requirements.
3. Local payment by bank transfer with admin confirmation.
4. One-click install and play through a desktop launcher, with a warning when a PC is too weak.
5. An admin panel to upload, price, delist and delete games, review mods and watch activity.
6. A real database, automated tests, documentation, and a public deployment.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Accounts, email codes, password reset | Social login (Google, Facebook) |
| Store, library, Preloved market, Mods Hub | Reviews, friends list, chat |
| Bank-transfer payments and a webhook endpoint | Live card payments |
| Windows launcher (install, play, runtimes) | Mac and Linux launchers |
| Admin panel and activity view | Multi-store / multi-tenant hosting |
| Deployment on a single VPS | Load balancing, multiple servers |
| AI features | Not part of this project (not an AI-based project) |

## 3. Requirements

### Functional

| ID | Requirement | Priority |
|---|---|---|
| F1 | Users can sign up with username, email and password, and must confirm a 6-digit code sent to the email | Must |
| F2 | Users can sign in by username or email, sign out, and reset a forgotten password by email | Must |
| F3 | Players browse, search and filter the catalogue; each game shows price, discount, details and system requirements | Must |
| F4 | A player can buy a game by bank transfer, upload proof, and gets the game once an admin confirms | Must |
| F5 | Owned games appear in the Library and can be downloaded | Must |
| F6 | The launcher installs a game into a chosen folder, can resume interrupted downloads, creates a shortcut and starts the game | Should |
| F7 | A PC check warns the player before install when memory, disk or graphics fall short | Should |
| F8 | Admins can upload games, set price and requirements, delist, relist and permanently delete (with confirmation) | Must |
| F9 | Admins can confirm or reject bank payments, ban and unban users, and configure email | Must |
| F10 | Admins see player counts, who is online, and new sign-ups, with an optional email alert | Could |
| F11 | Players can list a game account on the Preloved market; players can submit mods that an admin verifies | Could |
| F12 | A shared "Common runtimes" pack installs DirectX and Visual C++ in one step | Could |

### Non-functional

| ID | Requirement |
|---|---|
| N1 | **Security:** hashed passwords, HttpOnly session cookies, role checks on the server, no secrets in the repository |
| N2 | **Reliability:** atomic database writes, daily backups, automatic restart on crash |
| N3 | **Performance:** pages load from one cached file; large files stream and never load fully into memory |
| N4 | **Portability:** zero runtime dependencies; runs on Windows, Linux and macOS |
| N5 | **Usability:** works on phones; clear error messages; no command line needed after install |
| N6 | **Maintainability:** automated tests; documented API |

## 4. Technology choices and why

| Choice | Reason |
|---|---|
| Node.js, no framework | One language across the project; no dependency install; easy for anyone to run or deploy |
| React + Tailwind, bundled to one HTML file | Rich interface; the server stays a simple static host |
| SQLite | A real transactional database with no separate server to run; one file to back up |
| Bank transfer instead of cards | Matches how customers in Pakistan actually pay; no merchant account needed |
| PowerShell launcher | Preinstalled on every Windows PC, so players install nothing extra |
| Caddy + systemd | Automatic https certificates and automatic restarts with minimal configuration |

## 5. Schedule

| Phase | Work | Status |
|---|---|---|
| 1. Planning and design | Requirements, data model, screens | Done |
| 2. Core store | Catalogue, accounts, library, admin panel | Done |
| 3. Files and launcher | Streaming uploads and downloads, launcher, runtimes pack | Done |
| 4. Payments and trust | Bank transfer flow, webhook, activity view, PC check | Done |
| 5. Email accounts | SMTP client, verification codes, password reset | Done |
| 6. Hardening | SQLite database, security headers, throttling, backups | Done |
| 7. Testing and documentation | 30 automated tests, documents | Done |
| 8. Deployment | VPS, domain, https, smoke test | By 17 Dec |
| 9. Demo preparation | Demo data, rehearsal | By 17 Dec |

## 6. Risks and mitigation

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Server or VPS goes down during the demo | Low | High | systemd auto-restart; health endpoint; keep a local copy running as a fallback |
| Email provider blocks sending | Medium | Medium | Admin can open sign-ups without codes for a demo; documented alternative ports |
| Data loss | Low | High | Atomic transactions, daily backups, backup before every delete |
| Large game uploads fill the disk | Medium | Medium | Configurable storage cap shown in the admin panel |
| Copyright of hosted games | Medium | High | Demo only with free or self-made games; documented in the README |
| Account takeover | Low | High | Hashed passwords, throttling, code attempt limits, https |

## 7. Evaluation (how success is measured)

| Criterion | Measure |
|---|---|
| Works end to end | A new user can sign up, pay, be approved and install a game |
| Correct and safe | All 30 automated tests pass; admin routes reject players |
| Deployed | Public https address answers `/api/health` |
| Documented | README, design, API, test plan and deployment guide in the repository |
