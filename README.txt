GAMEBAZAAR - local test server
==============================

Your laptop becomes the server. The site, the accounts, and every game and mod
you upload are stored on this laptop's drive. Nothing goes to the cloud.

1. START IT (host laptop)
   - Install Node.js (LTS) from https://nodejs.org  (version 18 or newer).
   - Windows: double-click start.bat      Mac/Linux: ./start.sh
   - It prints two addresses:
       http://localhost:3000            for you
       http://192.168.x.x:3000          for your friend (your laptop's network address)
   - The first time, Windows asks about the firewall. Tick "Private networks"
     and click Allow, or friends cannot reach it.

2. FRIEND'S LAPTOP (same Wi-Fi or router)
   - Open the second address in any browser. Nothing to install.
   - They need internet too: the page loads its fonts and styling from the web.

3. FRIEND ON ANOTHER NETWORK - THE EASY WAY
   Windows: double-click  start-with-link.bat  instead of start.bat.
   - First time only, it downloads the free Cloudflare tunnel tool (about 40 MB).
   - After a few seconds a box shows a link like https://word-word-word.trycloudflare.com
     and copies it to your clipboard. Send it to your friend. They just open it.
   - Keep both windows open. Closing either one stops the link.
   - A new link is made every time. Your laptop must stay on and online.
   - Mac/Linux: ./start-with-link.sh (needs cloudflared installed).
   - The free tunnel refuses any single file bigger than about 100 MB, so do big
     uploads on your own laptop at http://localhost:3000. Downloads are fine.
   The page itself needs no outside websites, only the tunnel to reach your laptop.
   (Fonts load from Google if reachable and fall back to normal fonts if not.)
   Other options (all keep the files on your laptop):
   - Second free tunnel, no download on Windows 10/11, with the server running:
       ssh -o ServerAliveInterval=30 -R 80:localhost:3000 nokey@localhost.run
     It prints a link ending in .lhr.life. Keep that window open and send the link.
   - Tailscale (free, easiest): install it on both laptops, sign in, then your
     friend opens http://<your Tailscale IP>:3000
   - Cloudflare quick tunnel: install cloudflared, run
       cloudflared tunnel --url http://localhost:3000
     and send your friend the https address it prints. It lasts while it runs.
   Do not open port 3000 on your router to the whole internet.

4. SIGN IN
   Admins are Polarity and Orbit (the second name is a placeholder).
   Only admins can upload, approve, delist and ban.
   Change a password:   node server.js passwd Polarity "new password here"
   Rename your friend:  node server.js rename Orbit TheirName
   (stop the server first, then start it again)
   Everyone else makes their own account on the sign-in screen.

5. UPLOADING A GAME AND TELLING PLAYERS WHAT TO RUN
   Admin Panel > Upload a game. Choose the build as a file or a folder.
   - "Which file starts the game": pick the .exe. If your folder has exactly one,
     it is filled in for you. If you upload a .zip, type the path inside it
     (for example MyGame/game.exe).
   - "Where players should put it": optional, for example C:\Games\MyGame.
   You can change both later: Admin Panel > Store catalogue > "Runs: ..." link.
   Players who own the game see an Install button on the game page (see the next
   section). Files are downloaded by the launcher straight into a folder, no zip.
   If you upload a single .zip, the launcher unpacks it for the player.

5c. POSTERS AND SCREENSHOTS (automatic)
   - When you upload a game with no cover, the server reads the .exe's name and
     details, finds the game on the Steam store (public API, no account) and saves
     the real poster and 3 screenshots on this computer. It also fills a blank
     description. The host PC needs internet at that moment only.
   - Admin panel > Store catalogue: under each game it says what was matched. If
     it picked nothing or the wrong game, type the game's name there and press
     "Find images". Your own uploaded cover always wins until you press that.
   - Games that are not on Steam (old or delisted ones like Max Payne 2) use
     SteamGridDB instead. It needs a free key: sign up at steamgriddb.com, open your
     profile > Preferences > API, copy the key, and paste it into the "SteamGridDB
     API key" box that appears under a game in Admin > Store catalogue (click
     "No images yet. Find them"). One key covers every game. SteamGridDB has posters
     and wide banner art but no in-game screenshots, so the banners are used.
   - Your own made-up games keep the generated cover.
   - On every start the server also looks up any game that has no images yet.

