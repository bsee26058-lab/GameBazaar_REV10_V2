import { Ctx, useApp, sale, Ic, Chip, Art, Logo } from './lib.jsx';
import { api } from './api.js';
import { useLauncher } from './launcher.js';
import { AuthScreen } from './auth.jsx';
import { browserPc } from './pc.jsx';
import { Store, GamePage, Preloved, Library, ModsHub } from './views.jsx';
import { Admin } from './admin.jsx';
import { Checkout, SellModal } from './modals.jsx';

const { useState, useEffect, useRef, useMemo } = React;

const TABS = [['store', 'Store'], ['preloved', 'Preloved'], ['library', 'Library'], ['mods', 'Mods Hub'], ['admin', 'Admin Panel']];

const parseHash = () => {
  let h = '';
  try { h = (location.hash || '').slice(1); } catch (e) {}
  if (h.startsWith('game-')) return { name: 'game', id: h.slice(5) };
  if (TABS.some(([k]) => k === h)) return { name: h };
  return { name: 'store' };
};

function CurrencyMenu() {
  const A = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const d = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const k = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', d); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', d); document.removeEventListener('keydown', k); };
  }, [open]);
  const opts = [['PKR', 'Pakistani Rupee', 'Local wallets'], ['USD', 'US Dollar', 'Display only'], ['EUR', 'Euro', 'Display only']];
  return (
    <div className="relative" ref={ref}>
      <button id="cur-btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-line hover:border-mute text-sm font-medium">
        <Ic n="globe" s={15} className="text-mute" />{A.cur}<Ic n="down" s={14} className="text-mute" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-72 bg-panel border border-line rounded-md shadow-xl z-50 p-2" role="listbox" aria-label="Currency">
          <div className="px-2 py-1.5 text-xs text-mute">Detected from your IP: <span className="text-txt">Pakistan</span>. Prices default to PKR.</div>
          {opts.map(([c, name, note]) => (
            <button key={c} role="option" aria-selected={A.cur === c} onClick={() => { A.setCur(c); setOpen(false); }}
              className={'w-full flex items-center justify-between px-2 py-2 rounded text-left text-sm hover:bg-raise ' + (A.cur === c ? 'text-pink' : '')}>
              <span><span className="font-semibold">{c}</span> <span className="text-mute">{name}</span></span>
              <span className="text-[11px] text-mute">{A.cur === c ? '✓' : note}</span>
            </button>
          ))}
          <div className="px-2 pt-1.5 mt-1 border-t border-line text-[11px] text-mute">JazzCash and NayaPay always charge in PKR.{A.isAdmin ? ' Admin note: rates are fixed for this demo.' : ''}</div>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const A = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const d = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', d);
    return () => document.removeEventListener('mousedown', d);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <button id="user-btn" onClick={() => setOpen(!open)} aria-expanded={open} className="w-8 h-8 rounded-full bg-raise border border-pink/60 text-pink font-tech font-bold text-sm" aria-label="Account menu">{A.profile.name.slice(0, 2).toUpperCase()}</button>
      {open && (
        <div className="absolute right-0 mt-2 w-56 bg-panel border border-line rounded-md shadow-xl z-50 p-2">
          <div className="px-2 py-1.5"><div className="font-semibold truncate">{A.profile.name}</div><div className="text-xs text-mute">@{A.profile.handle} {A.isAdmin && <Chip tone="pink">Admin</Chip>}</div></div>
          <button className="w-full text-left px-2 py-2 rounded text-sm hover:bg-raise" onClick={() => { setOpen(false); A.go('library'); }}>Profile and library</button>
          <button id="signout-btn" className="w-full text-left px-2 py-2 rounded text-sm hover:bg-raise text-rose" onClick={() => { setOpen(false); A.logout(); }}>Sign out</button>
        </div>
      )}
    </div>
  );
}

