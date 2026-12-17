/* Talks to the GameBazaar Launcher running on this PC (a small local service on 127.0.0.1).
   The website is the interface; the launcher does what a web page cannot: write into folders, make shortcuts, start games. */
import { api } from './api.js';
const { useState, useEffect, useRef, useCallback } = React;

const BASE = 'http://127.0.0.1:47600';
async function hit(path, body, ms) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms || 3000);
  try {
    const r = await fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal });
    let j = {};
    try { j = await r.json(); } catch (e) {}
    return { status: r.status, ...j };
  } catch (e) { return null; } finally { clearTimeout(t); }
}
const b64url = (s) => btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const connectLink = () => `gamebazaar://connect/${b64url(location.origin)}`;
export const firstTimeLink = (gameId) => `/api/launcher/download?o=${encodeURIComponent(location.origin)}` + (gameId ? `&game=${encodeURIComponent(gameId)}` : '');

const START = { connected: false, allowed: false, installed: [], jobs: [], gamesDir: '', pc: null, checked: false };

export function useLauncher(on) {
  const [st, setSt] = useState(START);
  const busy = useRef(false);
  const fast = useRef(false);
  const alive = useRef(true);

  const poll = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    const r = await hit('/state');
    busy.current = false;
    if (!alive.current) return;
    if (!r) setSt((o) => (o.connected || !o.checked ? { ...START, checked: true } : o));
    else if (r.status === 403) setSt({ ...START, connected: true, allowed: false, checked: true });
    else {
      const jobs = r.jobs || [];
      fast.current = jobs.some((j) => j.state === 'starting' || j.state === 'downloading' || j.state === 'unpacking');
      setSt({ connected: true, allowed: true, installed: r.installed || [], jobs, gamesDir: r.gamesDir || '', pc: r.pc || null, checked: true });
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    if (!on) { setSt(START); return () => { alive.current = false; }; }
    let stop = false, t;
    const loop = async () => {
      if (!document.hidden) await poll();
      if (!stop) t = setTimeout(loop, fast.current ? 900 : 3500);
    };
    loop();
    const vis = () => { if (!document.hidden) poll(); };
    document.addEventListener('visibilitychange', vis);
    return () => { stop = true; alive.current = false; clearTimeout(t); document.removeEventListener('visibilitychange', vis); };
  }, [on, poll]);

  const act = async (path, body) => { const r = await hit(path, body || {}, path === '/choose-folder' ? 600000 : 8000); await poll(); return r; };
  return {
    ...st,
    refresh: poll,
    installedOf: (id) => st.installed.find((x) => x.id === id) || null,
    jobOf: (id) => st.jobs.find((j) => j.id === id) || null,
    install: async (gameId) => {
      const { token } = await api('POST', '/api/launcher/ticket', { gameId });
      fast.current = true;
      const r = await act('/install', { server: location.origin, gameId, token });
      if (!r) throw new Error('The launcher did not answer. Is it running?');
      if (r.error) throw new Error(r.error);
      return r;
    },
    cancel: (gameId) => act('/cancel', { gameId }),
    play: (gameId) => act('/play', { gameId }),
    uninstall: (gameId) => act('/uninstall', { gameId }),
    openFolder: (gameId) => act('/open-folder', { gameId }),
    chooseFolder: () => act('/choose-folder'),
  };
}
