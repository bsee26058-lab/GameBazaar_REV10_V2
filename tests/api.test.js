'use strict';
/* GameBazaar API tests. Run with:  npm test   (needs Node 18 or newer; the database tests need Node 22.5+) */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { startServer, fakeMail, setAdminPassword } = require('./helpers');

const ADMIN_PW = 'adminpass123';
const fresh = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gb-test-'));

/* ---------- accounts, sign-in and roles (email OFF) ---------- */
test('accounts, roles and sign-in', async (t) => {
  const dir = fresh(); setAdminPassword(dir, ADMIN_PW);
  const srv = await startServer({ dataDir: dir }); t.after(() => srv.stop());

  await t.test('health check is public and reports the storage engine', async () => {
    const r = await srv.client().get('/api/health');
    assert.equal(r.status, 200); assert.equal(r.json.ok, true); assert.ok(['sqlite', 'json'].includes(r.json.engine)); assert.ok(r.json.games > 0);
  });
  await t.test('security headers are sent', async () => {
    const r = await srv.client().get('/api/health');
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.equal(r.headers.get('x-frame-options'), 'SAMEORIGIN');
  });
  await t.test('the store state needs a sign-in', async () => {
    assert.equal((await srv.client().get('/api/state')).status, 401);
  });
  await t.test('wrong password is refused, right password signs in', async () => {
    const c = srv.client();
    assert.equal((await c.post('/api/login', { handle: 'Polarity', password: 'nope' })).status, 401);
    assert.equal((await c.post('/api/login', { handle: 'Polarity', password: ADMIN_PW })).status, 200);
    const s = await c.get('/api/state'); assert.equal(s.status, 200); assert.equal(s.json.me.role, 'admin');
  });
  await t.test('repeated wrong passwords get throttled', async () => {
    const c = srv.client(); let last;
    for (let i = 0; i < 12; i++) last = await c.post('/api/login', { handle: 'ghost_user', password: 'wrongwrong' + i });
    assert.equal(last.status, 429);
  });
  await t.test('sign-up is paused while email is off and the admin has not opened it', async () => {
    const r = await srv.client().post('/api/signup', { handle: 'tester_one', email: 'tester1@gmail.com', password: 'longenough1' });
    assert.equal(r.status, 403);
  });
  await t.test('an admin can open sign-ups, then a player can join', async () => {
    const a = srv.client(); await a.post('/api/login', { handle: 'Polarity', password: ADMIN_PW });
    assert.equal((await a.post('/api/settings/signup', { open: true })).status, 200);
    const p = srv.client();
    const r = await p.post('/api/signup', { handle: 'tester_one', email: 'tester1@gmail.com', password: 'longenough1' });
    assert.equal(r.status, 200);
    assert.equal((await p.get('/api/state')).json.me.handle, 'tester_one');
  });
  await t.test('fake email domains are rejected', async () => {
    for (const email of ['a@example.com', 'b@mail.test', 'c@nowhere.invalid', 'not-an-email', '@example.com'])
      assert.equal((await srv.client().post('/api/signup', { handle: 'tester_x' + Math.random().toString(36).slice(2, 6), email, password: 'longenough1' })).status, 400, email);
  });
  await t.test('short passwords and bad usernames are rejected', async () => {
    assert.equal((await srv.client().post('/api/signup', { handle: 'tester_two', email: 'two@gmail.com', password: 'short' })).status, 400);
    assert.equal((await srv.client().post('/api/signup', { handle: 'a', email: 'two@gmail.com', password: 'longenough1' })).status, 400);
  });
  await t.test('a player cannot use admin routes', async () => {
    const p = srv.client(); await p.post('/api/login', { handle: 'tester_one', password: 'longenough1' });
    assert.equal((await p.post('/api/games/er/specs', { ram: '8 GB' })).status, 403);
    assert.equal((await p.post('/api/games/er/delete', { confirm: 'x' })).status, 403);
    assert.equal((await p.post('/api/settings/signup', { open: false })).status, 403);
  });
  await t.test('players do not receive the admin activity data', async () => {
    const p = srv.client(); await p.post('/api/login', { handle: 'tester_one', password: 'longenough1' });
    assert.equal((await p.get('/api/state')).json.activity, null);
  });
  await t.test('logging out ends the session', async () => {
    const c = srv.client(); await c.post('/api/login', { handle: 'Polarity', password: ADMIN_PW });
    await c.post('/api/logout'); assert.equal((await c.get('/api/state')).status, 401);
  });
});

