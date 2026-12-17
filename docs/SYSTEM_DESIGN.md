# GameBazaar: System Design

## 1. Architecture

```mermaid
flowchart LR
  subgraph Player PC
    B[Browser<br/>React single-page app]
    L[GameBazaar Launcher<br/>PowerShell helper<br/>127.0.0.1:47600]
  end
  subgraph VPS
    C[Caddy<br/>https and certificates]
    N[Node.js server<br/>server.js]
    S[(SQLite<br/>gamebazaar.sqlite)]
    F[(Disk<br/>uploaded games and covers)]
  end
  M[Email provider<br/>SMTP]
  P[Payment provider<br/>webhook]
  A[Art services<br/>Steam, SteamGridDB]

  B -- "https  /api/*  and page" --> C --> N
  B -- "local http: install, play" --> L
  L -- "https  download files with a ticket" --> C
  N --> S
  N --> F
  N -- "verification codes, alerts" --> M
  P -- "signed webhook" --> N
  N -- "cover lookup" --> A
```

**Layers**

| Layer | Responsibility | Where |
|---|---|---|
| Presentation | Pages, forms, store, library, admin panel | `client/src/*.jsx`, built to `public/index.html` |
| API | Routing, validation, authentication and authorisation, business rules | `server.js` (46 endpoints, see [API.md](API.md)) |
| Storage | Database persistence and backups | `store.js` (SQLite, with a JSON fallback) |
| Files | Streaming uploads and downloads, path safety, storage cap | `server.js` + `data/files` |
| Local agent | Installs games on the player's PC, starts them | `launcher/launcher.ps1` |
| Integrations | SMTP email, payment webhook, cover-art lookup | `server.js`, `artfinder.js` |

## 2. How the server holds data

The server keeps the working data set in memory (an object called `db`) and writes it to SQLite after every change. Reads are therefore instant, and a write is a single transaction that sends **only the rows that changed**. If the power fails mid-write, the transaction rolls back and the database stays consistent.

```mermaid
sequenceDiagram
  participant R as Request handler
  participant M as In-memory db
  participant T as store.js
  participant Q as SQLite
  R->>M: change a record (e.g. publish a game)
  R->>T: save()  (debounced 80 ms)
  T->>M: compare each row with the last written copy
  T->>Q: BEGIN
  T->>Q: INSERT or UPDATE changed rows, DELETE removed rows
  T->>Q: COMMIT  (ROLLBACK on any error)
```

Why this design: the data set is small (thousands of records, not millions), all access goes through one Node process, and it avoids a query layer between every handler and the data. SQLite still gives atomic writes, indexes, integrity checking and standard tools (`sqlite3`). On a very old Node version the same interface writes a JSON file instead, so the app still starts.

## 3. Data model

```mermaid
erDiagram
  USERS ||--o{ LIBRARIES : "owns games"
  GAMES ||--o{ LIBRARIES : "owned by"
  USERS ||--o{ PURCHASES : "order history"
  USERS ||--o{ ORDERS : "places bank orders"
  GAMES ||--o{ ORDERS : "ordered"
  GAMES ||--o{ MODS : "has mods"
  USERS ||--o{ LISTINGS : "sells (Preloved)"
  GAMES ||--o{ LISTINGS : "listed"
  USERS ||--o{ INSTALLS : "installs"
  USERS {
    text handle PK
    text role "player or admin"
    text email "indexed, unique in practice"
    text data "name, scrypt password hash, since, banned, seen"
  }
  GAMES {
    text id PK
    text title
    real price
    int listed "indexed"
    text data "publisher, genres, discount, specs, launch file, runtime flag, art"
  }
  MODS {
    text id PK
    text game_id FK
    int verified
  }
  LISTINGS {
    text id PK
    text game_id FK
    text seller FK
    text data "price, hours, completion"
  }
  ORDERS {
    text id PK
    text handle FK
    text status "AWAITING, REVIEW, PAID, REJECTED, FAILED"
    text data "reference, proof, amount"
  }
  LIBRARIES {
    text key "user handle"
    text data "list of owned games"
  }
  PURCHASES {
    text key "user handle"
    text data "paid order history"
  }
  INSTALLS {
    text key "handle:gameId"
    text data "install record"
  }
  ACTIVITY_LOG {
    int pos PK
    text data "time, admin, what they did"
  }
  META {
    text key PK
    text value "counters, settings"
  }
```

Each table also keeps the whole record as JSON in a `data` column, and the columns shown above it are copies of the fields that are searched or sorted, so they can be indexed.

**Files on disk (not in the database)**

```
data/
  gamebazaar.sqlite     database (plus -wal and -shm files while running)
  files/games/<id>/files/...   uploaded game builds
  files/mods/<id>/files/...    uploaded mods
  media/games/<id>/...         covers and screenshots
  mail.json                    email settings (mode 0600, never committed)
  sessions.json                signed-in sessions
  backups/                     daily database copies and before-delete copies
```

## 4. Key flows