5b. THE GAMEBAZAAR LAUNCHER (Windows 10/11, nothing to install)
   - It is the store in its own window plus a small background helper. Press
     "Get launcher" in the top bar (first time only), double-click
     GameBazaar-Launcher.cmd, click Run / More info > Run anyway if Windows asks,
     and press Yes in the box that asks to connect to this site.
   - From then on the website shows live state: the top bar says "Launcher",
     game pages show Install / progress / Play / Open folder / Uninstall, and the
     Library lists what is installed. Files go straight into the games folder
     (change it in Library) and a Desktop shortcut is made. No zip.
   - Play starts the file the admin picked as "run file" when uploading.
   - The helper only listens on this PC (127.0.0.1:47600) and only for sites you
     said Yes to. Chrome/Edge may ask once to allow "local network access".
   - If something fails, send me the screenshot and
     %LOCALAPPDATA%\GameBazaar\launcher.log.


6. WHERE THINGS LIVE
   data/gamebazaar.sqlite  accounts (hashed passwords), catalogue, orders, listings
   data/files/           uploaded games and mods, stored as normal files
   data/webhook-secret.txt   the key that signs payment confirmations
   To keep files on another drive:
       Windows:  set DATA_DIR=D:\GameBazaarData  then run start.bat
       Mac/Linux: DATA_DIR=/Volumes/Big/gb ./start.sh
   To back up or move everything, copy that data folder.
   To start fresh, stop the server and delete the data folder.

7. WHAT IS REAL AND WHAT IS NOT
   Real:  accounts and sign-in, admin-only actions checked on the server, file
          uploads and downloads (only owners and admins can download), bans,
          purchases, Preloved listings, mods, and the payment webhook checks
          (signature, amount, no double-unlock).
   Not:   money. The "Backend Webhook Ping" button plays the part of JazzCash or
          NayaPay. The real addresses exist already:
              POST /api/webhooks/jazzcash   and   /api/webhooks/nayapay
          with an x-signature header (HMAC-SHA256 of the body using
          data/webhook-secret.txt). Connecting a real gateway means pointing it there.
   Plain http is fine on your home network. Before real users, put it behind
   https (a Cloudflare tunnel does that for you).

Port busy? Use another:  PORT=4000 ./start.sh     (Windows: set PORT=4000)

UPDATING WITHOUT LOSING ANYTHING
   - Your games, accounts, images and uploaded files all live in the "data" folder
     next to server.js. The zip never contains a data folder.
   - To update: unzip over your existing server folder (say yes to replace files),
     or copy your old "data" folder into the new folder before starting.
   - A new empty folder starts with sample games only. If an older data folder is
     found nearby, the start window now tells you where it is.
   - Each start also saves a copy of the database in data\backups (last 7 days).


BANK TRANSFER PAYMENTS (IBAN)
-----------------------------
Customers can pay by sending money to your bank account. You confirm each payment by hand.

Set it up (once):
  1. Sign in as an admin, open Admin Panel, find the "Payments" box at the top.
  2. Fill in the account title, bank and IBAN, then press "Save bank details".
     The IBAN is checked for typos (Pakistani IBANs are 24 characters, starting with PK).
  3. The details are saved in your data folder (gamebazaar.sqlite), not in the program files.

How a sale goes:
  - The customer presses Buy, chooses Bank transfer and sees your IBAN, the exact amount and
    a reference code (like BK-3F9A1C). They pay from their bank app, then type the transaction ID.
  - The order appears in Admin Panel > Payments > "Bank payments to confirm".
  - Open your banking app, check that the money arrived, then press "Confirm paid". The game
    unlocks in the customer's Library straight away. Press "Reject..." with a reason if it did not arrive.
  - Every confirm and reject is written to the audit log.

IMPORTANT before you take real money:
  The "Demo JazzCash and NayaPay" buttons are test buttons. While they are ON, anyone signed in
  can unlock any game for free. In the Payments box, press "Turn off" on the demo switch.
  With it off, only bank transfer works, so every unlock is a payment you confirmed.
  JazzCash and NayaPay need merchant accounts from those companies before they can be real.


