#!/bin/sh
# Daily copy of everything that is hard to recreate: the database, covers and mail settings.
# (The uploaded game files are large; back those up separately if you need to.)
D=/var/lib/gamebazaar
B=/var/backups/gamebazaar
mkdir -p "$B"
STAMP=$(date +%Y-%m-%d)
if command -v sqlite3 >/dev/null 2>&1; then sqlite3 "$D/gamebazaar.sqlite" ".backup '$B/gamebazaar-$STAMP.sqlite'"; else cp "$D/backups/"db-*.sqlite "$B/" 2>/dev/null; fi
tar czf "$B/extras-$STAMP.tgz" -C "$D" media mail.json 2>/dev/null
find "$B" -type f -mtime +14 -delete
