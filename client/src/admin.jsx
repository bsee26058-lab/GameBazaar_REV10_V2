import { api, uploadJob } from './api.js';
import { useApp, money, sale, dateStr, ageStr, Cover, Ic, B1, B2, B3, INP, Chip } from './lib.jsx';

const { useState, useRef } = React;

const GENRES = ['Action', 'Adventure', 'RPG', 'Shooter', 'Racing', 'Sports', 'Indie', 'Simulation'];
const MOTIFS = ['slash', 'rings', 'peaks', 'chevrons', 'pixels', 'grid'];
const fmtSize = (b) => (b >= 1e9 ? +(b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB');

function Field({ id, label, children, hint }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-xs text-mute mb-1">{label}</label>
      {children}
      {hint && <div className="text-[11px] text-mute mt-1">{hint}</div>}
    </div>
  );
}

function readImage(file, cb, max = 600, q = 0.8) {
  const r = new FileReader();
  r.onload = () => {
    const im = new Image();
    im.onload = () => {
      const k = Math.min(1, max / Math.max(im.width, im.height));
      const c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      cb(c.toDataURL('image/jpeg', q));
    };
    im.onerror = () => cb(null);
    im.src = r.result;
  };
  r.readAsDataURL(file);
}

function FilePick({ id, label, accept, file, onPick, hint }) {
  return (
    <Field id={id} label={label} hint={hint}>
      <label htmlFor={id} className="flex items-center gap-2 border border-dashed border-line hover:border-mute rounded px-3 py-2 cursor-pointer text-sm">
        <Ic n="dl" s={15} className="text-mute rotate-180" />
        <span className={'truncate ' + (file ? 'text-txt' : 'text-mute')}>{file ? file.name + ' · ' + fmtSize(file.size) : 'Choose a file'}</span>
      </label>
      <input id={id} type="file" accept={accept} className="sr-only" onChange={(e) => onPick(e.target.files[0] || null)} />
    </Field>
  );
}

function BundlePick({ id, label, value, onPick, hint }) {
  const take = (files) => {
    const arr = [...(files || [])];
    if (!arr.length) return onPick(null);
    const rel = arr[0].webkitRelativePath;
    const size = arr.reduce((n, f) => n + f.size, 0);
    const list = arr.map((f) => ({ file: f, rel: f.webkitRelativePath || f.name }));
    onPick(rel ? { name: rel.split('/')[0] + '/', size, count: arr.length, files: list } : { name: arr[0].name, size, count: 1, files: list });
  };
  const lnk = 'px-2 py-0.5 border-2 border-pink text-pink font-tech uppercase tracking-wider text-[14px] cursor-pointer hover:bg-pink hover:text-[#14102e]';
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="flex items-center gap-2 border-2 border-dashed border-line rounded px-3 py-1.5 text-sm">
        <span className={'truncate flex-1 min-w-0 ' + (value ? 'text-txt' : 'text-mute')}>{value ? value.name + ' · ' + (value.count > 1 ? value.count + ' files · ' : '') + fmtSize(value.size) : 'Nothing chosen'}</span>
        <label htmlFor={id + '-file'} className={lnk}>File</label>
        <label htmlFor={id + '-dir'} className={lnk}>Folder</label>
      </div>
      <input id={id + '-file'} type="file" className="sr-only" onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
      <input id={id + '-dir'} type="file" webkitdirectory="" directory="" multiple className="sr-only" onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
    </Field>
  );
}

function Progress({ text, pct }) {
  return (
    <div role="status" className="text-xs">
      <div className="flex justify-between gap-3 mb-1"><span className="truncate text-txt">{text}</span><span className="tabular-nums text-mute">{Math.round(pct * 100)}%</span></div>
      <div className="h-2 bg-ink border border-line"><div className="h-full bg-pink" style={{ width: pct * 100 + '%' }} /></div>
    </div>
  );
}