EMAIL ACCOUNTS (sign-up codes, sign-in by email, forgot password)
- New accounts give an email address. Players can sign in with the username or the email.
- With email OFF (the default) accounts are created straight away. Fine for a LAN party with no internet.
- To turn it ON: sign in as an admin, open the Admin Panel, fill in the "Email" box, press Save, then
  "Send test". Gmail: turn on 2-step verification, create an App password (Google Account > Security
  > App passwords), use server smtp.gmail.com, port 465, your Gmail as the login, the App password as the password.
- With email ON, a new account must type a 6-digit code sent to its address (valid 15 minutes, 5 tries).
  "Forgot password?" on the sign-in page sends a reset code the same way.
- Settings are saved in data/mail.json on the host only. Or set MAIL_HOST, MAIL_PORT, MAIL_USER, MAIL_PASS,
  MAIL_FROM (and MAIL_SECURE=1 for a non-465 port that uses TLS from the start) before starting the server.

DELETING GAMES
- Admin Panel > Store catalogue: Delist (hides, Relist brings it back). A delisted game also has Delete;
  type the title and press Delete permanently to remove it and its files. Not allowed while any player owns it.
  A copy of the database is saved to data/backups first.
- Storage limit: 200 GB by default (start.bat sets STORAGE_CAP_GB=200).


COMMON RUNTIMES (DirectX, Visual C++ and so on, for games that will not start)
1. Make a folder with the installers (DirectX June 2010 redist, vcredist files, .NET, OpenAL...).
   Copy tools/install-all.bat into the root of that folder.
2. Admin Panel > Upload a game: title "Common Runtimes", any publisher, price 1, pick that folder,
   "Which file starts the game" = install-all.bat. Upload it.
3. In the Store catalogue, find it and press "Use as the shared runtime pack".
   It disappears from the store, and every signed-in player gets a free "Common runtimes" card in
   their Library (and a hint on their game pages). They press Install, then "Install runtimes".
4. The script asks for administrator rights once, installs everything silently and writes install-log.txt.
   Unknown installers are skipped and listed in the log. Only one pack can be active at a time.


PLAYER ACTIVITY (Admin Panel > Players and activity)
- Shows players, new today / this week, who is online now (active in the last 5 minutes), the newest accounts,
  and each person's device (for example "Android - Chrome") and place.
- Place: devices on your own network show "Local network". For people connecting over the internet the
  city and country are shown ONLY if you tick "Show the city and country players connect from". That looks each
  public address up on ipwho.is, so it needs internet and shares the address with that service. Off by default.
  Only a shortened address (203.0.113.x) is stored, never the full one.
- "Email me when someone creates an account" sends a message to the address you enter (needs Email set up).
  While the admin panel is open you also get a pop-up for each new account.


PC CHECK AND WARNING
--------------------
Before a player installs a game, GameBazaar compares their PC with the game's
system requirements and warns them if it will probably not run. The player can
still choose "I understand, install anyway". The warning says GameBazaar is not
responsible for crashes, slow performance or damage.

 * Admins set a game's requirements in Admin Panel, Store catalogue, under the
   game: "Set system requirements" (memory, free storage, graphics card,
   processor). Games with no requirements show no warning.
 * With the launcher running, the check is exact (real RAM, free disk space on
   the games drive, graphics card). Without it, the website makes a rough guess
   from the browser, and only warns about memory and graphics.
 * Phones and non-Windows devices are told these are Windows PC games.
 * Launcher version 3 sends the PC details. Players need to download and open
   the new GameBazaar-Launcher.cmd once for exact checks.


SHARING YOUR STORE ON GITHUB (the "starter" folder)
---------------------------------------------------
Your real data (accounts, uploaded games, mail.json) lives in data/ and must
never go on GitHub. To share your store setup safely, on the host PC run:

    node server.js export

This writes a starter/ folder with only the catalogue: games, mods, prices,
requirements and cover images. It leaves out accounts, passwords, emails,
orders, payment details, backups and the game files themselves. Upload starter/
along with the code.

Anyone who runs the code on a fresh PC (no data/ folder yet) gets that
catalogue automatically. The admin accounts in it have no password, so after
the first start run:  node server.js passwd Polarity <new password>

The game files are never in the starter. Upload them again from the Admin
Panel on each new host. Run the export again whenever you change the catalogue.
