'use strict';
/* Test helpers: start a real GameBazaar server on a throw-away data folder, plus a tiny fake mail server. */
const { spawn } = require('node:child_process');
const net = require('node:net');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });

/* a minimal SMTP server that remembers every message it is given */
async function fakeMail() {
  const inbox = [];
  const server = net.createServer((sock) => {
    let buf = '', data = null, msg = {};
    const w = (t) => sock.write(t + '\r\n');
    w('220 fake ready');
    sock.on('data', (d) => {
      buf += d.toString();
      for (;;) {
        if (data !== null) { const i = buf.indexOf('\r\n.\r\n'); if (i < 0) return; msg.raw = buf.slice(0, i); buf = buf.slice(i + 5); data = null; inbox.push(msg); msg = {}; w('250 queued'); continue; }
        const i = buf.indexOf('\r\n'); if (i < 0) return; const l = buf.slice(0, i); buf = buf.slice(i + 2);
        if (/^EHLO/i.test(l)) sock.write('250-fake\r\n250 AUTH PLAIN\r\n');
        else if (/^AUTH PLAIN/i.test(l)) w('235 ok');
        else if (/^MAIL FROM/i.test(l)) w('250 ok');
        else if (/^RCPT TO:/i.test(l)) { msg.to = l.slice(8).replace(/[<>\s]/g, ''); w('250 ok'); }
        else if (/^DATA/i.test(l)) { data = ''; w('354 go'); }
        else if (/^QUIT/i.test(l)) { w('221 bye'); sock.end(); return; }
        else w('250 ok');
      }
    });
    sock.on('error', () => {});
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { port: server.address().port, inbox, close: () => server.close(),
    /* the newest 6-digit code sent to an address */
    codeFor: (to) => { for (let i = inbox.length - 1; i >= 0; i--) if (inbox[i].to === to) { const raw = inbox[i].raw, body = raw.split('\r\n\r\n').slice(1).join('\r\n\r\n');
        const text = /base64/i.test(raw.split('\r\n\r\n')[0]) ? Buffer.from(body.replace(/\s+/g, ''), 'base64').toString('utf8') : body;
        const m = text.match(/\b(\d{6})\b/); if (m) return m[1]; } return null; } };
}

/* start the server; returns { url, stop(), client() } */
async function startServer({ dataDir, env = {} } = {}) {
  const data = dataDir || fs.mkdtempSync(path.join(os.tmpdir(), 'gb-test-'));
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, DATA_DIR: data, PORT: String(port), HOST: '127.0.0.1', ART_AUTO: '0', NODE_OPTIONS: '--disable-warning=ExperimentalWarning', ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; child.stdout.on('data', (d) => (log += d)); child.stderr.on('data', (d) => (log += d));
  const url = 'http://127.0.0.1:' + port;
  for (let i = 0; i < 80; i++) { try { const r = await fetch(url + '/api/health'); if (r.ok) break; } catch (e) {} await new Promise((r) => setTimeout(r, 100)); if (i === 79) throw new Error('server did not start:\n' + log); }
  const stop = () => new Promise((ok) => { if (child.exitCode !== null) return ok(); child.once('exit', ok); child.kill('SIGTERM'); });
  /* a tiny browser: remembers the cookie between calls */
  const client = () => {
    let cookie = '';
    const call = async (method, p, body) => {
      const r = await fetch(url + p, { method, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
      const sc = r.headers.get('set-cookie'); if (sc && /^gb=[0-9a-f]+/.test(sc)) cookie = sc.split(';')[0];
      let json = null; try { json = await r.json(); } catch (e) {}
      return { status: r.status, json, headers: r.headers };
    };
    return { get: (p) => call('GET', p), post: (p, b) => call('POST', p, b || {}) };
  };
  return { url, data, stop, client, log: () => log };
}

/* set the admin password on a data folder before starting (same command an owner would run) */
function setAdminPassword(dataDir, pw, env = {}) {
  const r = require('node:child_process').spawnSync(process.execPath, ['server.js', 'passwd', 'Polarity', pw], { cwd: ROOT, env: { ...process.env, DATA_DIR: dataDir, NODE_OPTIONS: '--disable-warning=ExperimentalWarning', ...env }, encoding: 'utf8' });
  if (r.status !== 0) throw new Error('passwd failed: ' + r.stdout + r.stderr);
}

module.exports = { startServer, fakeMail, setAdminPassword };