function AddGame() {
  const A = useApp();
  const blank = { title: '', publisher: '', price: '', disc: '0', release: new Date().toISOString().slice(0, 10), genres: ['Indie'], hue: 160, motif: 'rings', featured: false, hero: false, lowEnd: false, desc: '', launch: '', installTo: '' };
  const [f, setF] = useState(blank);
  const [img, setImg] = useState(null);
  const [build, setBuild] = useState(null);
  const [shots, setShots] = useState([]);
  const [err, setErr] = useState('');
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const exes = build ? build.files.map((x) => x.rel).filter((r) => /\.(exe|bat|msi|lnk)$/i.test(r)) : [];
  const pickBuild = (b) => { setBuild(b); if (b) { const e = b.files.map((x) => x.rel).filter((r) => /\.(exe|bat|msi|lnk)$/i.test(r)); if (e.length === 1) set('launch', e[0]); } };
  const addShots = (files) => { [...files].slice(0, 4 - shots.length).forEach((file) => readImage(file, (d) => d && setShots((a) => (a.length < 4 ? [...a, d] : a)), 560, 0.72)); };
  const preview = { id: 'preview-' + f.motif, title: f.title || 'Untitled game', image: img, art: { h1: f.hue, h2: (f.hue + 45) % 360, motif: f.motif } };
  const [prog, setProg] = useState(null);
  const submit = async (draft) => {
    if (prog) return;
    if (!f.title.trim()) return setErr('Enter a title.');
    if (!f.publisher.trim()) return setErr('Enter a publisher.');
    if (!(+f.price > 0)) return setErr('Enter a price in PKR greater than 0.');
    if (!f.genres.length) return setErr('Pick at least one genre.');
    if (!build) return setErr('Choose the game build, as a file or a folder.');
    if (A.storage) { const left = A.storage.cap - A.storage.used; const need = build.size + (img ? img.length : 0) + shots.reduce((n, d) => n + d.length, 0); if (need > left) return setErr(`Not enough storage: this needs ${fmtSize(need)} and ${fmtSize(Math.max(0, left))} is left of ${fmtSize(A.storage.cap)}.`); }
    setErr(''); setProg({ text: 'Creating the entry…', pct: 0 });
    try {
      const { id } = await api('POST', '/api/games', { ...f, title: f.title.trim(), publisher: f.publisher.trim(), price: Math.round(+f.price), disc: Math.min(90, Math.max(0, Math.round(+f.disc || 0))), draft });
      await uploadJob('game', id, { cover: img, shots, files: build.files, label: build.name }, (text, pct) => setProg({ text, pct }));
      await A.refresh();
      A.toast(draft ? `"${f.title.trim()}" saved as a draft.` : `"${f.title.trim()}" is live in the store.`);
      setF(blank); setImg(null); setBuild(null); setShots([]);
    } catch (x) { setErr(x.message); try { await A.refresh(); } catch (e) {} }
    setProg(null);
  };
  return (
    <form onSubmit={(e) => e.preventDefault()} className="border border-line bg-panel rounded-md p-4 space-y-3 min-w-0" noValidate>
      <div><h2 className="font-display uppercase tracking-widest text-sm">Upload a game</h2><p className="text-xs text-mute">Only admins can do this. A draft stays hidden until an admin approves it.</p></div>
      <div className="grid sm:grid-cols-[1fr_150px] gap-4">
        <div className="space-y-3 min-w-0">
          <Field id="ad-title" label="Title"><input id="ad-title" className={INP} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Chaat Wars" /></Field>
          <Field id="ad-pub" label="Publisher"><input id="ad-pub" className={INP} value={f.publisher} onChange={(e) => set('publisher', e.target.value)} placeholder="Studio or publisher name" /></Field>
          <div className="grid grid-cols-3 gap-2">
            <Field id="ad-price" label="Price (PKR)"><input id="ad-price" type="number" min="1" className={INP} value={f.price} onChange={(e) => set('price', e.target.value)} placeholder="1500" /></Field>
            <Field id="ad-disc" label="Discount %"><input id="ad-disc" type="number" min="0" max="90" className={INP} value={f.disc} onChange={(e) => set('disc', e.target.value)} /></Field>
            <Field id="ad-date" label="Release date"><input id="ad-date" type="date" className={INP} value={f.release} onChange={(e) => set('release', e.target.value)} /></Field>
          </div>
        </div>
        <div className="min-w-0"><div className="text-xs text-mute mb-1">Cover preview</div><div className="rounded overflow-hidden border border-line max-w-[150px]"><Cover g={preview} /></div></div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <FilePick id="ad-img" label="Cover image (optional)" accept="image/*" file={img ? { name: 'cover image', size: Math.round(img.length * 0.75) } : null}
          onPick={(file) => file ? readImage(file, setImg) : setImg(null)} hint="Resized to 600 px so the page stays light." />
        <BundlePick id="ad-build" label="Game build (file or folder)" value={build} onPick={pickBuild} hint="Required. Files are copied to the host computer's drive." />
      </div>
      <div className="grid sm:grid-cols-2 gap-3 border border-line rounded p-3 bg-ink/40">
        <Field id="ad-launch" label="Which file starts the game (.exe)" hint={exes.length ? 'Found in your folder: pick one or type the path.' : 'If you upload a .zip, type the path inside it, e.g. MyGame/game.exe'}>
          <input id="ad-launch" list="ad-exes" className={INP} value={f.launch} onChange={(e) => set('launch', e.target.value)} placeholder="MyGame/game.exe" />
          <datalist id="ad-exes">{exes.map((x) => <option key={x} value={x} />)}</datalist>
        </Field>
        <Field id="ad-install" label="Suggested install folder (optional)" hint="The launcher offers this folder. Leave empty to use its default.">
          <input id="ad-install" className={INP} value={f.installTo} onChange={(e) => set('installTo', e.target.value)} placeholder="C:\Games\MyGame" />
        </Field>
      </div>
      <div>
        <div className="text-xs text-mute mb-1">Screenshots (up to 4)</div>
        <div className="flex gap-2 flex-wrap items-center">
          {shots.map((d, i) => <div key={i} className="relative w-24 rounded overflow-hidden border border-line"><div style={{ aspectRatio: '16/9' }}><img src={d} alt="" className="w-full h-full object-cover" /></div><button type="button" aria-label="Remove screenshot" className="absolute top-0.5 right-0.5 bg-ink/80 rounded-full p-0.5" onClick={() => setShots(shots.filter((_, x) => x !== i))}><Ic n="x" s={12} /></button></div>)}
          {shots.length < 4 && <label htmlFor="ad-shots" className="w-24 rounded border border-dashed border-line hover:border-pink flex items-center justify-center text-mute text-xs cursor-pointer" style={{ aspectRatio: '16/9' }}><Ic n="plus" s={16} />Add<input id="ad-shots" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addShots(e.target.files); e.target.value = ''; }} /></label>}
        </div>
      </div>
      <div>
        <div className="text-xs text-mute mb-1.5">Genres</div>
        <div className="flex flex-wrap gap-1.5">
          {GENRES.map((x) => {
            const on = f.genres.includes(x);
            return <button type="button" key={x} aria-pressed={on} onClick={() => set('genres', on ? f.genres.filter((y) => y !== x) : [...f.genres, x])}
              className={'px-2.5 py-0.5 border-2 font-tech text-[16px] uppercase tracking-wider ' + (on ? 'border-txt bg-txt text-ink font-semibold' : 'border-line text-mute hover:text-txt')}>{x}</button>;
          })}
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field id="ad-hue" label="Generated cover colour"><input id="ad-hue" type="range" min="0" max="359" value={f.hue} onChange={(e) => set('hue', +e.target.value)} className="w-full accent-[#ff4fb8]" /></Field>
        <Field id="ad-motif" label="Generated cover pattern"><select id="ad-motif" className={INP} value={f.motif} onChange={(e) => set('motif', e.target.value)}>{MOTIFS.map((m) => <option key={m}>{m}</option>)}</select></Field>
      </div>
      <Field id="ad-desc" label="Short description"><textarea id="ad-desc" rows="2" className={INP} value={f.desc} onChange={(e) => set('desc', e.target.value)} placeholder="One or two sentences." /></Field>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {[['featured', 'Show in Featured games'], ['hero', 'Add to hero spotlight'], ['lowEnd', 'Runs on 4 GB RAM']].map(([k, label]) => (
          <label key={k} htmlFor={'ad-' + k} className="flex items-center gap-2 cursor-pointer"><input id={'ad-' + k} type="checkbox" className="accent-[#ff4fb8] w-4 h-4" checked={f[k]} onChange={(e) => set(k, e.target.checked)} />{label}</label>
        ))}
      </div>
      {err && <div role="alert" className="text-sm text-rose">{err}</div>}
      {prog && <Progress {...prog} />}
      <div className="flex gap-2 flex-wrap">
        <button type="button" className={B1} disabled={!!prog} onClick={() => submit(false)}><Ic n="plus" s={16} />Publish now</button>
        <button type="button" className={B2} disabled={!!prog} onClick={() => submit(true)}>Save as draft</button>
      </div>
    </form>
  );
}