function LauncherChip() {
  const A = useApp();
  const L = A.L;
  const job = L.jobs.find((j) => j.state === 'downloading' || j.state === 'unpacking' || j.state === 'starting');
  const ok = L.connected && L.allowed;
  if (!L.checked) return null;
  const pct = job && job.total > 0 ? Math.round((job.done / job.total) * 100) : 0;
  const title = job ? 'Downloading ' + ((A.gameMap[job.id] && A.gameMap[job.id].title) || job.id) : ok ? 'GameBazaar Launcher is connected' : 'Launcher not connected';
  return (
    <button id="nav-launcher" onClick={() => A.go('library')} title={title} aria-label={title} className="flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-line text-[13px] text-mute hover:text-txt hover:border-mute">
      <span className={'w-2 h-2 rounded-full ' + (job ? 'bg-pink' : ok ? 'bg-aqua' : 'bg-mute')} aria-hidden="true" />
      <span className="hidden md:inline tabular-nums">{job ? (job.total > 0 ? pct + '%' : 'Starting') : ok ? 'Launcher' : 'Get launcher'}</span>
    </button>
  );
}

function Nav() {
  const A = useApp();
  const [sq, setSq] = useState('');
  const cnt = { preloved: A.listings.length, library: A.library.length };
  const search = (e) => {
    e.preventDefault();
    A.setStoreQ(sq.trim());
    A.go('store');
    setTimeout(() => { const el = document.getElementById('browse'); if (el) el.scrollIntoView(); }, 60);
  };
  return (
    <header className="sticky z-40 hdr" style={{ top: 'env(safe-area-inset-top, 0px)' }}>
      <div className="wrap flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
        <button onClick={() => A.go('store')} className="flex items-center shrink-0 py-1" aria-label="GameBazaar home">
          <Logo />
        </button>
        <div className="flex items-center gap-2 ml-auto lg:order-last">
          <LauncherChip />
          {A.isAdmin && <button id="nav-upload" onClick={() => A.go('admin')} className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 border-2 border-pink text-pink font-tech text-[17px] uppercase tracking-wider font-semibold hover:bg-pink hover:text-[#14102e]"><Ic n="plus" s={15} /><span className="hidden 2xl:inline">Upload</span></button>}
          <CurrencyMenu />
          <UserMenu />
        </div>
        <form onSubmit={search} role="search" className="order-3 lg:order-none w-full lg:w-36 flex overflow-hidden border-2 border-line focus-within:border-pink bg-panel">
          <label className="flex-1 min-w-0"><span className="sr-only">Search the store</span>
            <input id="nav-search" className="w-full bg-transparent px-3 py-1.5 text-sm placeholder:text-mute/70 focus:outline-none" placeholder="Search" value={sq} onChange={(e) => setSq(e.target.value)} />
          </label>
          <button type="submit" aria-label="Search" className="px-3 bg-pink text-[#1a0536] flex items-center"><Ic n="search" s={16} /></button>
        </form>
        <nav className="order-last w-full lg:order-none lg:w-auto lg:flex-1 flex flex-wrap lg:flex-nowrap gap-0.5 sm:gap-1 lg:overflow-x-auto no-scrollbar" aria-label="Main">
          {TABS.filter(([k]) => k !== 'admin' || A.isAdmin).map(([k, label]) => {
            const on = A.view.name === k || (k === 'store' && A.view.name === 'game');
            return (
              <button key={k} onClick={() => A.go(k)} aria-current={on ? 'page' : undefined}
                className={'px-2 sm:px-2.5 py-1 font-tech text-[14px] sm:text-[17px] font-semibold uppercase tracking-wide whitespace-nowrap flex items-center gap-1 sm:gap-1.5 ' + (on ? 'bg-pink text-[#14102e]' : 'text-mute hover:text-txt hover:bg-panel')}>
                {label}
                {cnt[k] != null && <span className={'text-[12px] px-1.5 tabular-nums bg-ink ' + (k === 'preloved' ? 'text-sun' : 'text-txt')}>{cnt[k]}</span>}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

const EMPTY = { activity: null, mail: null, pay: { demo: true, bank: null }, bankQueue: [], storage: null, me: null, users: [], games: [], mods: [], listings: [], library: [], orders: [], installed: {}, log: [] };

function App() {
  const [view, setView] = useState(parseHash);
  const [cur, setCur] = useState('PKR');
  const [S, setS] = useState(null);
  const [booted, setBooted] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [sellEntry, setSellEntry] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [plQuery, setPlQuery] = useState('');
  const [storeQ, setStoreQ] = useState('');
  const [hl, setHl] = useState(null);
  const [fresh, setFresh] = useState(null);
  const tt = useRef(null);

  const D = S || EMPTY;
  const L = useLauncher(!!(S && S.me));
  const me = D.me ? D.me.handle : null;
  const storage = D.storage;
  const games = D.games, pay = D.pay || { demo: true, bank: null }, bankQueue = D.bankQueue || [], mods = D.mods, users = D.users, library = D.library, orders = D.orders, installed = D.installed, log = D.log;
  const gameMap = useMemo(() => Object.fromEntries(games.map((g) => [g.id, g])), [games]);
  const userMap = useMemo(() => Object.fromEntries(users.map((u) => [u.handle, u])), [users]);
  const profile = D.me || { name: '?', handle: '', since: '2026-01-01', trades: 0, bans: 0, role: 'player' };
  const isAdmin = profile.role === 'admin';
  const listings = D.listings.map((l) => ({ ...l, mine: l.seller === me, since: userMap[l.seller]?.since || l.since, bans: userMap[l.seller]?.bans || 0 }));
  const owned = useMemo(() => new Set(library.map((e) => e.gameId)), [library]);

  const refresh = async () => {
    try { const s = await api('GET', '/api/state'); setS(s); return s; }
    catch (e) { if (e.status === 401) setS(null); throw e; }
  };
  useEffect(() => { refresh().catch(() => {}).finally(() => setBooted(true)); }, []);
  useEffect(() => { document.documentElement.classList.toggle('y2k-on', !!me); }, [me]);
  useEffect(() => {
    const h = () => setView(parseHash());
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  /* admins get a heads-up when a new account appears */
  const seenPlayers = useRef(null);
  useEffect(() => {
    const a = D.activity; if (!a) { seenPlayers.current = null; return; }
    if (seenPlayers.current !== null && a.total > seenPlayers.current && a.recent[0]) toast('New account: @' + a.recent[0].handle + ' (' + a.total + ' players)');
    seenPlayers.current = a.total;
  }, [D.activity ? D.activity.total : null]);
  /* keep the page fresh when other people buy, list or get banned */
  useEffect(() => {
    if (!me) return;
    const t = setInterval(() => { if (!document.hidden) refresh().catch(() => {}); }, 15000);
    return () => clearInterval(t);
  }, [me]);
  useEffect(() => { if (hl) { const t = setTimeout(() => setHl(null), 4500); return () => clearTimeout(t); } }, [hl]);
  useEffect(() => { if (fresh) { const t = setTimeout(() => setFresh(null), 4500); return () => clearTimeout(t); } }, [fresh]);

  const toast = (m) => { setToastMsg(m); clearTimeout(tt.current); tt.current = setTimeout(() => setToastMsg(null), 3200); };
  const go = (name, id) => {
    setView(id ? { name, id } : { name });
    try { location.hash = id ? name + '-' + id : name; } catch (e) {}
    window.scrollTo(0, 0);
  };
  /* run an API call, then reload state; show the server's message if it refuses */
  const act = async (fn, okMsg) => {
    try { const r = await fn(); await refresh(); if (okMsg) toast(okMsg); return r; }
    catch (e) { toast(e.message || 'Something went wrong.'); if (e.status === 401) setS(null); return null; }
  };
  const signedIn = async () => { await refresh(); setView(parseHash()); window.scrollTo(0, 0); };
  const logout = async () => { try { await api('POST', '/api/logout'); } catch (e) {} setCheckout(null); setSellEntry(null); setS(null); setPlQuery(''); try { location.hash = 'store'; } catch (e) {} setView({ name: 'store' }); };

  const startCheckout = (kind, gameId, listingId) => {
    const g = gameMap[gameId];
    if (kind === 'preloved') { const l = listings.find((x) => x.id === listingId); setCheckout({ kind, gameId, listingId, amount: l.price, seller: l.seller }); }
    else setCheckout({ kind, gameId, amount: sale(g) });
  };
  const afterOrder = async (co) => { await refresh().catch(() => {}); setFresh(co.gameId); };

  const openSell = (entry) => setSellEntry(entry);
  const listGame = async (entry, price) => {
    const r = await act(() => api('POST', '/api/listings', { gameId: entry.gameId, price }));
    if (!r) return;
    setHl(r.id); setPlQuery(''); go('preloved');
    toast(`${gameMap[entry.gameId].title} is now listed on Preloved.`);
  };
  const withdraw = async (id) => {
    const l = listings.find((x) => x.id === id);
    if (!l) return;
    const r = await act(() => api('POST', `/api/listings/${id}/withdraw`), `${gameMap[l.gameId].title} is back in your Library.`);
    if (r) setFresh(l.gameId);
  };

  const approveGame = (id) => act(() => api('POST', `/api/games/${id}/approve`), `${gameMap[id].title} approved and live.`);
  const deleteGame = async (id, confirm) => { const t = gameMap[id].title; try { await api('POST', `/api/games/${id}/delete`, { confirm }); await refresh(); toast(`${t} was deleted permanently.`); return true; } catch (e) { toast(e.message); return false; } };
  const setListed = (id, on) => act(() => api('POST', `/api/games/${id}/listed`, { on }), `${gameMap[id].title} ${on ? 'relisted' : 'delisted'}.`);
  const verifyMod = (id, ok) => act(() => api('POST', `/api/mods/${id}/review`, { ok }));
  const toggleMod = (id) => {
    const m = mods.find((x) => x.id === id);
    return act(() => api('POST', `/api/mods/${id}/install`), installed[id] ? `${m.name} removed.` : `${m.name} installed.`);
  };
  const banUser = (handle, reason) => act(() => api('POST', `/api/users/${encodeURIComponent(handle)}/ban`, { reason }), `@${handle} is banned.`);
  const unbanUser = (handle) => act(() => api('POST', `/api/users/${encodeURIComponent(handle)}/unban`), `@${handle} can sign in again.`);

  const A = { pc: L.connected && L.allowed && L.pc ? { ...L.pc, source: 'launcher', windows: true } : browserPc(), activity: D.activity || null, runtimePack: games.find((x) => x.runtime && x.hasBuild) || null, setRuntime: (id, on) => act(() => api('POST', `/api/games/${id}/runtime`, { on }), on ? `${gameMap[id].title} is now the shared runtime pack.` : 'Runtime pack removed.'), mail: D.mail || null, pay, bankQueue, view, go, cur, setCur, games, gameMap, mods, library, listings, orders, installed, owned, me, users, isAdmin, log, plQuery, setPlQuery, storeQ, setStoreQ, hl, fresh, profile, logout, refresh, storage, L,
    startCheckout, afterOrder, openSell, listGame, withdraw, approveGame, setListed, deleteGame, verifyMod, toggleMod, banUser, unbanUser, toast };

  if (!booted) return <div className="min-h-[100vh] flex items-center justify-center text-mute text-sm">Connecting to the server…</div>;
  if (!me) return <AuthScreen onDone={signedIn} />;

  let page;
  if (view.name === 'game') page = <GamePage key={view.id} id={view.id} />;
  else if (view.name === 'preloved') page = <Preloved />;
  else if (view.name === 'library') page = <Library />;
  else if (view.name === 'mods') page = <ModsHub />;
  else if (view.name === 'admin' && isAdmin) page = <Admin />;
  else page = <Store />;

  return (
    <Ctx.Provider value={A}>
      <Nav />
      <main className="wrap py-6">{page}</main>
      <footer className="wrap pb-10 pt-10 text-xs text-mute">
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          {A.isAdmin && <span>Admin note: test server. Payments are simulated, everything else is saved on the host computer.</span>}
          <span>Retail price, zero markup · Preloved split 65 / 25 / 10 · No region locks</span>
        </div>
      </footer>
      {checkout && <Checkout co={checkout} onClose={() => setCheckout(null)} />}
      {sellEntry && <SellModal entry={sellEntry} onClose={() => setSellEntry(null)} />}
      {toastMsg && <div role="status" className="fixed left-1/2 -translate-x-1/2 bottom-5 z-[80] bg-raise border border-line text-sm px-4 py-2.5 rounded-md shadow-xl max-w-[90vw]" style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}>{toastMsg}</div>}
    </Ctx.Provider>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