### 4.1 Sign-up with email verification

```mermaid
sequenceDiagram
  actor U as Player
  participant S as Server
  participant E as Email
  U->>S: POST /api/signup (username, email, password)
  S->>S: validate, reject fake domains, check the domain can receive mail
  S->>S: hash password (scrypt), keep pending sign-up 15 minutes
  S->>E: send 6-digit code
  S-->>U: verify
  U->>S: POST /api/signup/verify (email, code)
  S->>S: max 5 tries, then create the account
  S-->>U: signed in (HttpOnly cookie)
```

### 4.2 Buying a game by bank transfer

```mermaid
sequenceDiagram
  actor U as Player
  participant S as Server
  actor A as Admin
  U->>S: POST /api/orders (game, method = bank)
  S-->>U: order, bank details and a payment reference
  U->>U: pays in a banking app
  U->>S: POST /api/orders/:id/bank-proof (screenshot, transaction id)
  A->>S: sees the order in the Admin Panel
  A->>S: POST /api/orders/:id/bank-approve
  S->>S: add game to the player's library, record the purchase
  U->>S: Library now shows the game
```

A payment provider can also call `POST /api/webhooks/{provider}` with a signed body; the signature is checked against a secret before the order is marked paid.

### 4.3 Installing with the launcher

```mermaid
sequenceDiagram
  participant W as Website
  participant L as Launcher (player's PC)
  participant S as Server
  W->>L: GET 127.0.0.1:47600/state (is it running? PC details)
  W->>S: POST /api/launcher/ticket (game)
  S-->>W: short-lived ticket, only if the player owns the game
  W->>L: POST /install (game, ticket)
  L->>S: GET /api/launcher/manifest/:id?ticket=...
  L->>S: GET /api/download/game/:id/<file> (Range requests, resumable)
  L->>L: write files, create Desktop shortcut
  W->>L: POST /play  -> opens the shortcut
```

The launcher only accepts calls from the website's own address (CORS allow-list), and only starts programs the admin registered as the game's start file.

### 4.4 Deleting a game (admin)

1. The game must be delisted first.
2. The admin types the exact title.
3. The server refuses if any player owns the game or it is on the Preloved market.
4. The database is backed up to `data/backups/before-delete-<id>.sqlite`.
5. The record, uploaded files and images are removed, and the storage figure is recomputed.

## 5. Security design

| Threat | Defence |
|---|---|
| Stolen password database | Passwords stored as salted scrypt hashes, never plain text |
| Password guessing | Login throttling per account and client address; 5 tries on every emailed code |
| Fake or typo email addresses | Format check, blocked fake domains, DNS check that the domain receives mail, and a code that must be entered |
| Session theft | Random 192-bit session token in an `HttpOnly`, `SameSite=Lax` cookie, `Secure` over https |
| Normal player calling admin functions | Every route declares `none`, `user` or `admin`; the server enforces it before the handler runs (covered by tests) |
| Path traversal in downloads and uploads | Paths are normalised and must stay inside the game's folder |
| Downloading games without owning them | Downloads need a ticket issued only to owners |
| Clickjacking and content sniffing | `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` headers |
| Abuse of the local launcher by other websites | Launcher allow-lists the site's origin |
| Secrets in the repository | `data/` is git-ignored; the email password lives only in `data/mail.json` |
| Data loss | Atomic transactions, daily backups, backup before delete |
| Direct access to the Node port | Bound to `127.0.0.1` behind Caddy; firewall allows only SSH, 80 and 443 |
| Location privacy | City lookups are off by default and only a shortened IP address is stored |

## 6. Deployment design

```mermaid
flowchart TB
  D[Domain name<br/>A record to VPS] --> FW[Firewall: 22, 80, 443]
  FW --> C[Caddy :443<br/>automatic https]
  C --> N[systemd: gamebazaar.service<br/>Node on 127.0.0.1:3000]
  N --> DATA[/var/lib/gamebazaar<br/>database, files, settings/]
  CRON[daily backup job] --> BK[/var/backups/gamebazaar/]
  DATA --> CRON
```

Steps are in [../DEPLOY.md](../DEPLOY.md).

## 7. Design decisions and trade-offs

| Decision | Alternative | Why this one |
|---|---|---|
| In-memory working set backed by SQLite | A query per request (ORM) | Simpler and faster for a small data set; still transactional and durable. Trade-off: one server process only, and memory use grows with data size. |
| One Node process | Several servers | Enough for a class project and a LAN community; avoids cache and locking problems. |
| No web framework | Express | No dependencies to install or audit. Trade-off: routing and body parsing are written by hand (about 50 lines). |
| One bundled HTML file | Separate chunks | Trivial to serve, cache and deploy. |
| Bank transfer with manual confirmation | Card gateway | Fits local payment habits; no merchant account required. Trade-off: an admin must confirm each payment. |
| PowerShell launcher | Compiled app | Nothing to install on the player's PC. Trade-off: Windows only, and less polished than a native app. |