function AddMod() {
  const A = useApp();
  const [f, setF] = useState({ gameId: A.games[0]?.id || '', name: '', ver: '1.0', desc: '', verified: true });
  const [file, setFile] = useState(null);
  const [err, setErr] = useState('');
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const [prog, setProg] = useState(null);
  const submit = async () => {
    if (prog) return;
    if (!f.name.trim()) return setErr('Enter a mod name.');
    if (!file) return setErr('Choose the mod, as a file or a folder.');
    setErr(''); setProg({ text: 'Creating the entry…', pct: 0 });
    try {
      const { id } = await api('POST', '/api/mods', { ...f, name: f.name.trim() });
      await uploadJob('mod', id, { files: file.files, label: file.name }, (text, pct) => setProg({ text, pct }));
      await A.refresh();
      A.toast(`"${f.name.trim()}" is in the Mods Hub.`);
      setF({ ...f, name: '', desc: '', ver: '1.0' }); setFile(null);
    } catch (x) { setErr(x.message); try { await A.refresh(); } catch (e) {} }
    setProg(null);
  };
  return (
    <form onSubmit={(e) => e.preventDefault()} className="border border-line bg-panel rounded-md p-4 space-y-3 min-w-0" noValidate>
      <div><h2 className="font-display uppercase tracking-widest text-sm">Upload a mod</h2><p className="text-xs text-mute">Only admins can publish mods. The author shown is your account.</p></div>
      <Field id="mu-game" label="Game">
        <select id="mu-game" className={INP} value={f.gameId} onChange={(e) => set('gameId', e.target.value)}>{A.games.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select>
      </Field>
      <div className="grid grid-cols-[1fr_90px] gap-2">
        <Field id="mu-name" label="Mod name"><input id="mu-name" className={INP} value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field id="mu-ver" label="Version"><input id="mu-ver" className={INP} value={f.ver} onChange={(e) => set('ver', e.target.value)} /></Field>
      </div>
      <Field id="mu-desc" label="Description"><textarea id="mu-desc" rows="2" className={INP} value={f.desc} onChange={(e) => set('desc', e.target.value)} /></Field>
      <BundlePick id="mu-file" label="Mod (file or folder)" value={file} onPick={setFile} hint="Files are copied to the host computer's drive." />
      <label htmlFor="mu-ver-ok" className="flex items-center gap-2 text-sm cursor-pointer"><input id="mu-ver-ok" type="checkbox" className="accent-[#ff4fb8] w-4 h-4" checked={f.verified} onChange={(e) => set('verified', e.target.checked)} />Mark as verified now (otherwise it waits in the review queue)</label>
      {err && <div role="alert" className="text-sm text-rose">{err}</div>}
      {prog && <Progress {...prog} />}
      <button type="button" className={B1} disabled={!!prog} onClick={submit}><Ic n="plus" s={16} />Publish mod</button>
    </form>
  );
}

function KeyBox() {
  const A = useApp();
  const [k, setK] = useState('');
  const save = async () => { try { await api('POST', '/api/art-key', { key: k }); await A.refresh(); A.toast('SteamGridDB key saved. Press Find images again.'); setK(''); } catch (e) { A.toast(e.message); } };
  return (
    <div className="w-full flex gap-1.5 flex-wrap items-center">
      <input aria-label="SteamGridDB key" className={INP + ' !w-64'} value={k} onChange={(e) => setK(e.target.value)} placeholder="SteamGridDB API key (for non-Steam games)" />
      <button type="button" className={B2 + ' !px-3 !py-1 text-[13px]'} disabled={!k.trim()} onClick={save}>Save key</button>
    </div>
  );
}

function ArtFinder({ g }) {
  const A = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { const r = await api('POST', `/api/games/${g.id}/find-art`, { q }); await A.refresh(); A.toast(r.note || (r.status === 'ok' ? 'Images found.' : 'No images found.')); if (r.status === 'ok') setOpen(false); }
    catch (e) { A.toast(e.message); }
    setBusy(false);
  };
  return (
    <div className="mt-0.5">
      <button type="button" className="text-[11px] text-aqua hover:underline" onClick={() => setOpen(!open)} aria-expanded={open}>{g.image && g.artSource === 'steam' || g.artSource === 'steamgriddb' ? 'Images: found automatically' : g.image ? 'Images: uploaded' : 'No images yet. Find them'}</button>
      {g.artNote && <div className="text-[11px] text-mute">{g.artNote}</div>}
      {open && (
        <div className="mt-1.5 flex gap-1.5 flex-wrap items-center">
          {!A.storage?.sgdb && <KeyBox />}
          <input aria-label="Game name to search" className={INP + ' !w-48'} value={q} onChange={(e) => setQ(e.target.value)} placeholder={'Game name (optional): ' + g.title} />
          <button type="button" className={B1 + ' !px-3 !py-1 text-[13px]'} disabled={busy} onClick={go}>{busy ? 'Searching…' : 'Find images'}</button>
        </div>
      )}
    </div>
  );
}

