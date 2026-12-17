# GameBazaar: API Reference

All endpoints live under `/api/` and speak JSON unless noted. Errors look like `{ "error": "Readable message." }` with an HTTP status (400 bad input, 401 not signed in, 403 not allowed, 404 not found, 429 too many attempts).

**Access levels**

| Level | Meaning |
|---|---|
| **public** | Anyone |
| **user** | Signed in (session cookie `gb`) |
| **admin** | Signed in as an admin; players get `403` |
| **ticket** | A short-lived download ticket from `/api/launcher/ticket`, or a signed-in owner |

There are 46 endpoints. The list below is generated from the routes in `server.js`.

## Accounts and sessions

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | public | `{ ok, engine, uptime, games, users }` for monitoring |
| GET | `/api/config` | public | `{ mail, open }`: whether email codes work and whether sign-ups are open without codes |
| POST | `/api/signup` | public | Start sign-up: `{ handle, email, password }`. Sends a 6-digit code. 403 if sign-ups are closed |
| POST | `/api/signup/verify` | public | `{ email, code }` creates the account and signs in (max 5 tries) |
| POST | `/api/signup/resend` | public | Send the code again (60 second wait) |
| POST | `/api/forgot` | public | `{ email }` sends a reset code |
| POST | `/api/reset` | public | `{ email, code, password }` sets a new password |
| POST | `/api/login` | public | `{ handle, password }` where handle can be a username or an email. Throttled |
| POST | `/api/logout` | public | Ends the session |
| GET | `/api/state` | user | Everything the page needs: me, games, library, orders, mods, listings, and (admins only) activity, mail and payment settings |

## Store, orders and payments

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/orders` | user | Create an order for a game or a Preloved listing; returns the bank details and a reference |
| POST | `/api/orders/{id}/bank-proof` | user | Attach payment proof (transaction id, screenshot) |
| POST | `/api/orders/{id}/bank-approve` | admin | Confirm payment; the game is added to the player's library |
| POST | `/api/orders/{id}/bank-reject` | admin | Reject an order |
| POST | `/api/webhooks/{provider}` | public (signed) | Payment provider callback (`jazzcash`, `nayapay`). Body must carry a valid `x-signature` HMAC |
| POST | `/api/dev/simulate-webhook` | user | Demo helper that sends a correctly signed webhook |
| POST | `/api/settings/payments` | admin | Save the bank account shown to customers |

## Preloved and Mods Hub

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/listings` | user | List a game account for sale |
| POST | `/api/listings/{id}/withdraw` | user | Take a listing down |
| POST | `/api/mods` | user | Submit a mod (needs admin review) |
| POST | `/api/mods/{id}/install` | user | Record a mod install |
| POST | `/api/mods/{id}/review` | admin | `{ ok }` verify or remove a mod |

## Game management (admin)

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/games` | admin | Create a game: `{ title, publisher, price, ... }` |
| PUT | `/api/upload/{game\|mod}/{id}?part=build\|cover\|shot&path=...` | admin | Stream one file of a build or an image; counts against the storage cap |
| POST | `/api/{game\|mod}s/{id}/finalize` | admin | Finish an upload and recount files |
| POST | `/api/games/{id}/launch` | admin | Set which file starts the game |
| POST | `/api/games/{id}/approve` | admin | Approve a game for the store |
| POST | `/api/games/{id}/listed` | admin | `{ on }` list or delist |
| POST | `/api/games/{id}/specs` | admin | Set system requirements `{ ram, disk, gpu, cpu }` (empty clears) |
| POST | `/api/games/{id}/runtime` | admin | `{ on }` make this the shared Common runtimes pack |
| POST | `/api/games/{id}/delete` | admin | `{ confirm }` permanent delete; only for delisted games nobody owns; backs up first |
| POST | `/api/games/{id}/find-art` | admin | Look up cover art for one game |
| POST | `/api/games/find-art-all` | admin | Look up art for all games without any |
| POST | `/api/art-key` | admin | Save a SteamGridDB key |
| POST | `/api/users/{handle}/ban` | admin | Ban a user |
| POST | `/api/users/{handle}/unban` | admin | Unban |

## Admin settings

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/settings/mail` | admin | Save or turn off the SMTP settings |
| POST | `/api/settings/mail/test` | admin | Send a test email |
| POST | `/api/settings/signup` | admin | `{ open }` allow sign-ups without codes (for offline use) |
| POST | `/api/settings/activity` | admin | `{ geo, notify }` location lookups and new-account email alert |

## Files and launcher

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/api/launcher/ticket` | user | `{ gameId }` returns a ticket if the player owns the game (or it is the free runtime pack) |
| GET | `/api/launcher/manifest/{id}` | ticket | File list with sizes for the launcher |
| GET | `/api/launcher/download` | user | The launcher program for this site |
| GET | `/api/files/{game\|mod}/{id}` | user | File list for the manual-download panel |
| GET | `/api/zip/{game\|mod}/{id}` | user | Whole build as one streamed zip |
| GET | `/api/download/{game\|mod}/{id}/{path}` | ticket | One file; supports `Range` for resuming |

## Example

```bash
# sign in and keep the cookie
curl -c jar -H 'Content-Type: application/json' \
     -d '{"handle":"Polarity","password":"YourPassword123"}' https://yourdomain.com/api/login

# read the catalogue
curl -b jar https://yourdomain.com/api/state | jq '.games[0].title'

# set requirements (admin)
curl -b jar -H 'Content-Type: application/json' \
     -d '{"ram":"8 GB","disk":"50 GB","gpu":"GTX 960"}' https://yourdomain.com/api/games/er/specs
```
