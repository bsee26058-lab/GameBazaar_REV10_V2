import { api } from './api.js';
import { Y2KBanner } from './banner.jsx';
import { connectLink, firstTimeLink } from './launcher.js';
import { PcCheck, pcIssues, DISCLAIMER } from './pc.jsx';
import { Shot, Ctx, useApp, money, sale, dateStr, ageStr, monthsBetween, split, ratingLabel, hash, Cover, Ic, B1, B2, B3, INP, Chip, Disc, SectionHead, Bar, suggest } from './lib.jsx';

const { useState, useMemo, useEffect } = React;

/* ---------- shared bits ---------- */
export function Price({ g, big = false }) {
  const { cur } = useApp();
  return (
    <div className="flex items-center gap-2 flex-wrap tabular-nums">
      <Disc v={g.disc} big={big} />
      {g.disc > 0 && <span className="text-mute line-through text-xs">{money(g.price, cur)}</span>}
      <span className={'font-semibold text-txt ' + (big ? 'text-xl' : '')}>{money(sale(g), cur)}</span>
    </div>
  );
}

export function GameCard({ g }) {
  const A = useApp();
  const owned = A.owned.has(g.id);
  return (
    <button onClick={() => A.go('game', g.id)} className="group text-left min-w-0 flex flex-col" title={g.title}>
      <div className="relative overflow-hidden rounded-md border border-line group-hover:border-pink/60 transition-colors">
        <Cover g={g} />
        <div className="absolute top-2 left-2 flex gap-1 flex-wrap">
          {owned && <Chip tone="pink" className="bg-ink/75 rounded">In library</Chip>}
          {g.lowEnd && !owned && <Chip tone="aqua" className="bg-ink/75 rounded">4 GB ready</Chip>}
        </div>
      </div>
      <div className="pt-2 flex flex-col gap-1">
        {g.image && <span className="text-[13px] font-semibold leading-tight truncate">{g.title}</span>}
        <span className="text-[12px] text-mute truncate">{g.publisher}</span>
        <Price g={g} />
      </div>
    </button>
  );
}