function ReqEditor({ g }) {
  const A = useApp();
  const s = g.specs || {};
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ cpu: s.cpu || '', ram: s.ram || '', gpu: s.gpu || '', disk: s.disk || '' });
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const save = async () => {
    setBusy(true);
    try { await api('POST', `/api/games/${g.id}/specs`, f); await A.refresh(); A.toast('Requirements saved.'); setOpen(false); } catch (e) { A.toast(e.message); }
    setBusy(false);
  };
  const fld = (k, label, ph) => <label className="block"><span className="text-[11px] text-mute">{label}</span><input className={INP + ' !py-1'} value={f[k]} onChange={(e) => set(k, e.target.value)} placeholder={ph} /></label>;
  return (
    <div className="mt-0.5">
      <button type="button" className="text-[11px] text-sun hover:underline" onClick={() => setOpen(!open)} aria-expanded={open}>{g.specs ? 'Needs ' + [g.specs.ram, g.specs.disk].filter(Boolean).join(' RAM, ') + (g.specs.disk ? ' disk' : '') + ' (edit)' : 'Set system requirements'}</button>
      {open && (
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          {fld('ram', 'Memory (RAM)', '8 GB')}{fld('disk', 'Free storage', '50 GB')}
          {fld('gpu', 'Graphics card', 'GTX 960 4 GB')}{fld('cpu', 'Processor', 'Core i5-6600')}
          <p className="col-span-2 text-[11px] text-mute">Players whose PC falls short get a warning before they install. Memory and storage need a number. Leave everything empty to remove it.</p>
          <div className="col-span-2"><button type="button" className={B1 + ' !px-3 !py-1 text-[13px]'} disabled={busy} onClick={save}>Save</button></div>
        </div>
      )}
    </div>
  );
}

function LaunchEditor({ g }) {
  const A = useApp();
  const [open, setOpen] = useState(false);
  const [files, setFiles] = useState([]);
  const [launch, setLaunch] = useState(g.launch || '');
  const [to, setTo] = useState(g.installTo || '');
  const [busy, setBusy] = useState(false);
  const show = () => { setOpen(!open); if (!open) api('GET', `/api/files/game/${g.id}`).then((r) => setFiles(r.files)).catch(() => {}); };
  const exes = files.map((x) => x.path).filter((r) => /\.(exe|bat|msi|lnk)$/i.test(r));
  const save = async () => {
    setBusy(true);
    try { await api('POST', `/api/games/${g.id}/launch`, { launch, installTo: to }); await A.refresh(); A.toast('Run file saved.'); setOpen(false); } catch (e) { A.toast(e.message); }
    setBusy(false);
  };
  return (
    <div className="mt-0.5">
      <button type="button" className="text-[11px] text-sun hover:underline" onClick={show} aria-expanded={open}>{g.launch ? 'Runs: ' + g.launch : 'Set which .exe to run'}</button>
      {open && (
        <div className="mt-1.5 space-y-1.5">
          <input aria-label="Launch file" list={'ex-' + g.id} className={INP} value={launch} onChange={(e) => setLaunch(e.target.value)} placeholder="folder/game.exe" />
          <datalist id={'ex-' + g.id}>{exes.map((x) => <option key={x} value={x} />)}</datalist>
          <input aria-label="Install location" className={INP} value={to} onChange={(e) => setTo(e.target.value)} placeholder="Suggested install folder (optional)" />
          <button type="button" className={B1 + ' !px-3 !py-1 text-[13px]'} disabled={busy} onClick={save}>Save</button>
        </div>
      )}
    </div>
  );
}