/* ---------- catalogue management ---------- */
test('catalogue: requirements, delete rules and runtime pack', async (t) => {
  const dir = fresh(); setAdminPassword(dir, ADMIN_PW);
  const srv = await startServer({ dataDir: dir }); t.after(() => srv.stop());
  const a = srv.client(); await a.post('/api/login', { handle: 'Polarity', password: ADMIN_PW });
  const games = async () => (await a.get('/api/state')).json.games;

  await t.test('an admin can create a game', async () => {
    const r = await a.post('/api/games', { title: 'Test Quest', publisher: 'QA Studio', price: 500 });
    assert.equal(r.status, 200); assert.ok((await games()).some((g) => g.title === 'Test Quest'));
  });
  const id = async () => (await games()).find((g) => g.title === 'Test Quest').id;

  await t.test('system requirements save, validate and clear', async () => {
    const g = await id();
    assert.equal((await a.post(`/api/games/${g}/specs`, { ram: 'lots' })).status, 400);
    assert.equal((await a.post(`/api/games/${g}/specs`, { ram: '8 GB', disk: '50 GB', gpu: 'GTX 960', cpu: 'i5' })).status, 200);
    assert.deepEqual((await games()).find((x) => x.id === g).specs, { cpu: 'i5', ram: '8 GB', gpu: 'GTX 960', disk: '50 GB' });
    assert.equal((await a.post(`/api/games/${g}/specs`, {})).status, 200);
    assert.equal((await games()).find((x) => x.id === g).specs, null);
  });
  await t.test('a listed game cannot be deleted', async () => {
    const g = await id(); await a.post(`/api/games/${g}/listed`, { on: true });
    assert.equal((await a.post(`/api/games/${g}/delete`, { confirm: 'Test Quest' })).status, 400);
  });
  await t.test('delete needs the exact title, then removes the game', async () => {
    const g = await id(); await a.post(`/api/games/${g}/listed`, { on: false });
    assert.equal((await a.post(`/api/games/${g}/delete`, { confirm: 'wrong title' })).status, 400);
    assert.equal((await a.post(`/api/games/${g}/delete`, { confirm: 'test quest' })).status, 200);
    assert.ok(!(await games()).some((x) => x.id === g));
    assert.ok(fs.readdirSync(path.join(dir, 'backups')).some((f) => f.startsWith('before-delete-' + g)), 'a backup was written first');
  });
  await t.test('a game that a player owns cannot be deleted', async () => {
    const owned = (await a.get('/api/state')).json; /* seed player ayaan_pk owns a game */
    const db = srv; void db; void owned;
    const ayaanGame = 'stardew'; await a.post(`/api/games/${ayaanGame}/listed`, { on: false });
    const r = await a.post(`/api/games/${ayaanGame}/delete`, { confirm: 'Stardew Valley' });
    assert.equal(r.status, 400); assert.match(r.json.error, /own it|Cannot delete/);
  });
  await t.test('only one shared runtime pack exists at a time', async () => {
    await a.post('/api/games', { title: 'Runtime A', publisher: 'x', price: 1 }); await a.post('/api/games', { title: 'Runtime B', publisher: 'x', price: 1 });
    const gs = await games(); const A = gs.find((g) => g.title === 'Runtime A').id, B = gs.find((g) => g.title === 'Runtime B').id;
    await a.post(`/api/games/${A}/runtime`, { on: true }); await a.post(`/api/games/${B}/runtime`, { on: true });
    const after = await games();
    assert.equal(after.find((g) => g.id === A).runtime, false); assert.equal(after.find((g) => g.id === B).runtime, true);
  });
});

