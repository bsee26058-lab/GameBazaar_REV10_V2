# GameBazaar: Test Plan

## 1. Approach

| Level | How | Covers |
|---|---|---|
| Automated API tests | `npm test` (Node's built-in runner). Each run starts a real server on a throw-away database and talks to it over HTTP, with a fake mail server for the email flows | Accounts, security rules, catalogue rules, storage |
| Manual UI tests | Checklist in section 4, run in a browser | Screens, forms, the launcher, payments |
| Deployment smoke test | Checklist in section 5, run on the live server | Https, restart, backup |

The automated tests never touch real data and need no internet or email account.

## 2. Automated tests

### Accounts, roles and sign-in

| # | Test | Expected result |
|---|---|---|
| 1 | Health check is public and reports the storage engine | Passes |
| 2 | Security headers are sent | Passes |
| 3 | The store state needs a sign-in | Passes |
| 4 | Wrong password is refused, right password signs in | Passes |
| 5 | Repeated wrong passwords get throttled | Passes |
| 6 | Sign-up is paused while email is off and the admin has not opened it | Passes |
| 7 | An admin can open sign-ups, then a player can join | Passes |
| 8 | Fake email domains are rejected | Passes |
| 9 | Short passwords and bad usernames are rejected | Passes |
| 10 | A player cannot use admin routes | Passes |
| 11 | Players do not receive the admin activity data | Passes |
| 12 | Logging out ends the session | Passes |

### Catalogue: requirements, delete rules and runtime pack

| # | Test | Expected result |
|---|---|---|
| 13 | An admin can create a game | Passes |
| 14 | System requirements save, validate and clear | Passes |
| 15 | A listed game cannot be deleted | Passes |
| 16 | Delete needs the exact title, then removes the game | Passes |
| 17 | A game that a player owns cannot be deleted | Passes |
| 18 | Only one shared runtime pack exists at a time | Passes |

### Email sign-up with a 6-digit code

| # | Test | Expected result |
|---|---|---|
| 19 | Config says email is on | Passes |
| 20 | Creating an account sends a code and does not sign in yet | Passes |
| 21 | A wrong code is refused | Passes |
| 22 | The right code creates the account, and sign-in works by username and by email | Passes |
| 23 | The same email cannot be used twice | Passes |
| 24 | Forgot password: emailed code resets it and the old password stops working | Passes |

### Data survives a restart

| # | Test | Expected result |
|---|---|---|
| 25 | Data survives a restart | Passes |

### An old db.json is imported into SQLite without losing anything

| # | Test | Expected result |
|---|---|---|
| 26 | An old db.json is imported into SQLite without losing anything | Passes |

### The JSON fallback engine (older Node) still works

| # | Test | Expected result |
|---|---|---|
| 27 | The JSON fallback engine (older Node) still works | Passes |

Node counts each group as a test of its own, so the runner reports **30 tests**: 24 checks inside 3 groups, the 3 groups, and 3 stand-alone tests. All pass.

Run them with:

```bash
npm test
```

## 3. Results

| Date | Environment | Tests | Passed | Failed |
|---|---|---|---|---|
| 14 Dec 2026 | Linux, Node 22 | 30 | 30 | 0 |
| [date] | [live server] | 30 | [ ] | [ ] |

## 4. Manual test cases (browser)

Mark each as Pass or Fail when you run it.

| # | Area | Steps | Expected | Result |
|---|---|---|---|---|
| M1 | Sign-up | Create an account with a real email. Enter the 6-digit code from the email | Signed in; the code email arrives within a minute | |
| M2 | Sign-up | Try `a@example.com` | Rejected as not a real address | |
| M3 | Sign-in | Sign in with the email instead of the username | Works | |
| M4 | Forgot password | Use "Forgot password", enter the emailed code and a new password | Old password stops working; new one works | |
| M5 | Store | Search for a game; open its page | Matching games shown; page shows price and requirements | |
| M6 | Payment | As a player press Buy, choose bank transfer, add proof | Order shows as waiting for review | |
| M7 | Payment | As admin open the order and press approve | Game appears in the player's Library | |
| M8 | Library | Open a game you own | Files and install panel visible | |
| M9 | PC check | Open an owned game on a PC that is weaker than its requirements | Red warning, and Install asks for "I understand, install anyway" | |
| M10 | Launcher (Windows) | Install the launcher, press Install on a game, then Play | Files download, Desktop shortcut appears, game starts | |
| M11 | Launcher | Interrupt an install and start it again | Download resumes rather than starting over | |
| M12 | Runtimes | Press Install runtimes on the Common runtimes card | Installers run; `install-log.txt` lists the results | |
| M13 | Admin upload | Upload a small game folder and set its start file | It appears in the catalogue with its file count | |
| M14 | Admin delist | Delist then relist a game | Disappears from, then returns to, the store | |
| M15 | Admin delete | Delist a game, press Delete, type the wrong title, then the right one | Button stays disabled until the title matches; game and files are removed | |
| M16 | Admin delete | Try to delete a game a player owns | Refused with an explanation | |
| M17 | Requirements | Set requirements on a game | Shown on the game page; used by the PC check | |
| M18 | Activity | Sign in on a second device | "Online now" count rises; new accounts show in the list | |
| M19 | Roles | As a player open the admin address or call an admin API | No admin panel; API returns 403 | |
| M20 | Mobile | Open the site on a phone | Layout adapts, no sideways scrolling | |

## 5. Deployment smoke test (live server)

| # | Check | Expected | Result |
|---|---|---|---|
| D1 | Open `https://yourdomain.com` | Site loads over https with a valid certificate | |
| D2 | Open `/api/health` | `{"ok":true,"engine":"sqlite",...}` | |
| D3 | Sign in as the admin | Works | |
| D4 | Restart the service (`sudo systemctl restart gamebazaar`) | Site returns within seconds, data still there | |
| D5 | Reboot the VPS | Service starts by itself | |
| D6 | Kill the Node process (`sudo pkill node`) | systemd restarts it | |
| D7 | Try `http://SERVER_IP:3000` from outside | Not reachable (port closed) | |
| D8 | Look in `/var/backups/gamebazaar` the next day | A new backup file exists | |

