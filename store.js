'use strict';
/* GameBazaar storage layer.

   The server works on one in-memory object, `db`, because that keeps every request fast and simple.
   This file decides where that object lives on disk:

     * SQLite  (node:sqlite, Node 22.5 or newer): a real database file, data/gamebazaar.sqlite,
       with one table per kind of record, indexes, and atomic transactions.
     * JSON file (older Node): data/db.json, exactly as before, so the app still runs everywhere.

   Writes are incremental: each save compares every row with what was last written and sends only the
   rows that changed or were removed, all inside one transaction (all-or-nothing, even if the power fails).
   An existing db.json is imported into SQLite the first time the new server starts. */
const fs = require('fs');
const path = require('path');

let Sqlite = null;
if (process.env.GB_STORE !== 'json') { try { Sqlite = require('node:sqlite').DatabaseSync; } catch (e) { Sqlite = null; } }

/* array tables keep their order in `pos`; extra columns are copies of fields people filter on */
const ARRAYS = {
  users:    { table: 'users',        key: (x) => x.handle, cols: { role: (x) => x.role || null, email: (x) => (x.email ? String(x.email).toLowerCase() : null) } },
  games:    { table: 'games',        key: (x) => x.id,     cols: { title: (x) => x.title || null, price: (x) => (typeof x.price === 'number' ? x.price : null), listed: (x) => (x.listed ? 1 : 0) } },
  mods:     { table: 'mods',         key: (x) => x.id,     cols: { game_id: (x) => x.gameId || null, verified: (x) => (x.verified ? 1 : 0) } },
  listings: { table: 'listings',     key: (x) => x.id,     cols: { game_id: (x) => x.gameId || null, seller: (x) => x.seller || null } },
  orders:   { table: 'orders',       key: (x) => x.id,     cols: { handle: (x) => x.handle || x.user || null, status: (x) => x.status || null } },
};
/* object tables: db.<name>[key] = value */
const DICTS = { libs: 'libraries', ords: 'purchases', inst: 'installs' };
const KNOWN = new Set([...Object.keys(ARRAYS), ...Object.keys(DICTS), 'log']);

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users      (handle TEXT PRIMARY KEY, pos INTEGER NOT NULL, role TEXT, email TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS games      (id TEXT PRIMARY KEY, pos INTEGER NOT NULL, title TEXT, price REAL, listed INTEGER, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS mods       (id TEXT PRIMARY KEY, pos INTEGER NOT NULL, game_id TEXT, verified INTEGER, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS listings   (id TEXT PRIMARY KEY, pos INTEGER NOT NULL, game_id TEXT, seller TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders     (id TEXT PRIMARY KEY, pos INTEGER NOT NULL, handle TEXT, status TEXT, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS libraries  (key TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS purchases  (key TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS installs   (key TEXT PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity_log (pos INTEGER PRIMARY KEY, data TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS meta       (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email);
CREATE INDEX IF NOT EXISTS idx_games_listed   ON games(listed);
CREATE INDEX IF NOT EXISTS idx_mods_game      ON mods(game_id);
CREATE INDEX IF NOT EXISTS idx_listings_game  ON listings(game_id);
CREATE INDEX IF NOT EXISTS idx_orders_handle  ON orders(handle);
`;

const q = (s) => "'" + String(s).replace(/'/g, "''") + "'";

function open(dataDir, initial) {
  const jsonFile = path.join(dataDir, 'db.json');
  const sqlFile = path.join(dataDir, 'gamebazaar.sqlite');
  const useSql = !!Sqlite;
  const hadSql = fs.existsSync(sqlFile), hadJson = fs.existsSync(jsonFile);
  const fresh = useSql ? !hadSql && !hadJson : !hadJson;
  const out = { engine: useSql ? 'sqlite' : 'json', file: useSql ? sqlFile : jsonFile, fresh, imported: false };

  /* ---------------- JSON engine (older Node) ---------------- */
  if (!useSql) {
    out.db = hadJson ? JSON.parse(fs.readFileSync(jsonFile, 'utf8')) : initial();
    out.flush = () => { fs.writeFileSync(jsonFile + '.tmp', JSON.stringify(out.db)); fs.renameSync(jsonFile + '.tmp', jsonFile); };
    out.backup = (dest) => { fs.copyFileSync(jsonFile, dest + '.json'); return dest + '.json'; };
    out.exists = () => fs.existsSync(jsonFile);
    out.counts = () => ({ users: out.db.users.length, games: out.db.games.length });
    return out;
  }

  /* ---------------- SQLite engine ---------------- */
  const sql = new Sqlite(sqlFile);
  sql.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON;');
  sql.exec(SCHEMA);
  const cache = {}; /* table -> Map(key -> last written signature) */
  const sig = (pos, obj) => pos + '|' + JSON.stringify(obj);

  const load = () => {
    const db = {};
    for (const [name, spec] of Object.entries(ARRAYS)) {
      db[name] = []; cache[spec.table] = new Map();
      for (const r of sql.prepare(`SELECT * FROM ${spec.table} ORDER BY pos`).all()) {
        const obj = JSON.parse(r.data); db[name].push(obj); cache[spec.table].set(r[Object.keys(r)[0]], sig(r.pos, obj));
      }
    }
    for (const [name, table] of Object.entries(DICTS)) {
      db[name] = {}; cache[table] = new Map();
      for (const r of sql.prepare(`SELECT key, data FROM ${table}`).all()) { const v = JSON.parse(r.data); db[name][r.key] = v; cache[table].set(r.key, JSON.stringify(v)); }
    }
    db.log = []; cache.activity_log = new Map();
    for (const r of sql.prepare('SELECT pos, data FROM activity_log ORDER BY pos').all()) { db.log.push(JSON.parse(r.data)); cache.activity_log.set(r.pos, r.data); }
    cache.meta = new Map();
    for (const r of sql.prepare('SELECT key, value FROM meta').all()) { db[r.key] = JSON.parse(r.value); cache.meta.set(r.key, r.value); }
    return db;
  };

  const write = (db) => {
    sql.exec('BEGIN');
    try {
      for (const [name, spec] of Object.entries(ARRAYS)) {
        const list = db[name] || [], cur = cache[spec.table], seen = new Set();
        const colNames = Object.keys(spec.cols), keyCol = name === 'users' ? 'handle' : 'id';
        const ins = sql.prepare(`INSERT INTO ${spec.table} (${keyCol}, pos, ${colNames.join(', ')}, data) VALUES (?, ?, ${colNames.map(() => '?').join(', ')}, ?) ON CONFLICT(${keyCol}) DO UPDATE SET pos = excluded.pos, ${colNames.map((c) => `${c} = excluded.${c}`).join(', ')}, data = excluded.data`);
        list.forEach((obj, i) => {
          let k = spec.key(obj); if (k == null) k = name + '#' + i; k = String(k);
          if (seen.has(k)) k = k + '#' + i; seen.add(k);
          const s = sig(i, obj);
          if (cur.get(k) !== s) { ins.run(k, i, ...colNames.map((c) => spec.cols[c](obj)), JSON.stringify(obj)); cur.set(k, s); }
        });
        const del = sql.prepare(`DELETE FROM ${spec.table} WHERE ${keyCol} = ?`);
        for (const k of [...cur.keys()]) if (!seen.has(k)) { del.run(k); cur.delete(k); }
      }
      for (const [name, table] of Object.entries(DICTS)) {
        const obj = db[name] || {}, cur = cache[table];
        const ins = sql.prepare(`INSERT INTO ${table} (key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data`);
        for (const k of Object.keys(obj)) { const s = JSON.stringify(obj[k]); if (cur.get(k) !== s) { ins.run(k, s); cur.set(k, s); } }
        const del = sql.prepare(`DELETE FROM ${table} WHERE key = ?`);
        for (const k of [...cur.keys()]) if (!(k in obj)) { del.run(k); cur.delete(k); }
      }
      { /* the activity log is short and newest-first, so it is rewritten when it changes */
        const rows = (db.log || []).map((x) => JSON.stringify(x)), cur = cache.activity_log;
        const same = rows.length === cur.size && rows.every((s, i) => cur.get(i) === s);
        if (!same) {
          sql.exec('DELETE FROM activity_log'); cur.clear();
          const ins = sql.prepare('INSERT INTO activity_log (pos, data) VALUES (?, ?)');
          rows.forEach((s, i) => { ins.run(i, s); cur.set(i, s); });
        }
      }
      { /* everything else at the top level (counters, settings) */
        const cur = cache.meta, ins = sql.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
        for (const k of Object.keys(db)) { if (KNOWN.has(k) || db[k] === undefined) continue; const s = JSON.stringify(db[k]); if (cur.get(k) !== s) { ins.run(k, s); cur.set(k, s); } }
        const del = sql.prepare('DELETE FROM meta WHERE key = ?');
        for (const k of [...cur.keys()]) if (!(k in db)) { del.run(k); cur.delete(k); }
      }
      sql.exec('COMMIT');
    } catch (e) { try { sql.exec('ROLLBACK'); } catch (e2) {} throw e; }
  };

  if (hadSql) out.db = load();
  else {
    for (const spec of Object.values(ARRAYS)) cache[spec.table] = new Map();
    for (const t of Object.values(DICTS)) cache[t] = new Map();
    cache.activity_log = new Map(); cache.meta = new Map();
    if (hadJson) { out.db = JSON.parse(fs.readFileSync(jsonFile, 'utf8')); out.imported = true; }
    else out.db = initial();
    for (const n of Object.keys(ARRAYS)) out.db[n] = out.db[n] || [];
    for (const n of Object.keys(DICTS)) out.db[n] = out.db[n] || {};
    out.db.log = out.db.log || [];
    write(out.db);
    if (out.imported) { try { fs.renameSync(jsonFile, jsonFile + '.migrated-' + new Date().toISOString().slice(0, 10)); } catch (e) {} }
  }
  out.flush = () => write(out.db);
  out.backup = (dest) => { try { fs.rmSync(dest + '.sqlite', { force: true }); } catch (e) {} sql.exec('VACUUM INTO ' + q(dest + '.sqlite')); return dest + '.sqlite'; };
  out.exists = () => fs.existsSync(sqlFile);
  out.counts = () => ({ users: sql.prepare('SELECT COUNT(*) c FROM users').get().c, games: sql.prepare('SELECT COUNT(*) c FROM games').get().c });
  out.sql = sql;
  return out;
}

module.exports = { open, available: !!Sqlite };