/* ---------- files stored on the host computer ---------- */
const fmtB = (b) => (b >= 1e9 ? +(b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');
function Downloads({ kind, id, label }) {
  const [files, setFiles] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open || files) return;
    api('GET', `/api/files/${kind}/${id}`).then((r) => setFiles(r.files)).catch((e) => setErr(e.message));
  }, [open]);
  const href = (p) => `/api/download/${kind}/${id}/` + p.split('/').map(encodeURIComponent).join('/');
  return (
    <div className="mt-2">
      <button className={B2 + ' !py-1 !px-3 text-[13px]'} onClick={() => setOpen(!open)} aria-expanded={open}><Ic n="dl" s={14} />{open ? 'Hide files' : label}</button>
      {open && (
        <div className="mt-2 border border-line rounded bg-ink/40 max-h-64 overflow-y-auto divide-y divide-line">
          {err && <div className="p-3 text-sm text-rose">{err}</div>}
          {!files && !err && <div className="p-3 text-sm text-mute">Loading…</div>}
          {files && files.length === 0 && <div className="p-3 text-sm text-mute">No files were uploaded yet.</div>}
          {files && files.map((f) => (
            <a key={f.path} href={href(f.path)} download className="flex justify-between gap-3 px-3 py-2 text-[13px] hover:bg-raise">
              <span className="truncate text-txt">{f.path}</span><span className="text-mute tabular-nums shrink-0">{fmtB(f.size)}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- launcher: install, progress, play. The website is the interface, the launcher does the PC work ---------- */
function Progress2({ job }) {
  const pct = job.total > 0 ? Math.min(100, (job.done / job.total) * 100) : 0;
  return (
    <div className="mt-2" role="status">
      <div className="flex justify-between gap-3 text-[13px] mb-1">
        <span className="text-txt">{job.state === 'unpacking' ? 'Unpacking…' : job.state === 'starting' ? 'Starting…' : 'Downloading…'}</span>
        <span className="text-mute tabular-nums">{fmtB(job.done || 0)} of {fmtB(job.total || 0)}{job.speed > 0 ? ' · ' + fmtB(job.speed) + '/s' : ''}</span>
      </div>
      <div className="h-2.5 bg-ink border border-line"><div className="h-full bg-pink" style={{ width: pct + '%' }} /></div>
    </div>
  );
}

export function LauncherControls({ g, size, compact }) {
  const A = useApp();
  const L = A.L;
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [warn, setWarn] = useState(false);
  const issues = pcIssues(g, A.pc);
  const inst = L.installedOf(g.id);
  const job = L.jobOf(g.id);
  const active = job && (job.state === 'starting' || job.state === 'downloading' || job.state === 'unpacking');
  const run = async (fn) => { setBusy(true); setMsg(''); try { await fn(); } catch (e) { setMsg(e.message); } setBusy(false); };
  const connect = () => { window.__lastLauncherUrl = connectLink(); window.location.href = connectLink(); setMsg('If your browser asks, choose "Open GameBazaar Launcher". The launcher may ask you to allow this website.'); };
  const btn = compact ? ' !px-3 !py-1.5 text-[13px]' : '';

  if (!L.checked) return <p className="text-sm text-mute mt-1">Looking for the launcher…</p>;
  if (!L.connected || !L.allowed) {
    return (
      <div>
        <p className="text-sm text-mute mt-1">{L.connected ? 'The launcher is running but has not been allowed to work with this website yet.' : 'The GameBazaar Launcher is not running on this PC.'}</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <button id="gf-connect" className={B1 + btn} onClick={connect}><Ic n="bolt" s={15} />{L.connected ? 'Allow this website' : 'Open launcher'}</button>
          <a id="gf-first" className={B2 + btn + ' no-underline'} href={firstTimeLink(g.id)}><Ic n="dl" s={15} />First time? Get the launcher</a>
        </div>
        {msg && <p role="status" className="text-[13px] text-sun mt-2">{msg}</p>}
        {!compact && <p className="text-[12px] text-mute mt-2">Windows 10 or 11. Download it once, double-click it (choose Run if Windows asks) and it opens GameBazaar in its own window.</p>}
      </div>
    );
  }
  if (active) {
    return (
      <div>
        <Progress2 job={job} />
        <button id="gf-pause" className={B2 + ' mt-2' + btn} disabled={busy} onClick={() => run(() => L.cancel(g.id))}>Pause</button>
      </div>
    );
  }
  if (job && job.state === 'error') {
    return (
      <div>
        <p className="text-sm text-rose mt-1">{job.error || 'The install stopped.'}</p>
        <div className="flex gap-2 mt-2">
          <button className={B1 + btn} disabled={busy} onClick={() => run(() => L.install(g.id))}>Try again</button>
          <button className={B2 + btn} disabled={busy} onClick={() => run(() => L.cancel(g.id))}>Dismiss</button>
        </div>
      </div>
    );
  }
  if (job && job.state === 'cancelled') {
    return (
      <div>
        <p className="text-sm text-mute mt-1">Paused at {fmtB(job.done || 0)} of {fmtB(job.total || 0)}.</p>
        <div className="flex gap-2 mt-2">
          <button id="gf-resume" className={B1 + btn} disabled={busy} onClick={() => run(() => L.install(g.id))}><Ic n="dl" s={15} />Resume</button>
          <button className={B2 + btn} disabled={busy} onClick={() => run(() => L.cancel(g.id))}>Dismiss</button>
        </div>
      </div>
    );
  }
  if (inst) {
    return (
      <div>
        <div className="flex flex-wrap gap-2 mt-2">
          <button id="gf-play" className={B1 + btn} disabled={busy || !inst.exe} onClick={() => run(() => L.play(g.id))}><Ic n="play" s={15} />{g.runtime ? 'Install runtimes' : 'Play'}</button>
          <button className={B2 + btn} disabled={busy} onClick={() => run(() => L.openFolder(g.id))}><Ic n="folder" s={15} />Open folder</button>
          <button id="gf-uninstall" className={B2 + btn} disabled={busy} onClick={() => { if (window.confirm(`Delete ${g.title} from this PC? Your license stays, you can install it again.`)) run(() => L.uninstall(g.id)); }}>Uninstall</button>
        </div>
        {!compact && <p className="text-[12px] text-mute mt-2 break-all">Installed in <span className="font-mono text-txt">{inst.dir}</span>{inst.exe || !A.isAdmin ? '' : ' (admin note: no launch file is set for this game)'}</p>}
        {msg && <p role="status" className="text-[13px] text-sun mt-2">{msg}</p>}
      </div>
    );
  }
  return (
    <div>
      {warn && issues.length > 0 && (
        <div role="alertdialog" aria-label="Your PC may not run this game" className="mt-2 border border-rose/50 bg-rose/10 rounded-md p-3 text-sm" id="gf-warn">
          <div className="font-semibold text-rose">Your PC may not run {g.title}</div>
          <ul className="mt-1.5 space-y-1">{issues.map((i) => <li key={i.k}><span className="font-medium">{i.t}.</span> <span className="text-txt/85">{i.d}</span></li>)}</ul>
          <p className="text-[12px] text-mute mt-2">{DISCLAIMER}</p>
          <div className="flex gap-2 mt-3 flex-wrap">
            <button id="gf-install-anyway" className={B3 + btn} disabled={busy} onClick={() => { setWarn(false); run(() => L.install(g.id)); }}>I understand, install anyway</button>
            <button className={B2 + btn} onClick={() => setWarn(false)}>Cancel</button>
          </div>
        </div>
      )}
      {!(warn && issues.length > 0) && <button id="gf-install" className={B1 + ' mt-2' + btn} disabled={busy} onClick={() => (issues.length ? setWarn(true) : run(() => L.install(g.id)))}><Ic n="dl" s={15} />Install{size ? ' \u00b7 ' + fmtB(size) : ''}</button>}
      {msg && <p role="status" className="text-[13px] text-rose mt-2">{msg}</p>}
    </div>
  );
}

function GameFiles({ g }) {
  const A = useApp();
  const [files, setFiles] = useState(null);
  const [err, setErr] = useState('');
  const [all, setAll] = useState(false);
  useEffect(() => { api('GET', `/api/files/game/${g.id}`).then((r) => setFiles(r.files)).catch((e) => setErr(e.message)); }, [g.id, g.build]);
  const href = (p) => `/api/download/game/${g.id}/` + p.split('/').map(encodeURIComponent).join('/');
  const total = files ? files.reduce((n, f) => n + f.size, 0) : 0;
  const ready = files && files.length > 0;
  const inst = A.L.installedOf(g.id);
  const num = 'w-7 h-7 shrink-0 flex items-center justify-center bg-pink text-[#14102e] font-tech font-bold text-lg';
  return (
    <section>
      <h2 className="font-display uppercase tracking-widest text-sm mb-2">Play this game</h2>
      <div className="border-2 border-line bg-panel rounded-md divide-y divide-line">
        <div className="p-4 flex gap-3">
          <span className={num}>1</span>
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{inst ? 'Installed' : 'Install with the GameBazaar Launcher'}</div>
            {err && <p className="text-sm text-rose mt-1">{err}</p>}
            {!files && !err && <p className="text-sm text-mute mt-1">Checking files…</p>}
            {files && files.length === 0 && <p className="text-sm text-mute mt-1">The files have not been uploaded yet.</p>}
            {ready && <LauncherControls g={g} size={total} />}
          </div>
        </div>
        <div className="p-4 flex gap-3">
          <span className={num}>2</span>
          <div className="min-w-0">
            <div className="font-semibold">It puts everything in place</div>
            <p className="text-sm text-mute mt-1">Files go straight into your GameBazaar games folder (you can change it in Library), and a shortcut called <span className="text-txt">{g.title}</span> appears on your Desktop. No zip files, nothing to unpack.</p>
          </div>
        </div>
        <div className="p-4 flex gap-3">
          <span className={num}>3</span>
          <div className="min-w-0">
            <div className="font-semibold">Press Play</div>
            {g.launch ? <p className="text-sm mt-1">Here, or from the Desktop shortcut. It starts <span className="font-mono bg-sun text-[#14102e] font-semibold px-1.5 py-0.5 break-all">{g.launch}</span></p> : <p className="text-sm text-mute mt-1">{A.isAdmin ? 'Admin note: set which file starts this game in the catalogue.' : 'This game is not ready to launch yet. Please check back soon.'}</p>}
          </div>
        </div>
      </div>
      {ready && (
        <div className="mt-2">
          <button className="text-[13px] text-mute hover:text-txt underline" onClick={() => setAll(!all)} aria-expanded={all}>{all ? 'Hide' : 'Show'} manual downloads ({files.length} file{files.length > 1 ? 's' : ''})</button>
          {all && (
            <div className="mt-2 border border-line rounded bg-ink/40 max-h-64 overflow-y-auto divide-y divide-line">
              {files.map((f) => (
                <a key={f.path} href={href(f.path)} download className="flex justify-between gap-3 px-3 py-2 text-[13px] hover:bg-raise">
                  <span className="truncate text-txt">{f.path}{g.launch && f.path === g.launch && <span className="ml-2 bg-sun text-[#14102e] text-[11px] font-bold px-1.5 py-px uppercase">Run this</span>}</span><span className="text-mute tabular-nums shrink-0">{fmtB(f.size)}</span>
                </a>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* Library page: launcher status, install folder, downloads and installed games */
function LauncherPanel() {
  const A = useApp();
  const L = A.L;
  const [busy, setBusy] = useState(false);
  const jobs = L.jobs.filter((j) => j.state !== 'done');
  return (
    <section id="launcher-panel" className="border border-line bg-panel rounded-md">
      <div className="p-4 flex flex-wrap items-center gap-3">
        <Ic n="bolt" s={18} className={L.connected && L.allowed ? 'text-aqua' : 'text-mute'} />
        <div className="min-w-0">
          <div className="font-semibold">GameBazaar Launcher <span className={'text-[12px] ml-1 ' + (L.connected && L.allowed ? 'text-aqua' : 'text-mute')}>{!L.checked ? 'checking…' : L.connected && L.allowed ? 'connected' : L.connected ? 'needs permission' : 'not running'}</span></div>
          {L.connected && L.allowed
            ? <div className="text-[12px] text-mute break-all">Games install into <span className="font-mono text-txt">{L.gamesDir}</span></div>
            : <div className="text-[12px] text-mute">Installs games into a folder, makes Desktop shortcuts and starts them.</div>}
        </div>
        <div className="ml-auto flex gap-2 flex-wrap">
          {L.connected && L.allowed
            ? <button id="lp-folder" className={B2 + ' !px-3 !py-1.5 text-[13px]'} disabled={busy} onClick={async () => { setBusy(true); await L.chooseFolder(); setBusy(false); }}><Ic n="folder" s={14} />Change folder</button>
            : <>
                <button className={B1 + ' !px-3 !py-1.5 text-[13px]'} onClick={() => { window.location.href = connectLink(); }}><Ic n="bolt" s={14} />{L.connected ? 'Allow this website' : 'Open launcher'}</button>
                <a className={B2 + ' !px-3 !py-1.5 text-[13px] no-underline'} href={firstTimeLink('')}><Ic n="dl" s={14} />Get the launcher</a>
              </>}
        </div>
      </div>
      {L.connected && L.allowed && (jobs.length > 0 || L.installed.length > 0) && (
        <div className="border-t border-line divide-y divide-line">
          {jobs.map((j) => (
            <div key={'j' + j.id} className="p-3 flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1"><div className="text-sm truncate">{j.title || (A.gameMap[j.id] && A.gameMap[j.id].title) || j.id}</div>{j.state === 'error' ? <div className="text-[12px] text-rose">{j.error}</div> : j.state === 'cancelled' ? <div className="text-[12px] text-mute">Paused</div> : <Progress2 job={j} />}</div>
              <button className={B2 + ' !px-3 !py-1 text-[13px]'} onClick={() => A.go('game', j.id)}>Open</button>
            </div>
          ))}
          {L.installed.map((x) => (
            <div key={'i' + x.id} className="p-3 flex flex-wrap items-center gap-2">
              <div className="min-w-0 flex-1"><div className="text-sm truncate">{x.title}</div><div className="text-[12px] text-mute truncate font-mono">{x.dir}</div></div>
              <button className={B1 + ' !px-3 !py-1 text-[13px]'} disabled={!x.exe} onClick={() => L.play(x.id)}><Ic n="play" s={13} />Play</button>
              <button className={B2 + ' !px-3 !py-1 text-[13px]'} onClick={() => L.openFolder(x.id)}>Folder</button>
              <button className={B2 + ' !px-3 !py-1 text-[13px]'} onClick={() => { if (window.confirm(`Delete ${x.title} from this PC?`)) L.uninstall(x.id); }}>Uninstall</button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------- mods ---------- */
export function ModRow({ m, showGame = false }) {
  const A = useApp();
  const g = A.gameMap[m.gameId];
  const owned = A.owned.has(m.gameId);
  const inst = !!A.installed[m.id];
  const [risk, setRisk] = useState(false);
  const hue = hash(m.id) % 360;
  return (
    <div className="p-3 sm:p-4 flex gap-3 sm:gap-4 border-t border-line first:border-t-0">
      <div className="w-11 h-11 rounded shrink-0 flex items-center justify-center font-tech font-bold text-lg" style={{ background: `hsl(${hue} 45% 22%)`, color: `hsl(${hue} 80% 75%)` }}>
        {m.name[0]}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-txt">{m.name}</span>
          <span className="text-mute text-xs">v{m.ver}</span>
          {m.verified ? <Chip tone="aqua"><Ic n="shield" s={12} />Verified</Chip> : <Chip tone="rose">Unverified</Chip>}
          {inst && <Chip tone="pink">Installed</Chip>}
        </div>
        <p className="text-[13px] text-mute mt-0.5">{m.desc}</p>
        <div className="text-xs text-mute mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 tabular-nums">
          <span>by <span className="text-txt">@{m.author}</span></span>
          <span>Released {dateStr(m.released)}</span>
          <span>{m.size >= 1000 ? (m.size / 1000).toFixed(1) + ' GB' : m.size + ' MB'}</span>
          <span>{m.downloads.toLocaleString('en-US')} downloads</span>
          {showGame && g && <button className="text-sun hover:underline" onClick={() => A.go('game', g.id)}>{g.title}</button>}
        </div>
        {(owned || A.isAdmin) && m.hasFiles && <Downloads kind="mod" id={m.id} label="Download files" />}
        {risk && !inst && (
          <div className="mt-3 border border-rose/40 bg-rose/5 rounded p-3 text-[13px]">
            <p className="text-txt">This mod has not been reviewed. Its code is not scanned and it may not be safe. Install it only if you trust @{m.author}.</p>
            <div className="flex gap-2 mt-2">
              <button className={B3} onClick={() => { A.toggleMod(m.id); setRisk(false); }}>Install anyway</button>
              <button className={B2} onClick={() => setRisk(false)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
      <div className="shrink-0 self-start">
        {inst ? (
          <button className={B2} onClick={() => A.toggleMod(m.id)}>Remove</button>
        ) : !owned ? (
          <button className={B2} disabled title="Own the game to install mods">Own game</button>
        ) : m.verified ? (
          <button className={B1} onClick={() => A.toggleMod(m.id)}><Ic n="dl" s={14} />Install</button>
        ) : (
          <button className={B2} onClick={() => setRisk(true)}>Install…</button>
        )}
      </div>
    </div>
  );
}

function ModTabs({ value, onChange, counts }) {
  const items = [['all', 'All'], ['ver', 'Verified'], ['unv', 'Unverified']];
  return (
    <div className="flex gap-1" role="tablist">
      {items.map(([k, label]) => (
        <button key={k} role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={'px-3 py-1 font-tech text-[16px] uppercase tracking-wider border-2 ' + (value === k ? 'border-pink/50 text-pink bg-pink/10' : 'border-line text-mute hover:text-txt')}>
          {label} <span className="tabular-nums opacity-70">{counts[k]}</span>
        </button>
      ))}
    </div>
  );
}

const modFilter = (list, f) => list.filter((m) => f === 'all' || (f === 'ver' ? m.verified : !m.verified));
const modCounts = (list) => ({ all: list.length, ver: list.filter((m) => m.verified).length, unv: list.filter((m) => !m.verified).length });

/* ---------- STORE ---------- */
function Hero() {
  const A = useApp();
  const heroes = A.games.filter((g) => g.listed && g.hero);
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  useEffect(() => {
    if (hold || heroes.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % heroes.length), 7000);
    return () => clearInterval(t);
  }, [hold, heroes.length]);
  if (!heroes.length) return null;
  const idx = Math.min(i, heroes.length - 1);
  const g = heroes[idx];
  const owned = A.owned.has(g.id);
  const bg = g.shots && g.shots[0];
  return (
    <section aria-label="Spotlight" className="grid lg:grid-cols-[1fr_280px] gap-4" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="relative rounded-md overflow-hidden border border-line min-h-[340px] sm:min-h-[420px] flex items-end">
        {bg ? <img key={g.id} src={bg} alt="" className="absolute inset-0 w-full h-full object-cover" /> : <Cover g={g} fill label="none" />}
        <div className="absolute inset-0 bg-gradient-to-t sm:bg-gradient-to-r from-ink/95 via-ink/60 to-transparent" />
        <div className="relative p-5 sm:p-8 max-w-xl min-w-0">
          <div className="flex items-center gap-2 mb-3"><Chip tone="n" className="bg-ink/70 rounded">Spotlight</Chip><span className="text-xs text-mute">{g.publisher}</span></div>
          <h1 className="text-balance uppercase">{g.title}</h1>
          <p className="text-txt/85 mt-3 text-[15px] max-w-md">{g.tagline}</p>
          <div className="mt-4"><Price g={g} big /></div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {owned ? <button className={B1} onClick={() => A.go('library')}>In your library</button> : <button className={B1} onClick={() => A.startCheckout('store', g.id)}>Buy now</button>}
            <button className="text-sm text-txt/90 hover:text-white underline-offset-4 hover:underline" onClick={() => A.go('game', g.id)}>View details</button>
          </div>
        </div>
        {g.shots && g.shots.length > 1 && (
          <div className="hidden xl:flex absolute right-4 bottom-4 gap-2" aria-hidden="true">
            {[1, 2].map((n) => g.shots[n] && <div key={n} className="w-40 rounded overflow-hidden border border-white/25 shadow-lg"><Shot g={g} i={n} /></div>)}
          </div>
        )}
      </div>
      <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible no-scrollbar">
        {heroes.map((h, k) => (
          <button key={h.id} onClick={() => setI(k)} aria-current={k === idx}
            className={'flex items-center gap-3 p-2 rounded-md border text-left min-w-[200px] lg:min-w-0 lg:flex-1 ' + (k === idx ? 'border-pink/60 bg-raise' : 'border-line hover:bg-panel')}>
            <div className="w-12 shrink-0 rounded overflow-hidden"><Cover g={h} ratio="3/4" label="none" /></div>
            <span className="min-w-0 text-[13px] font-medium leading-tight">{h.title}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function Discounts() {
  const A = useApp();
  const list = A.games.filter((g) => g.listed && g.disc > 0).sort((a, b) => b.disc - a.disc).slice(0, 6);
  return (
    <section>
      <SectionHead title="Best discounts" sub="Straight off the retail price. No gift-card markup." />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((g) => (
          <button key={g.id} onClick={() => A.go('game', g.id)} className="bg-panel flex gap-3 p-2 rounded-md border border-line text-left min-w-0 items-center">
            <div className="w-28 shrink-0 rounded overflow-hidden"><Shot g={g} i={0} /></div>
            <div className="min-w-0 flex-1">
              <div className="font-medium text-[14px] truncate">{g.title}</div>
              <div className="text-xs text-mute truncate">{g.publisher}</div>
              <div className="mt-1.5"><Price g={g} /></div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function Browse() {
  const A = useApp();
  const q = A.storeQ, setQ = A.setStoreQ;
  const [genre, setGenre] = useState('All');
  const [sort, setSort] = useState('pop');
  const [maxP, setMaxP] = useState('any');
  const [onSale, setOnSale] = useState(false);
  const [low, setLow] = useState(false);
  const [show, setShow] = useState(12);
  const listed = A.games.filter((g) => g.listed);
  const genres = useMemo(() => {
    const c = {};
    listed.forEach((g) => g.genres.forEach((x) => (c[x] = (c[x] || 0) + 1)));
    return ['All', ...Object.keys(c).sort((a, b) => c[b] - c[a])];
  }, [A.games]);
  const rows = useMemo(() => {
    let r = listed.filter((g) =>
      (genre === 'All' || g.genres.includes(genre)) &&
      (!q || (g.title + g.publisher).toLowerCase().includes(q.toLowerCase())) &&
      (maxP === 'any' || sale(g) <= +maxP) && (!onSale || g.disc > 0) && (!low || g.lowEnd));
    const s = {
      pop: (a, b) => (b.rating || 0) - (a.rating || 0),
      asc: (a, b) => sale(a) - sale(b),
      disc: (a, b) => b.disc - a.disc,
      new: (a, b) => b.release.localeCompare(a.release),
    }[sort];
    return r.sort(s);
  }, [A.games, q, genre, sort, maxP, onSale, low]);
  const tog = (on, set, label, id) => (
    <button id={id} role="switch" aria-checked={on} onClick={() => { set(!on); setShow(12); }}
      className={'px-3 py-1.5 rounded border text-sm ' + (on ? 'border-pink/50 bg-pink/10 text-pink' : 'border-line text-mute hover:text-txt')}>{label}</button>
  );
  return (
    <section id="browse">
      <SectionHead title="Browse all games" sub={`${rows.length} ${rows.length === 1 ? 'game' : 'games'}`} />
      <div className="flex flex-wrap gap-2 mb-3">
        <label className="relative flex-1 min-w-[200px]">
          <span className="sr-only">Search games</span>
          <Ic n="search" s={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input id="store-search" className={INP + ' pl-9'} placeholder="Search title or publisher" value={q} onChange={(e) => { setQ(e.target.value); setShow(12); }} />
        </label>
        <label><span className="sr-only">Sort</span>
          <select id="store-sort" className={INP + ' w-auto'} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="pop">Most liked</option><option value="disc">Biggest discount</option><option value="asc">Price: low to high</option><option value="new">Newest</option>
          </select>
        </label>
        <label><span className="sr-only">Max price</span>
          <select id="store-price" className={INP + ' w-auto'} value={maxP} onChange={(e) => { setMaxP(e.target.value); setShow(12); }}>
            <option value="any">Any price</option>
            {[2000, 5000, 10000].map((v) => <option key={v} value={v}>Under {money(v, A.cur)}</option>)}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap gap-2 mb-4 items-center">
        {genres.map((x) => (
          <button key={x} onClick={() => { setGenre(x); setShow(12); }} aria-pressed={genre === x}
            className={'px-3 py-1 rounded text-sm ' + (genre === x ? 'bg-white/10 text-txt font-semibold' : 'text-mute hover:text-txt')}>{x}</button>
        ))}
        <span className="w-px h-5 bg-line mx-1 hidden sm:block" />
        {tog(onSale, setOnSale, 'On sale', 'f-sale')}
        {tog(low, setLow, 'Runs on 4 GB RAM', 'f-low')}
      </div>
      {rows.length === 0 ? (
        <div className="border border-dashed border-line rounded-md p-10 text-center text-mute">No games match these filters. <button className="text-pink underline" onClick={() => { setQ(''); setGenre('All'); setMaxP('any'); setOnSale(false); setLow(false); }}>Clear filters</button></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-3 gap-y-5">
          {rows.slice(0, show).map((g) => <GameCard key={g.id} g={g} />)}
        </div>
      )}
      {rows.length > show && <div className="text-center mt-6"><button className={B2} onClick={() => setShow(show + 12)}>Show more</button></div>}
    </section>
  );
}

export function Store() {
  const A = useApp();
  const feat = A.games.filter((g) => g.listed && g.featured).slice(0, 5);
  return (
    <div className="space-y-9">
      <Y2KBanner go={A.go} />
      <Hero />
      {feat.length > 0 && (
        <section>
          <SectionHead title="Featured games" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">{feat.map((g) => <GameCard key={g.id} g={g} />)}</div>
        </section>
      )}
      <Discounts />
      <Browse />
    </div>
  );
}

/* ---------- GAME DETAIL ---------- */
function Gallery({ g }) {
  const n = g.shots && g.shots.length ? g.shots.length : 4;
  const [k, setK] = useState(0);
  return (
    <section>
      <h2 className="font-display uppercase tracking-widest text-sm mb-2">Screenshots</h2>
      <div className="rounded-md overflow-hidden border border-line"><Shot g={g} i={k} /></div>
      <div className="flex gap-2 mt-2 overflow-x-auto no-scrollbar pb-1">
        {Array.from({ length: n }).map((_, x) => (
          <button key={x} onClick={() => setK(x)} aria-label={'Screenshot ' + (x + 1)} className={'w-28 shrink-0 rounded overflow-hidden border-2 ' + (k === x ? 'border-pink' : 'border-transparent opacity-70 hover:opacity-100')}><Shot g={g} i={x} /></button>
        ))}
      </div>
    </section>
  );
}

export function GamePage({ id }) {
  const A = useApp();
  const g = A.gameMap[id];
  const [tab, setTab] = useState('all');
  if (!g) return <div className="p-10 text-center text-mute">Game not found. <button className="text-pink underline" onClick={() => A.go('store')}>Back to store</button></div>;
  const owned = A.owned.has(g.id);
  const entry = A.library.find((e) => e.gameId === g.id);
  const mods = A.mods.filter((m) => m.gameId === g.id);
  const shown = modFilter(mods, tab);
  const pl = A.listings.filter((l) => l.gameId === g.id && !l.mine);
  const plMin = pl.length ? Math.min(...pl.map((l) => l.price)) : 0;
  const similar = A.games
    .filter((x) => x.listed && x.id !== g.id)
    .map((x) => ({ x, s: x.genres.filter((k) => g.genres.includes(k)).length }))
    .filter((o) => o.s > 0).sort((a, b) => b.s - a.s || (b.x.rating || 0) - (a.x.rating || 0)).slice(0, 5).map((o) => o.x);
  const fact = (k, v) => (
    <div className="flex justify-between gap-4 py-1.5 border-t border-line first:border-t-0 text-[13px]"><dt className="text-mute shrink-0">{k}</dt><dd className="text-right text-txt min-w-0">{v}</dd></div>
  );
  return (
    <div className="space-y-5">
      <button onClick={() => A.go('store')} className="text-mute hover:text-txt text-sm inline-flex items-center gap-1"><Ic n="back" s={16} />Store</button>
      <div className="relative rounded-md overflow-hidden border border-line h-[210px] sm:h-[340px]">
        {g.shots && g.shots.length ? <img src={g.shots[g.shots.length - 1]} alt="" className="absolute inset-0 w-full h-full object-cover" /> : <Cover g={{ ...g, art: { h1: 250 + (hash(g.id) % 60), h2: 300 + (hash(g.id) % 50), motif: 'sunset' } }} fill label="none" />}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
        <div className="absolute bottom-0 p-4 sm:p-6">
          <h1 className="text-balance uppercase">{g.title}</h1>
        </div>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-6">
        <aside className="lg:order-last space-y-3 min-w-0">
          <div className="border border-line bg-panel rounded-md p-4">
            {!g.listed && <div className="mb-3"><Chip tone="rose">Delisted from the store</Chip></div>}
            <Price g={g} big />
            <p className="text-xs text-mute mt-1">Retail price. No gift-card markup, no region lock.</p>
            <div className="mt-4 flex flex-col gap-2">
              {owned ? (
                <>
                  <button className={B2} onClick={() => A.go('library')}><Ic n="check" s={16} className="text-aqua" />In your library</button>
                  {entry && <button className={B2} onClick={() => A.openSell(entry)}>Sell on Preloved</button>}
                </>
              ) : (
                <button className={B1} disabled={!g.listed} onClick={() => A.startCheckout('store', g.id)}>{g.listed ? 'Buy now' : 'Not available'}</button>
              )}
            </div>
          </div>
          {pl.length > 0 && !owned && (
            <div className="border border-sun/30 bg-sun/5 rounded-md p-4">
              <div className="flex items-center gap-2 text-sun text-sm font-semibold"><Ic n="tag" s={16} />{pl.length} preloved {pl.length === 1 ? 'copy' : 'copies'}</div>
              <p className="text-[13px] text-txt mt-1">From <span className="font-semibold tabular-nums">{money(plMin, A.cur)}</span>, listed by other players.</p>
              <button className={B2 + ' mt-3 w-full'} onClick={() => { A.setPlQuery(g.title); A.go('preloved'); }}>See preloved copies</button>
            </div>
          )}
          <dl className="border border-line bg-panel rounded-md px-4 py-2">
            {fact('Release date', dateStr(g.release))}
            {fact('Publisher', g.publisher)}
            {fact('Developer', g.developer)}
            {fact('Genres', g.genres.join(', '))}
            {fact('Reviews', g.rating == null ? 'No reviews yet' : <span><span className={g.rating >= 80 ? 'text-aqua' : 'text-pink'}>{ratingLabel(g.rating)}</span> <span className="text-mute tabular-nums">({g.rating}%)</span></span>)}
            {fact('Region lock', <span className="text-aqua">None</span>)}
          </dl>
          <div className="flex gap-1.5 flex-wrap">
            {g.local && <Chip tone="sun">Local indie</Chip>}
            {g.lowEnd && <Chip tone="aqua">Runs on 4 GB RAM</Chip>}
            {g.genres.map((x) => <Chip key={x}>{x}</Chip>)}
          </div>
        </aside>
        <div className="min-w-0 space-y-8">
          <Gallery g={g} key={g.id} />
          <PcCheck g={g} />
          <section>
            <h2 className="font-display uppercase tracking-widest text-sm mb-2">About this game</h2>
            <p className="text-txt/85 leading-relaxed max-w-[68ch]">{g.desc || 'No description yet.'}</p>
          </section>
          {(owned || A.isAdmin) && g.hasBuild && (
            <GameFiles g={g} />
          )}
          {owned && g.hasBuild && !g.runtime && A.runtimePack && <p className="text-[13px] text-mute -mt-4">Game will not start or shows a DirectX or .dll error? <button type="button" className="text-sun hover:underline" onClick={() => A.go('library')}>Install the common runtimes</button> once from your Library.</p>}
          <section>
            <h2 className="font-display uppercase tracking-widest text-sm mb-2">System requirements</h2>
            {g.specs ? (
              <div className="border border-line rounded-md bg-panel px-4 py-1">
                <dl>
                  {[['Processor', g.specs.cpu], ['Memory', g.specs.ram], ['Graphics', g.specs.gpu], ['Storage', g.specs.disk]].map(([k, v]) => (
                    <div key={k} className="flex gap-4 py-1.5 border-t border-line first:border-t-0 text-[13px]"><dt className="w-24 text-mute shrink-0">{k}</dt><dd>{v}</dd></div>
                  ))}
                </dl>
              </div>
            ) : <p className="text-mute text-sm">Not provided yet.</p>}
            {g.lowEnd && <p className="text-[13px] text-aqua mt-2">Tested on a 4 GB laptop with integrated graphics.</p>}
          </section>
          <section id="mods">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h2 className="font-display uppercase tracking-widest text-sm">Mods</h2>
                <p className="text-[13px] text-mute">Installing a verified mod never puts your account at risk.</p>
              </div>
              {mods.length > 0 && <ModTabs value={tab} onChange={setTab} counts={modCounts(mods)} />}
            </div>
            {mods.length === 0 ? (
              <div className="border border-dashed border-line rounded-md p-8 text-center text-mute text-sm">No mods for this game yet. Modders can submit one to the Mods Hub.</div>
            ) : (
              <div className="border border-line rounded-md bg-panel">
                {shown.length ? shown.map((m) => <ModRow key={m.id} m={m} />) : <div className="p-6 text-center text-mute text-sm">Nothing in this tab.</div>}
              </div>
            )}
            {mods.length > 0 && !owned && <p className="text-xs text-mute mt-2">You need to own this game to install mods.</p>}
          </section>
        </div>
      </div>
      {similar.length > 0 && (
        <section>
          <SectionHead title="Similar games" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">{similar.map((x) => <GameCard key={x.id} g={x} />)}</div>
        </section>
      )}
    </div>
  );
}

/* ---------- PRELOVED ---------- */
export function Preloved() {
  const A = useApp();
  const [sort, setSort] = useState('price');
  const rows = useMemo(() => {
    const q = A.plQuery.toLowerCase();
    const r = A.listings.filter((l) => { const g = A.gameMap[l.gameId]; return g && (!q || g.title.toLowerCase().includes(q)); });
    const s = {
      price: (a, b) => a.price - b.price,
      save: (a, b) => 1 - b.price / A.gameMap[b.gameId].price - (1 - a.price / A.gameMap[a.gameId].price),
      new: (a, b) => (a.mine ? 0 : 1) - (b.mine ? 0 : 1),
    }[sort];
    return r.sort(s);
  }, [A.listings, A.plQuery, sort, A.games]);
  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-[1fr_380px] gap-4 items-end">
        <div>
          <h1 className="font-display uppercase text-2xl sm:text-3xl tracking-wider chrome">Preloved</h1>
          <p className="text-mute mt-1 max-w-xl">Second-hand game licenses from real players. The older the game and the more the seller has finished it, the cheaper it gets. Publishers still get paid on every resale.</p>
        </div>
        <div className="border border-line bg-panel rounded-md p-3">
          <div className="text-xs text-mute mb-2">Who gets paid</div>
          <div className="flex h-3 overflow-hidden"><div className="bg-sun" style={{ width: '65%' }} /><div className="bg-pink" style={{ width: '25%' }} /><div className="bg-mute" style={{ width: '10%' }} /></div>
          <div className="flex justify-between text-xs mt-2 tabular-nums"><span><span className="text-sun">65%</span> seller</span><span><span className="text-pink">25%</span> publisher</span><span><span className="text-txt">10%</span> platform</span></div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <label className="relative flex-1 min-w-[200px]"><span className="sr-only">Search preloved</span>
          <Ic n="search" s={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input id="pl-search" className={INP + ' pl-9'} placeholder="Search preloved licenses" value={A.plQuery} onChange={(e) => A.setPlQuery(e.target.value)} />
        </label>
        <label><span className="sr-only">Sort</span>
          <select id="pl-sort" className={INP + ' w-auto'} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="price">Price: low to high</option><option value="save">Biggest saving</option><option value="new">Your listings first</option>
          </select>
        </label>
        {A.plQuery && <button className={B2} onClick={() => A.setPlQuery('')}>Clear</button>}
      </div>
      {rows.length === 0 ? (
        <div className="border border-dashed border-line rounded-md p-10 text-center text-mute">No preloved licenses match. Sell a game from your Library to add one.</div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
          {rows.map((l) => <ListingCard key={l.id} l={l} />)}
        </div>
      )}
    </div>
  );
}

function ListingCard({ l }) {
  const A = useApp();
  const g = A.gameMap[l.gameId];
  const owned = A.owned.has(l.gameId);
  const off = Math.round((1 - l.price / g.price) * 100);
  const sp = split(l.price);
  return (
    <article className={'border bg-panel rounded-md p-3 flex gap-3 min-w-0 ' + (A.hl === l.id ? 'border-pink ring-2 ring-pink/40' : 'border-line')}>
      <button className="w-24 shrink-0 self-start rounded overflow-hidden border border-line" onClick={() => A.go('game', g.id)} aria-label={'Open ' + g.title}><Cover g={g} /></button>
      <div className="min-w-0 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-tight">{g.title}</h3>
          {l.mine && <Chip tone="pink">Your listing</Chip>}
        </div>
        <div className="text-xs text-mute mt-1 flex items-center gap-1.5 flex-wrap">
          <Ic n="shield" s={12} className="text-aqua" />
          {l.mine ? 'You' : '@' + l.seller} · {ageStr(l.since)} · {l.bans} {l.bans === 1 ? 'ban' : 'bans'}
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs tabular-nums">
          <div className="text-mute">Game age <span className="text-txt">{monthsBetween(g.release)} mo</span></div>
          <div className="text-mute">Played <span className="text-txt">{l.hours} h</span></div>
          <div className="col-span-2 flex items-center gap-2"><span className="text-mute shrink-0">Completed <span className="text-txt">{l.completion}%</span></span><div className="flex-1"><Bar v={l.completion} /></div></div>
        </div>
        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2 flex-wrap tabular-nums">
            <span className="text-lg font-bold">{money(l.price, A.cur)}</span>
            <span className="text-xs text-mute line-through">{money(g.price, A.cur)}</span>
            <Chip tone="sun">-{off}% vs launch</Chip>
          </div>
          <div className="text-[11px] text-mute mt-1 tabular-nums">Seller gets {money(sp.seller, A.cur)} · publisher {money(sp.pub, A.cur)}</div>
          <div className="mt-2.5 flex gap-2">
            {l.mine ? (
              <button className={B2 + ' flex-1'} onClick={() => A.withdraw(l.id)}>Withdraw listing</button>
            ) : owned ? (
              <button className={B2 + ' flex-1'} disabled>Already in library</button>
            ) : (
              <button className={B1 + ' flex-1'} onClick={() => A.startCheckout('preloved', l.gameId, l.id)}>Buy Preloved License</button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/* ---------- LIBRARY + PROFILE ---------- */
const rtLabel = (p) => {
  const n = p.split('/').pop(), t = n.toLowerCase();
  const bits = /x64/.test(t) ? ' (64-bit)' : /x86/.test(t) ? ' (32-bit)' : '';
  if (/^vcredist_?(\d{4})[-_](\d{4})/.test(t)) { const m = t.match(/(\d{4})[-_](\d{4})/); return `Visual C++ ${m[1]} to ${m[2]}${bits}`; }
  if (/^vc.*redist/.test(t)) return 'Visual C++ runtime' + bits;
  if (/^dxwebsetup/.test(t)) return 'DirectX (online installer, needs internet)';
  if (/^directx.*redist/.test(t) || /^dxsetup/.test(t)) return 'DirectX June 2010 (works offline)';
  if (/^oalinst/.test(t)) return 'OpenAL audio';
  if (/^xnafx/.test(t)) return 'Microsoft XNA Framework 4.0';
  if (/^dotnetfx/.test(t)) return '.NET Framework 4 (already built into Windows 10 and 11)';
  if (/^(ndp|dotnet|windowsdesktop|aspnetcore)/.test(t)) return '.NET runtime';
  return n;
};
export function RuntimeCard({ slim = false }) {
  const A = useApp(); const g = A.runtimePack;
  if (!g) return null;
  const done = A.L.installedOf(g.id);
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState(null);
  const [err, setErr] = useState('');
  const toggle = () => {
    setOpen(!open);
    if (!open && !files) api('GET', `/api/files/game/${g.id}`).then((r) => setFiles(r.files.filter((f) => !/\.(bat|cmd|txt)$/i.test(f.path)))).catch((e) => setErr(e.message));
  };
  return (
    <section className={'border rounded-md p-4 ' + (slim ? 'border-line bg-panel' : 'border-aqua/40 bg-aqua/5')} id="runtime-card">
      <h2 className="font-display uppercase tracking-widest text-sm">Common runtimes</h2>
      <p className="text-[13px] text-mute mt-1 max-w-[70ch]">Many games need DirectX, Visual C++ and similar parts that Windows does not always have. If a game says "d3dx9 missing", "MSVCP140.dll not found" or a DirectX error, install this once. It is free and works for every game.{done ? ' Press the button again after Windows updates or if a new game still complains.' : ''}</p>
      <LauncherControls g={g} compact />
      <div className="mt-3">
        <button type="button" id="rt-manual" className="text-[13px] text-sun hover:underline" aria-expanded={open} onClick={toggle}>{open ? 'Hide the list' : 'Prefer to do it yourself? Choose installers one by one'}</button>
        {open && (
          <div className="mt-2 border border-line rounded divide-y divide-line bg-ink/40">
            {err && <p className="p-3 text-sm text-rose">{err}</p>}
            {!files && !err && <p className="p-3 text-sm text-mute">Loading the list…</p>}
            {files && files.length === 0 && <p className="p-3 text-sm text-mute">No installers in the pack yet.</p>}
            {files && files.map((f) => (
              <div key={f.path} className="p-2.5 flex items-center gap-3 flex-wrap">
                <div className="min-w-0 flex-1"><div className="text-sm font-medium">{rtLabel(f.path)}</div><div className="text-[11px] text-mute font-mono truncate">{f.path} · {fmtB(f.size)}</div></div>
                <a className={B2 + ' !px-3 !py-1.5 text-[13px] no-underline'} href={'/api/download/game/' + g.id + '/' + f.path.split('/').map(encodeURIComponent).join('/')} download><Ic n="dl" s={14} />Download</a>
              </div>
            ))}
            <p className="p-3 text-[12px] text-mute">Download the ones you need, then open each file from your Downloads folder. Windows asks permission, then the normal installer window shows. Restart the PC afterwards if a game still complains.</p>
          </div>
        )}
      </div>
    </section>
  );
}

export function Library() {
  const A = useApp();
  const [tab, setTab] = useState('lib');
  const mine = A.listings.filter((l) => l.mine);
  const stats = [
    ['Account age', ageStr(A.profile.since), 'Since ' + dateStr(A.profile.since), ''],
    ['Bans', String(A.profile.bans), A.profile.bans ? 'Past bans on record' : 'Clean record', A.profile.bans ? 'text-rose' : 'text-aqua'],
    ['Games owned', String(A.library.length), 'Private to you', ''],
    ['Preloved trades', String(A.profile.trades), 'All completed', ''],
  ];
  const tabs = [['lib', 'Library', A.library.length], ['list', 'My listings', mine.length], ['ord', 'Orders', A.orders.length]];
  return (
    <div className="space-y-6">
      <section className="border border-line bg-panel rounded-md overflow-hidden">
        <div className="p-5 flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-raise border border-line flex items-center justify-center font-tech font-bold text-xl text-pink">{A.profile.name.slice(0, 2).toUpperCase()}</div>
          <div className="min-w-0">
            <h1 className="font-display text-lg leading-tight">{A.profile.name}</h1>
            <div className="text-mute text-sm">@{A.profile.handle}</div>
          </div>
          {A.profile.role === 'admin' ? <Chip tone="pink" className="ml-auto self-start"><Ic n="shield" s={12} />Admin</Chip> : <Chip tone={A.profile.bans ? 'rose' : 'aqua'} className="ml-auto self-start"><Ic n="shield" s={12} />{A.profile.bans ? 'Flagged account' : 'Trusted account'}</Chip>}
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-4 border-t border-line">
          {stats.map(([k, v, sub, c], i) => (
            <div key={k} className={'p-4 border-line ' + (i % 2 ? 'border-l ' : '') + (i > 1 ? 'border-t sm:border-t-0 ' : '') + (i > 0 ? 'sm:border-l' : '')}>
              <dt className="text-[11px] uppercase tracking-wider text-mute">{k}</dt>
              <dd className={'font-tech font-bold text-3xl mt-1 tabular-nums ' + c}>{v}</dd>
              <div className="text-xs text-mute mt-0.5">{sub}</div>
            </div>
          ))}
        </dl>
        <p className="px-5 py-2.5 border-t border-line text-xs text-mute">Other players only see account age and ban count. Your library, play time and payment details stay private.</p>
      </section>

      <LauncherPanel />
      <RuntimeCard />

      <div className="flex gap-1 border-b border-line" role="tablist">
        {tabs.map(([k, label, n]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={'px-4 py-2 text-sm -mb-px border-b-2 ' + (tab === k ? 'border-pink text-txt' : 'border-transparent text-mute hover:text-txt')}>{label} <span className="text-mute tabular-nums">{n}</span></button>
        ))}
      </div>

      {tab === 'lib' && (
        A.library.length === 0 ? (
          <div className="border border-dashed border-line rounded-md p-10 text-center text-mute">Your library is empty. <button className="text-pink underline" onClick={() => A.go('store')}>Browse the store</button></div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {A.library.map((e) => {
              const g = A.gameMap[e.gameId];
              return (
                <div key={e.gameId} className={'flex flex-col min-w-0 ' + (A.fresh === e.gameId ? 'ring-2 ring-aqua/60 rounded-md' : '')}>
                  <button className="rounded-md overflow-hidden border border-line hover:border-mute" onClick={() => A.go('game', g.id)} aria-label={'Open ' + g.title}><Cover g={g} /></button>
                  <div className="pt-2 text-xs text-mute tabular-nums">{e.hours} h played · {e.completion}% done</div>
                  <div className="my-1.5"><Bar v={e.completion} tone="bg-aqua" /></div>
                  <div className="flex items-center gap-1 text-[11px] text-mute mb-2"><Chip>{e.source}</Chip><span>{dateStr(e.acquired)}</span></div>
                  {A.L.connected && A.L.allowed && g.hasBuild && (A.L.installedOf(g.id)
                    ? <button className={B1 + ' w-full !px-2 !py-1.5 text-[13px] mb-1.5'} onClick={() => A.L.play(g.id)}><Ic n="play" s={14} />Play</button>
                    : <button className={B1 + ' w-full !px-2 !py-1.5 text-[13px] mb-1.5'} onClick={() => A.go('game', g.id)}><Ic n="dl" s={14} />{A.L.jobOf(g.id) ? 'Installing…' : 'Install'}</button>)}
                  <button className={B2 + ' w-full !px-2 !py-1.5 text-[13px]'} onClick={() => A.openSell(e)}><Ic n="tag" s={14} />Sell on Preloved</button>
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === 'list' && (
        mine.length === 0 ? (
          <div className="border border-dashed border-line rounded-md p-10 text-center text-mute">You have no active listings. Use “Sell on Preloved” on any game in your library.</div>
        ) : (
          <div className="border border-line rounded-md bg-panel divide-y divide-line">
            {mine.map((l) => {
              const g = A.gameMap[l.gameId]; const sp = split(l.price);
              return (
                <div key={l.id} className="p-3 flex flex-wrap items-center gap-3">
                  <div className="w-20 rounded overflow-hidden shrink-0"><Cover g={g} ratio="16/9" label="none" /></div>
                  <div className="min-w-0 flex-1"><div className="font-medium">{g.title}</div><div className="text-xs text-mute tabular-nums">Listed at {money(l.price, A.cur)} · you receive {money(sp.seller, A.cur)} when it sells</div></div>
                  <button className={B2} onClick={() => A.go('preloved')}>View</button>
                  <button className={B2} onClick={() => A.withdraw(l.id)}>Withdraw</button>
                </div>
              );
            })}
          </div>
        )
      )}

      {tab === 'ord' && (
        <div className="border border-line rounded-md bg-panel overflow-x-auto">
          <table className="w-full text-sm min-w-[560px] tabular-nums">
            <thead><tr className="text-left text-mute text-xs uppercase tracking-wider"><th className="p-3 font-medium">Order</th><th className="p-3 font-medium">Game</th><th className="p-3 font-medium">Method</th><th className="p-3 font-medium">Amount</th><th className="p-3 font-medium">Status</th></tr></thead>
            <tbody>
              {A.orders.length === 0 && <tr><td colSpan="5" className="p-8 text-center text-mute">No orders yet.</td></tr>}
              {A.orders.map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className="p-3"><div>{o.id}</div><div className="text-xs text-mute">{o.ref} · {dateStr(o.date)}</div></td>
                  <td className="p-3">{A.gameMap[o.gameId]?.title}<div className="text-xs text-mute">{o.kind}</div></td>
                  <td className="p-3">{o.method}</td>
                  <td className="p-3">{money(o.amount, A.cur)}</td>
                  <td className="p-3"><Chip tone={{ PAID: 'aqua', AWAITING: 'sun', REVIEW: 'pink', REJECTED: 'rose', FAILED: 'rose' }[o.status] || 'aqua'}>{{ AWAITING: 'Awaiting payment', REVIEW: 'Checking payment', REJECTED: 'Not received' }[o.status] || o.status}</Chip>{o.status === 'REJECTED' && o.reason && <div className="text-xs text-mute mt-1">{o.reason}</div>}{(o.status === 'AWAITING' || o.status === 'REJECTED') && <div className="text-xs text-mute mt-1">Open the game and press Buy to continue.</div>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ---------- MODS HUB ---------- */
export function ModsHub() {
  const A = useApp();
  const [f, setF] = useState('all');
  const [gid, setGid] = useState('all');
  const [q, setQ] = useState('');
  const gamesWithMods = [...new Set(A.mods.map((m) => m.gameId))];
  const base = A.mods.filter((m) => (gid === 'all' || m.gameId === gid) && (!q || (m.name + m.author).toLowerCase().includes(q.toLowerCase())));
  const shown = modFilter(base, f).sort((a, b) => b.downloads - a.downloads);
  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display uppercase text-2xl sm:text-3xl tracking-wider chrome">Mods Hub</h1>{A.isAdmin && <button className={B1} onClick={() => A.go('admin')}><Ic n="plus" s={16} />Upload a mod</button>}</div>
        <p className="text-mute mt-1 max-w-2xl">Mods and recompilation projects hosted here. Verified mods are scanned and reviewed, and modding on our platform never triggers an account ban. Piracy is not allowed.</p>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <label className="relative flex-1 min-w-[200px]"><span className="sr-only">Search mods</span>
          <Ic n="search" s={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute" />
          <input id="mod-search" className={INP + ' pl-9'} placeholder="Search mods or modders" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label><span className="sr-only">Game</span>
          <select id="mod-game" className={INP + ' w-auto'} value={gid} onChange={(e) => setGid(e.target.value)}>
            <option value="all">All games</option>
            {gamesWithMods.map((id) => <option key={id} value={id}>{A.gameMap[id]?.title}</option>)}
          </select>
        </label>
        <ModTabs value={f} onChange={setF} counts={modCounts(base)} />
      </div>
      <div className="border border-line rounded-md bg-panel">
        {shown.length ? shown.map((m) => <ModRow key={m.id} m={m} showGame />) : <div className="p-8 text-center text-mute text-sm">No mods match.</div>}
      </div>
    </div>
  );
}