function Payments() {
  const A = useApp();
  const cur = A.pay.bank || {};
  const [f, setF] = useState({ title: cur.title || '', bank: cur.bank || '', iban: cur.iban || '', note: cur.note || '' });
  const [busy, setBusy] = useState(false);
  const [rej, setRej] = useState(null);
  const [reason, setReason] = useState('');
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const call = async (fn, ok) => { setBusy(true); try { await fn(); await A.refresh(); if (ok) A.toast(ok); } catch (e) { A.toast(e.message); } setBusy(false); };
  const save = () => call(() => api('POST', '/api/settings/payments', { bank: f }), f.iban.trim() ? 'Bank details saved.' : 'Bank details removed.');
  const setDemo = (on) => call(() => api('POST', '/api/settings/payments', { demo: on }), on ? 'Demo wallets are ON.' : 'Demo wallets are OFF. Only real payments work now.');
  const queue = A.bankQueue;
  const sm = ' !px-3 !py-1.5 text-[13px] shrink-0';
  return (
    <div className="border border-line bg-panel rounded-md p-4 space-y-4 min-w-0" id="payments-panel">
      <div><h2 className="font-display uppercase tracking-widest text-sm">Payments</h2><p className="text-xs text-mute">Customers can pay into your bank account by IBAN. You check your banking app, then confirm each payment here.</p></div>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field id="pay-title" label="Account title"><input id="pay-title" className={INP} value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="Name on the account" /></Field>
        <Field id="pay-bank" label="Bank"><input id="pay-bank" className={INP} value={f.bank} onChange={(e) => set('bank', e.target.value)} placeholder="e.g. Meezan Bank" /></Field>
      </div>
      <Field id="pay-iban" label="IBAN" hint="Pakistani IBANs are 24 characters and start with PK. It is checked for typos when you save.">
        <input id="pay-iban" className={INP + ' font-mono'} value={f.iban} onChange={(e) => set('iban', e.target.value)} placeholder="PK00 XXXX 0000 0000 0000 0000" />
      </Field>
      <Field id="pay-note" label="Note shown to customers (optional)"><input id="pay-note" className={INP} value={f.note} onChange={(e) => set('note', e.target.value)} placeholder="e.g. Include the reference code in the transfer comment" /></Field>
      <div className="flex gap-2 flex-wrap"><button type="button" className={B1} disabled={busy} onClick={save}>Save bank details</button>{A.pay.bank && <span className="text-xs text-aqua self-center">Live: customers can pay by bank transfer.</span>}</div>

      <div className={'rounded border p-3 text-sm ' + (A.pay.demo ? 'border-rose/40 bg-rose/5' : 'border-line bg-ink/40')}>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0"><div className="font-semibold">Demo JazzCash and NayaPay</div>
            <p className={'text-[13px] mt-0.5 ' + (A.pay.demo ? 'text-rose' : 'text-mute')}>{A.pay.demo ? 'ON. Anyone signed in can unlock any game for free with the test buttons. Switch it off before you take real money.' : 'OFF. Only bank transfer works, so every unlock is a payment you confirmed.'}</p></div>
          <button id="demo-toggle" type="button" role="switch" aria-checked={A.pay.demo} className={(A.pay.demo ? B1 : B2) + sm} disabled={busy} onClick={() => setDemo(!A.pay.demo)}>{A.pay.demo ? 'Turn off' : 'Turn on'}</button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2 flex-wrap gap-2"><h3 className="font-display uppercase tracking-widest text-sm">Bank payments to confirm</h3><Chip tone={queue.length ? 'sun' : 'n'}>{queue.length} waiting</Chip></div>
        {queue.length === 0 ? <p className="text-sm text-mute">Nothing waiting. New orders show up here as soon as a customer picks bank transfer.</p> : (
          <div className="divide-y divide-line border border-line rounded max-h-96 overflow-y-auto">
            {queue.map((o) => {
              const g = A.gameMap[o.gameId];
              return (
                <div key={o.id} className="p-2.5">
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{g ? g.title : o.gameId} <span className="text-mute font-normal">· {o.kind}</span></div>
                      <div className="text-xs text-mute tabular-nums">@{o.handle} · <span className="text-txt">{money(o.amount, 'PKR')}</span> · ref <span className="font-mono text-sun">{o.ref}</span></div>
                      <div className="text-xs">{o.status === 'REVIEW' ? <span>Customer says paid. Transaction ID: <span className="font-mono text-txt">{o.txn}</span></span> : <span className="text-mute">Customer has not sent a transaction ID yet.</span>}</div>
                    </div>
                    <Chip tone={o.status === 'REVIEW' ? 'pink' : 'sun'}>{o.status === 'REVIEW' ? 'Check' : 'Waiting'}</Chip>
                    <button type="button" className={B1 + sm} disabled={busy} onClick={() => { if (window.confirm(`Confirm that ${money(o.amount, 'PKR')} from @${o.handle} reached your account? This unlocks the game for them.`)) call(() => api('POST', `/api/orders/${o.id}/bank-approve`), 'Payment confirmed, game unlocked.'); }}>Confirm paid</button>
                    {rej === o.id ? null : <button type="button" className={B3 + sm} disabled={busy} onClick={() => { setRej(o.id); setReason(''); }}>Reject…</button>}
                  </div>
                  {rej === o.id && (
                    <div className="mt-2 flex gap-2 flex-wrap">
                      <label className="flex-1 min-w-[160px]"><span className="sr-only">Reason</span><input id={'rej-' + o.id} className={INP} placeholder="Reason shown to the customer" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
                      <button type="button" className={B3 + sm} disabled={busy} onClick={() => { call(() => api('POST', `/api/orders/${o.id}/bank-reject`, { reason }), 'Order rejected.'); setRej(null); }}>Confirm reject</button>
                      <button type="button" className={B2 + sm} onClick={() => setRej(null)}>Cancel</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function MailBox() {
  const A = useApp();
  const m = A.mail || { on: false, host: '', port: 465, user: '', from: '', env: false };
  const [f, setF] = useState({ host: m.host || '', port: m.port || 465, user: m.user || '', pass: '', from: m.from || '' });
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((o) => ({ ...o, [k]: v }));
  const call = async (fn, ok) => { setBusy(true); try { await fn(); await A.refresh(); if (ok) A.toast(ok); } catch (e) { A.toast(e.message); } setBusy(false); };
  const preset = (host, port) => setF((o) => ({ ...o, host, port }));
  return (
    <div className="border border-line bg-panel rounded-md p-4 space-y-3 min-w-0" id="mail-panel">
      <div><h2 className="font-display uppercase tracking-widest text-sm">Email</h2>
        <p className="text-xs text-mute">{m.on ? 'ON. New accounts must confirm their email with a 6-digit code, and players can reset a forgotten password.' : (m.open ? 'OFF. Accounts are created without a code because sign-ups are open (see below).' : 'OFF. New accounts cannot be created, because there is no way to send them a code. Fill this in and save to turn sign-ups on.')}</p></div>
      {m.env ? <p className="text-sm text-mute">Email is set by MAIL_ environment variables on this computer.</p> : (<>
        <div className="flex gap-2 flex-wrap text-[13px]"><span className="text-mute self-center">Quick fill:</span>
          <button type="button" className={B2 + ' !px-3 !py-1'} onClick={() => preset('smtp.gmail.com', 465)}>Gmail</button>
          <button type="button" className={B2 + ' !px-3 !py-1'} onClick={() => preset('smtp-mail.outlook.com', 587)}>Outlook</button></div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field id="ml-host" label="Mail server"><input id="ml-host" className={INP} value={f.host} onChange={(e) => set('host', e.target.value)} placeholder="smtp.gmail.com" /></Field>
          <Field id="ml-port" label="Port" hint="465 or 587"><input id="ml-port" className={INP} inputMode="numeric" value={f.port} onChange={(e) => set('port', e.target.value)} /></Field>
          <Field id="ml-user" label="Email login"><input id="ml-user" className={INP} value={f.user} onChange={(e) => set('user', e.target.value)} placeholder="you@gmail.com" autoComplete="off" /></Field>
          <Field id="ml-pass" label="Password" hint={m.on ? 'Leave empty to keep the saved one.' : 'For Gmail this is an App password, not your normal one.'}><input id="ml-pass" type="password" className={INP} value={f.pass} onChange={(e) => set('pass', e.target.value)} autoComplete="new-password" /></Field>
        </div>
        <Field id="ml-from" label="Show emails as coming from" hint="Example: GameBazaar <you@gmail.com>. Leave empty to use the login."><input id="ml-from" className={INP} value={f.from} onChange={(e) => set('from', e.target.value)} /></Field>
        <div className="flex gap-2 flex-wrap items-center">
          <button type="button" className={B1} disabled={busy || !f.host.trim()} onClick={() => call(() => api('POST', '/api/settings/mail', f), 'Email settings saved.')}>Save email settings</button>
          {m.on && <button type="button" className={B2 + ' !px-3'} disabled={busy} onClick={() => window.confirm('Turn email off? New accounts will not need to confirm their email.') && call(() => api('POST', '/api/settings/mail', { host: '' }), 'Email is off.')}>Turn off</button>}
        </div></>)}
      {!m.on && <div className={'rounded border p-3 text-sm flex items-center justify-between gap-3 flex-wrap ' + (m.open ? 'border-rose/40 bg-rose/5' : 'border-line bg-ink/40')}>
        <p className={'text-[13px] min-w-0 flex-1 ' + (m.open ? 'text-rose' : 'text-mute')}>{m.open ? 'Sign-ups are OPEN without a code, so anyone can type any email. Only for an offline LAN party.' : 'Sign-ups are paused until email is on. Every new account needs a code sent to a real address.'}</p>
        <button type="button" role="switch" aria-checked={!!m.open} className={(m.open ? B1 : B2) + ' !px-3 !py-1.5 text-[13px] shrink-0'} disabled={busy} onClick={() => call(() => api('POST', '/api/settings/signup', { open: !m.open }), m.open ? 'Sign-ups are paused until email is on.' : 'Sign-ups are open without email codes.')}>{m.open ? 'Close sign-ups' : 'Open sign-ups (offline)'}</button></div>}
      {m.on && <div className="flex gap-2 flex-wrap items-center">
        <input aria-label="Send a test email to" className={INP + ' max-w-[260px]'} value={to} onChange={(e) => setTo(e.target.value)} placeholder="Send a test email to..." />
        <button type="button" className={B2 + ' !px-3'} disabled={busy || !to.trim()} onClick={() => call(() => api('POST', '/api/settings/mail/test', { to }), 'Test email sent. Check the inbox and spam.')}>Send test</button></div>}
    </div>
  );
}

function Activity() {
  const A = useApp();
  const a = A.activity;
  const [geo, setGeo] = useState(!!(a && a.geo));
  const [notify, setNotify] = useState((a && a.notify) || '');
  const [busy, setBusy] = useState(false);
  if (!a) return null;
  const tile = (n, label, tone) => <div className="border border-line rounded bg-ink/40 p-3 text-center min-w-0"><div className={'text-2xl font-display tabular-nums ' + (tone || '')}>{n}</div><div className="text-[11px] text-mute uppercase tracking-wider mt-0.5">{label}</div></div>;
  const ago = (s) => (s < 90 ? 'just now' : Math.round(s / 60) + ' min ago');
  const save = async () => { setBusy(true); try { await api('POST', '/api/settings/activity', { geo, notify }); await A.refresh(); A.toast('Activity settings saved.'); } catch (e) { A.toast(e.message); } setBusy(false); };
  return (
    <div className="border border-line bg-panel rounded-md p-4 space-y-3 min-w-0" id="activity-panel">
      <div><h2 className="font-display uppercase tracking-widest text-sm">Players and activity</h2><p className="text-xs text-mute">Updates every few seconds. "Online" means active in the last 5 minutes.</p></div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{tile(a.total, 'Players')}{tile(a.today, 'New today')}{tile(a.week, 'New this week')}{tile(a.online, 'Online now', a.online ? 'text-aqua' : '')}</div>
      <div className="grid lg:grid-cols-2 gap-3">
        <div><h3 className="text-xs uppercase tracking-wider text-mute mb-1.5">Online now</h3>
          <div className="border border-line rounded divide-y divide-line max-h-56 overflow-y-auto">
            {a.onlineList.map((x) => <div key={x.handle} className="p-2 text-sm flex gap-2 flex-wrap items-baseline"><span className="font-medium">@{x.handle}</span>{x.role === 'admin' && <Chip tone="aqua">Admin</Chip>}<span className="text-mute text-xs">{x.dev}{x.place ? ' · ' + x.place : ''} · {ago(x.ago)}</span></div>)}
            {a.onlineList.length === 0 && <div className="p-4 text-center text-sm text-mute">Nobody is online right now.</div>}
          </div></div>
        <div><h3 className="text-xs uppercase tracking-wider text-mute mb-1.5">Newest accounts</h3>
          <div className="border border-line rounded divide-y divide-line max-h-56 overflow-y-auto">
            {a.recent.map((x) => <div key={x.handle} className="p-2 text-sm flex gap-2 flex-wrap items-baseline"><span className="font-medium">@{x.handle}</span><span className="text-mute text-xs">joined {dateStr(x.since)}{x.dev ? ' · ' + x.dev : ''}{x.place ? ' · ' + x.place : ''}</span></div>)}
            {a.recent.length === 0 && <div className="p-4 text-center text-sm text-mute">No player accounts yet.</div>}
          </div></div>
      </div>
      <div className="border-t border-line pt-3 grid sm:grid-cols-2 gap-3 items-start">
        <label className="flex gap-2.5 items-start text-sm cursor-pointer"><input type="checkbox" className="mt-1" checked={geo} onChange={(e) => setGeo(e.target.checked)} /><span><span className="font-medium">Show the city and country players connect from</span><span className="block text-xs text-mute mt-0.5">Looks up each public address with an online service (ipwho.is), so it needs internet and shares that address with them. Off by default. Devices on your own network always show as "Local network". Only a shortened address is kept.</span></span></label>
        <div><label htmlFor="ac-mail" className="block text-xs text-mute mb-1">Email me when someone creates an account</label>
          <input id="ac-mail" className={INP} placeholder={a.mailOn ? 'you@gmail.com' : 'Turn on Email below first'} value={notify} onChange={(e) => setNotify(e.target.value)} disabled={!a.mailOn && !notify} />
          <p className="text-[11px] text-mute mt-1">You also get a pop-up in the admin panel while you have the site open.</p></div>
      </div>
      <div><button type="button" className={B1} disabled={busy} onClick={save}>Save</button></div>
    </div>
  );
}

function StorageBar() {
  const A = useApp();
  if (!A.storage) return null;
  const { used, cap } = A.storage; const pct = Math.min(1, used / cap);
  return (
    <div className="border border-line bg-panel rounded-md p-3 max-w-xl" role="status" aria-label="Storage used">
      <div className="flex justify-between gap-3 text-xs mb-1.5"><span className="text-mute uppercase tracking-wider">Storage on this computer</span><span className="tabular-nums"><span className="text-txt">{fmtSize(used)}</span> <span className="text-mute">of {fmtSize(cap)}</span></span></div>
      <div className="h-2.5 bg-ink border border-line"><div className={'h-full ' + (pct > 0.9 ? 'bg-rose' : 'bg-pink')} style={{ width: pct * 100 + '%' }} /></div>
    </div>
  );
}

function Catalogue() {
  const A = useApp();
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [findBusy, setFindBusy] = useState(false);
  const [delId, setDelId] = useState(null);
  const [delTxt, setDelTxt] = useState('');
  const rows = A.games.filter((g) => !q || g.title.toLowerCase().includes(q.toLowerCase()));
  const live = A.games.filter((g) => g.listed).length;
  const drafts = A.games.filter((g) => g.draft).length;
  const sm = ' !px-3 !py-1.5 text-[13px] shrink-0';
  return (
    <div className="border border-line bg-panel rounded-md p-4 min-w-0">
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <h2 className="font-display uppercase tracking-widest text-sm">Store catalogue</h2>
        <Chip tone="aqua">{live} live · {drafts} draft · {A.games.length - live - drafts} delisted</Chip>
      </div>
      <div className="mb-3 flex items-center gap-2 flex-wrap">
        <button id="find-all-art" type="button" className={B2 + sm} disabled={findBusy || A.games.every((g) => g.image)} onClick={async () => { setFindBusy(true); try { const r = await api('POST', '/api/games/find-art-all'); A.toast(r.count ? 'Searching images for ' + r.count + ' games. This takes a minute. Reload to see them.' : 'Every game already has images.'); } catch (e) { A.toast(e.message); } setFindBusy(false); }}>Find images for all games</button>
        <span className="text-[11px] text-mute">{A.games.filter((g) => !g.image).length} without a poster. The server also retries by itself every 10 minutes.</span>
      </div>
      <label className="block mb-3"><span className="sr-only">Filter catalogue</span><input id="ad-filter" className={INP} placeholder="Filter by title" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="max-h-[560px] overflow-y-auto divide-y divide-line border border-line rounded">
        {rows.map((g) => (
          <div key={g.id} className="p-2.5 flex items-center gap-3 flex-wrap">
            <div className="w-16 shrink-0 rounded overflow-hidden"><Cover g={g} ratio="16/9" label="none" /></div>
            <div className="min-w-0 flex-1">
              <div className={'text-sm font-medium truncate ' + (g.listed ? '' : 'text-mute')}>{g.title}</div>
              <div className="text-xs text-mute truncate tabular-nums">{g.publisher} · {money(sale(g), 'PKR')}{g.uploader ? ' · by ' + g.uploader : ''}</div>
              {g.build && <div className="text-[11px] text-mute truncate">Build: {g.build}</div>}
              {g.hasBuild && <LaunchEditor g={g} />}
              <ReqEditor g={g} />
              {g.hasBuild && <div className="mt-0.5"><button type="button" className="text-[11px] text-sun hover:underline" title="The shared pack of DirectX and Visual C++ installers. Free for every player, hidden from the store." onClick={() => A.setRuntime(g.id, !g.runtime)}>{g.runtime ? '✓ This is the runtime pack. Click to undo' : 'Use as the shared runtime pack'}</button></div>}
              <ArtFinder g={g} />
            </div>
            {g.draft ? (
              <div className="flex items-center gap-1.5 shrink-0"><Chip tone="pink">Draft</Chip><button className={B1 + sm} onClick={() => A.approveGame(g.id)}>Approve</button></div>
            ) : g.listed ? (
              confirm === g.id ? (
                <div className="flex gap-1.5 shrink-0">
                  <button className={B3 + sm} onClick={() => { A.setListed(g.id, false); setConfirm(null); }}>Confirm delist</button>
                  <button className={B2 + sm} onClick={() => setConfirm(null)}>Cancel</button>
                </div>
              ) : <button className={B2 + sm} onClick={() => setConfirm(g.id)}>Delist</button>
            ) : <>
              <div className="flex items-center gap-1.5 shrink-0"><Chip tone="rose">Delisted</Chip><button className={B2 + sm} onClick={() => A.setListed(g.id, true)}>Relist</button>
                {delId !== g.id && <button className={B3 + sm} onClick={() => setDelId(g.id)}>Delete</button>}</div>
              {delId === g.id && (
                <div className="basis-full flex items-center gap-2 flex-wrap rounded border border-rose/40 bg-rose/5 p-2.5">
                  <span className="text-[13px] text-rose">This removes {g.title} and its files for good. Type its title to confirm.</span>
                  <input aria-label={'Type ' + g.title + ' to confirm'} className={INP + ' !py-1 max-w-[240px]'} placeholder={g.title} value={delTxt} onChange={(e) => setDelTxt(e.target.value)} />
                  <button className={B3 + sm} disabled={delTxt.trim().toLowerCase() !== g.title.toLowerCase()} onClick={async () => { if (await A.deleteGame(g.id, delTxt)) { setDelId(null); setDelTxt(''); } }}>Delete permanently</button>
                  <button className={B2 + sm} onClick={() => { setDelId(null); setDelTxt(''); }}>Cancel</button>
                </div>
              )}
            </>}
          </div>
        ))}
        {rows.length === 0 && <div className="p-6 text-center text-sm text-mute">No games match.</div>}
      </div>
      <p className="text-xs text-mute mt-2">Delist hides a game and you can Relist it any time. Delete permanently removes its files and cannot be undone (a copy of your data is saved first). It only works if nobody owns the game.</p>
    </div>
  );
}

function ModQueue() {
  const A = useApp();
  const q = A.mods.filter((m) => !m.verified);
  return (
    <div className="border border-line bg-panel rounded-md p-4 min-w-0">
      <div className="flex items-center justify-between mb-3"><h2 className="font-display uppercase tracking-widest text-sm">Mod review queue</h2><Chip tone="rose">{q.length} waiting</Chip></div>
      {q.length === 0 ? <p className="text-sm text-mute">Every mod has been reviewed.</p> : (
        <div className="divide-y divide-line border border-line rounded max-h-72 overflow-y-auto">
          {q.map((m) => (
            <div key={m.id} className="p-2.5 flex items-center gap-3 flex-wrap">
              <div className="min-w-0 flex-1"><div className="text-sm font-medium truncate">{m.name}</div><div className="text-xs text-mute truncate">@{m.author} · {A.gameMap[m.gameId]?.title} · {dateStr(m.released)}</div></div>
              <button className={B1 + ' !px-3 !py-1.5 text-[13px]'} onClick={() => A.verifyMod(m.id, true)}>Approve</button>
              <button className={B3 + ' !px-3 !py-1.5 text-[13px]'} onClick={() => A.verifyMod(m.id, false)}>Reject</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Users() {
  const A = useApp();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [reason, setReason] = useState('');
  const rows = A.users.filter((u) => u.role !== 'admin' && (!q || u.handle.toLowerCase().includes(q.toLowerCase())));
  const sm = ' !px-3 !py-1.5 text-[13px] shrink-0';
  return (
    <div className="border border-line bg-panel rounded-md p-4 min-w-0">
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap"><h2 className="font-display uppercase tracking-widest text-sm">Players and bans</h2><Chip tone="rose">{A.users.filter((u) => u.banned).length} banned now</Chip></div>
      <label className="block mb-3"><span className="sr-only">Find a player</span><input id="us-filter" className={INP} placeholder="Find a player" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      <div className="divide-y divide-line border border-line rounded max-h-80 overflow-y-auto">
        {rows.map((u) => (
          <div key={u.handle} className="p-2.5">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium truncate">@{u.handle} {u.banned && <Chip tone="rose">Banned</Chip>}</div>
                <div className="text-xs text-mute tabular-nums">Account age {ageStr(u.since)} · {u.bans} {u.bans === 1 ? 'ban' : 'bans'} on record{u.banned && u.reason ? ' · ' + u.reason : ''}</div>
              </div>
              {u.banned ? <button className={B2 + sm} onClick={() => A.unbanUser(u.handle)}>Lift ban</button>
                : open === u.handle ? null : <button className={B3 + sm} onClick={() => { setOpen(u.handle); setReason(''); }}>Ban…</button>}
            </div>
            {open === u.handle && !u.banned && (
              <div className="mt-2 flex gap-2 flex-wrap">
                <label className="flex-1 min-w-[160px]"><span className="sr-only">Reason</span><input id={'ban-reason-' + u.handle} className={INP} placeholder="Reason (shown to the player)" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
                <button className={B3 + sm} disabled={!reason.trim()} onClick={() => { A.banUser(u.handle, reason.trim()); setOpen(null); }}>Confirm ban</button>
                <button className={B2 + sm} onClick={() => setOpen(null)}>Cancel</button>
              </div>
            )}
          </div>
        ))}
        {rows.length === 0 && <div className="p-6 text-center text-sm text-mute">No players match.</div>}
      </div>
      <p className="text-xs text-mute mt-2">A ban adds to the public ban count, blocks sign-in and removes the player's Preloved listings. Admin accounts cannot be banned.</p>
    </div>
  );
}

export function Admin() {
  const A = useApp();
  if (!A.isAdmin) {
    return (
      <div className="max-w-md mx-auto text-center border border-line bg-panel rounded-md p-8 mt-8">
        <Ic n="lock" s={32} className="mx-auto text-mute" />
        <h1 className="font-display text-2xl mt-3">Admins only</h1>
        <p className="text-mute mt-2 text-sm">Uploading games and mods, approving, delisting and banning are limited to the two admin accounts.</p>
        <button className={B2 + ' mt-5'} onClick={() => A.go('store')}>Back to store</button>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display uppercase text-2xl sm:text-3xl tracking-wider chrome">Admin Panel</h1>
        <p className="text-mute mt-1">Signed in as <span className="text-txt font-semibold">{A.me}</span>. Changes appear in the store immediately.</p>
      </div>
      <StorageBar />
      <Activity />
      <Payments />
      <MailBox />
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        <AddGame />
        <Catalogue />
      </div>
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        <AddMod />
        <ModQueue />
      </div>
      <div className="grid xl:grid-cols-2 gap-4 items-start">
        <Users />
        <div className="border border-line bg-panel rounded-md p-4 min-w-0">
          <h2 className="font-display uppercase tracking-widest text-sm mb-3">Audit log</h2>
          <ul className="text-sm divide-y divide-line border border-line rounded max-h-80 overflow-y-auto">
            {A.log.map((l, i) => <li key={i} className="p-2.5 flex gap-3"><span className="text-mute tabular-nums shrink-0">{l.t}</span><span className="text-sun shrink-0">{l.admin}</span><span className="min-w-0">{l.text}</span></li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