/* ---------- email sign-up with a verification code ---------- */
test('email sign-up with a 6-digit code', async (t) => {
  const mail = await fakeMail(); t.after(() => mail.close());
  const dir = fresh(); setAdminPassword(dir, ADMIN_PW);
  const srv = await startServer({ dataDir: dir, env: { MAIL_HOST: '127.0.0.1', MAIL_PORT: String(mail.port), MAIL_USER: 'host@gmail.com', MAIL_PASS: 'secret', MAIL_FROM: 'GameBazaar <host@gmail.com>', MAIL_SECURE: '0' } });
  t.after(() => srv.stop());
  const email = 'newplayer@gmail.com';

  await t.test('config says email is on', async () => { assert.equal((await srv.client().get('/api/config')).json.mail, true); });
  await t.test('creating an account sends a code and does not sign in yet', async () => {
    const c = srv.client();
    const r = await c.post('/api/signup', { handle: 'new_player', email, password: 'longenough1' });
    assert.equal(r.status, 200); assert.equal(r.json.verify, true);
    assert.equal((await c.get('/api/state')).status, 401);
    assert.match(mail.codeFor(email) || '', /^\d{6}$/);
  });
  await t.test('a wrong code is refused', async () => {
    assert.equal((await srv.client().post('/api/signup/verify', { email, code: '000000' })).status, 400);
  });
  await t.test('the right code creates the account, and sign-in works by username and by email', async () => {
    const c = srv.client();
    const r = await c.post('/api/signup/verify', { email, code: mail.codeFor(email) });
    assert.equal(r.status, 200); assert.equal((await c.get('/api/state')).json.me.handle, 'new_player');
    assert.equal((await srv.client().post('/api/login', { handle: 'new_player', password: 'longenough1' })).status, 200);
    assert.equal((await srv.client().post('/api/login', { handle: email, password: 'longenough1' })).status, 200);
  });
  await t.test('the same email cannot be used twice', async () => {
    assert.equal((await srv.client().post('/api/signup', { handle: 'other_name', email, password: 'longenough1' })).status, 400);
  });
  await t.test('forgot password: emailed code resets it and the old password stops working', async () => {
    const c = srv.client(); assert.equal((await c.post('/api/forgot', { email })).status, 200);
    const code = mail.codeFor(email);
    assert.equal((await c.post('/api/reset', { email, code, password: 'brandnewpass1' })).status, 200);
    assert.equal((await srv.client().post('/api/login', { handle: 'new_player', password: 'longenough1' })).status, 401);
    assert.equal((await srv.client().post('/api/login', { handle: 'new_player', password: 'brandnewpass1' })).status, 200);
  });
});

/* ---------- the database ---------- */
test('data survives a restart', async (t) => {
  const dir = fresh(); setAdminPassword(dir, ADMIN_PW);
  let srv = await startServer({ dataDir: dir });
  let a = srv.client(); await a.post('/api/login', { handle: 'Polarity', password: ADMIN_PW });
  await a.post('/api/games', { title: 'Persist Me', publisher: 'QA', price: 777 });
  const g = (await a.get('/api/state')).json.games.find((x) => x.title === 'Persist Me').id;
  await a.post(`/api/games/${g}/specs`, { ram: '4 GB' });
  await srv.stop();
  srv = await startServer({ dataDir: dir }); t.after(() => srv.stop());
  a = srv.client(); assert.equal((await a.post('/api/login', { handle: 'Polarity', password: ADMIN_PW })).status, 200);
  const back = (await a.get('/api/state')).json.games.find((x) => x.id === g);
  assert.ok(back, 'the game is still there'); assert.equal(back.price, 777); assert.equal(back.specs.ram, '4 GB');
});

test('an old db.json is imported into SQLite without losing anything', { skip: !require('../store').available }, async (t) => {
  const seed = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'seed.json'), 'utf8'));
  seed.games[0].title = 'Imported Title';
  const dir = fresh(); fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify(seed));
  const srv = await startServer({ dataDir: dir }); t.after(() => srv.stop());
  assert.ok(fs.existsSync(path.join(dir, 'gamebazaar.sqlite')));
  assert.ok(fs.readdirSync(dir).some((f) => f.startsWith('db.json.migrated')), 'the old file was kept, renamed');
  const { DatabaseSync } = require('node:sqlite'); const s = new DatabaseSync(path.join(dir, 'gamebazaar.sqlite'));
  assert.equal(s.prepare('SELECT COUNT(*) c FROM games').get().c, seed.games.length);
  assert.equal(s.prepare('SELECT COUNT(*) c FROM users').get().c, seed.users.length);
  assert.equal(s.prepare('SELECT title FROM games ORDER BY pos LIMIT 1').get().title, 'Imported Title');
  assert.equal(s.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
});

test('the JSON fallback engine (older Node) still works', async (t) => {
  const dir = fresh(); setAdminPassword(dir, ADMIN_PW, { GB_STORE: 'json' });
  const srv = await startServer({ dataDir: dir, env: { GB_STORE: 'json' } }); t.after(() => srv.stop());
  assert.equal((await srv.client().get('/api/health')).json.engine, 'json');
  const a = srv.client(); assert.equal((await a.post('/api/login', { handle: 'Polarity', password: ADMIN_PW })).status, 200);
});
