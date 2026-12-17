const { createContext, useContext } = React;

/* ---------- money & dates ---------- */
export const RATE = { PKR: 1, USD: 1 / 278, EUR: 1 / 302 };
export const money = (pkr, cur = 'PKR') => {
  if (cur === 'PKR') return 'PKR ' + Math.round(pkr).toLocaleString('en-US');
  const v = pkr * RATE[cur];
  return (cur === 'USD' ? '$' : '€') + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};
const NOW = new Date();
export const monthsBetween = (iso) => Math.max(0, Math.round((NOW - new Date(iso)) / 2629800000));
export const ageStr = (iso) => {
  const m = monthsBetween(iso);
  const y = Math.floor(m / 12);
  const r = m % 12;
  return y ? `${y}y ${r}m` : `${r}m`;
};
export const dateStr = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const sale = (g) => Math.round((g.price * (1 - g.disc / 100)) / 10) * 10;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const maxResale = (g) => Math.max(100, Math.floor((sale(g) * 0.95) / 50) * 50);
export const suggest = (g, completion) => {
  const f = clamp(0.9 - 0.03 * monthsBetween(g.release), 0.3, 0.9);
  const p = Math.round((g.price * f * (1 - (0.12 * completion) / 100)) / 50) * 50;
  return clamp(p, Math.min(100, maxResale(g)), maxResale(g));
};
export const split = (p) => {
  const seller = Math.round(p * 0.65);
  const pub = Math.round(p * 0.25);
  return { seller, pub, plat: p - seller - pub };
};
export const ratingLabel = (r) =>
  r == null ? 'No reviews yet' : r >= 95 ? 'Overwhelmingly Positive' : r >= 80 ? 'Very Positive' : r >= 70 ? 'Mostly Positive' : 'Mixed';
export const sha = async (handle, pw) => {
  const b = new TextEncoder().encode(handle.toLowerCase() + ':' + pw + ':gb1');
  const d = await crypto.subtle.digest('SHA-256', b);
  return [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join('');
};
export const rand = (n, chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789') =>
  Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join('');

/* ---------- procedural cover art (no images, tiny SVG) ---------- */
export const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const rng = (seed) => {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const PAL = [
  { bg: '#ff5fa2', a: '#fff1e6', b: '#1b1340' },
  { bg: '#1fd6c4', a: '#0b2a3a', b: '#fff1b8' },
  { bg: '#1b2150', a: '#ff5fa2', b: '#1fd6c4' },
  { bg: '#ffb454', a: '#e8336d', b: '#1b1340' },
  { bg: '#6c3fd1', a: '#ffb454', b: '#1fd6c4' },
  { bg: '#f4e8d8', a: '#e8336d', b: '#0f1b3d' },
];
const palOf = (art) => PAL[Math.floor(((art.h1 % 360) + 360) % 360 / 60) % 6];

function motifEls(motif, w, h, r, P) {
  const k = Math.min(w, h);
  const out = [];
  if (motif === 'slash') {
    for (let i = 0; i < 5; i++) {
      const x = -h * 0.2 + i * (w / 3.2) + r() * 20, bw = k * (0.12 + r() * 0.14);
      out.push(<polygon key={i} points={`${x},0 ${x + bw},0 ${x + bw - h * 0.5},${h} ${x - h * 0.5},${h}`} fill={i % 2 ? P.a : P.b} />);
    }
  } else if (motif === 'rings') {
    const cx = w * (0.6 + r() * 0.2), cy = h * (0.38 + r() * 0.15);
    [0.62, 0.5, 0.38, 0.26, 0.14].forEach((m, i) => out.push(<circle key={i} cx={cx} cy={cy} r={k * m} fill={i % 2 ? P.bg : i === 4 ? P.b : P.a} />));
  } else if (motif === 'peaks') {
    out.push(<circle key="sun" cx={w * (0.55 + r() * 0.25)} cy={h * 0.33} r={k * 0.2} fill={P.a} />);
    for (let l = 0; l < 2; l++) {
      const base = h * (0.62 + l * 0.14);
      let pts = `0,${h} `;
      for (let x = 0; x <= w + 1; x += w / 4) pts += `${x},${base - r() * h * 0.24} `;
      pts += `${w},${h}`;
      out.push(<polygon key={'p' + l} points={pts} fill={l ? '#090b1d' : P.b} />);
    }
  } else if (motif === 'chevrons') {
    for (let i = 0; i < 5; i++) {
      const y = h * 0.28 + i * h * 0.13;
      out.push(<polyline key={i} points={`-4,${y} ${w / 2},${y - h * 0.17} ${w + 4},${y}`} fill="none" stroke={i % 2 ? P.a : P.b} strokeWidth={k * 0.075} />);
    }
  } else if (motif === 'pixels') {
    const cols = 10, cell = w / cols, rows = Math.ceil(h / cell);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (r() < 0.16) out.push(<rect key={x + '-' + y} x={x * cell} y={y * cell} width={cell} height={cell} fill={r() < 0.5 ? P.a : P.b} />);
  } else if (motif === 'grid') {
    const hz = h * 0.58;
    out.push(<circle key="sun" cx={w / 2} cy={hz} r={k * 0.24} fill={P.a} />);
    out.push(<rect key="gnd" x="0" y={hz} width={w} height={h - hz} fill="#090b1d" />);
    for (let i = -6; i <= 6; i++) out.push(<line key={'v' + i} x1={w / 2} y1={hz} x2={w / 2 + i * w * 0.18} y2={h} stroke={P.b} strokeWidth="2" />);
    for (let j = 1; j <= 7; j++) { const y = hz + (h - hz) * Math.pow(j / 7, 2); out.push(<line key={'h' + j} x1="0" x2={w} y1={y} y2={y} stroke={P.b} strokeWidth="2" />); }
  } else if (motif === 'sunset') {
    const hz = h * 0.64, cx = w / h > 1.8 ? w * 0.72 : w / 2, R = k * 0.3, cy = hz - R * 0.35;
    const bands = ['#1b1340', '#2c1a63', '#4b1f72', '#7b2580', '#b32a86'];
    bands.forEach((c, i) => out.push(<rect key={'b' + i} x="0" y={(hz / bands.length) * i} width={w} height={hz / bands.length + 1} fill={c} />));
    const cid = 'sc' + w + 'x' + h;
    out.push(<defs key="d"><clipPath id={cid}><circle cx={cx} cy={cy} r={R} /></clipPath></defs>);
    const sl = [];
    for (let i = 0; i < 10; i++) { const y = cy - R + (i * 2 * R) / 10, th = ((2 * R) / 10) * (i < 4 ? 1 : 1 - (i - 3) * 0.14); sl.push(<rect key={i} x={cx - R} y={y} width={R * 2} height={Math.max(1, th)} fill={i < 3 ? '#ffd166' : i < 6 ? '#ff8a4c' : '#ff4f9a'} />); }
    out.push(<g key="sun" clipPath={`url(#${cid})`}>{sl}</g>);
    out.push(<rect key="gnd" x="0" y={hz} width={w} height={h - hz} fill="#0b0824" />);
    out.push(<rect key="hz" x="0" y={hz} width={w} height="3" fill="#ff5fa2" />);
    for (let i = -8; i <= 8; i++) out.push(<line key={'v' + i} x1={cx} y1={hz} x2={cx + i * w * 0.16} y2={h} stroke="#ff5fa2" strokeWidth="1.5" />);
    for (let j = 1; j <= 7; j++) { const y = hz + (h - hz) * Math.pow(j / 7, 2); out.push(<line key={'h' + j} x1="0" x2={w} y1={y} y2={y} stroke="#1fd6c4" strokeWidth="1.5" />); }
  }
  return out;
}

export function Art({ art, seed, w, h }) {
  const P = palOf(art);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
      <rect width={w} height={h} fill={P.bg} />
      {motifEls(art.motif, w, h, rng(hash(seed)), P)}
    </svg>
  );
}

/* label: 'md' title over a dark fade at the bottom, 'none' art only. Uses the poster image when there is one. */
export function Cover({ g, fill = false, ratio = '3/4', label = 'md', className = '' }) {
  const dims = fill ? [1200, 520] : ratio === '3/4' ? [300, 400] : [640, 360];
  return (
    <div className={'overflow-hidden bg-raise ' + (fill ? 'absolute inset-0 ' : 'relative ') + className} style={fill ? undefined : { aspectRatio: ratio }}>
      {g.image ? <img src={g.image} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /> : <Art art={g.art} seed={g.id} w={dims[0]} h={dims[1]} />}
      {label !== 'none' && !g.image && (
        <div className="absolute inset-x-0 bottom-0 p-2.5 pt-10 bg-gradient-to-t from-black/80 to-transparent text-left">
          <span className="font-display font-bold uppercase leading-[1.05] tracking-wide text-white text-[15px] block">{g.title}</span>
        </div>
      )}
    </div>
  );
}

const SHOT_MOTIFS = ['slash', 'rings', 'peaks', 'chevrons', 'pixels', 'grid'];
export function Shot({ g, i, className = '' }) {
  const img = g.shots && g.shots[i];
  const m = SHOT_MOTIFS[(SHOT_MOTIFS.indexOf(g.art.motif) + 1 + i) % SHOT_MOTIFS.length];
  const art = { h1: (g.art.h1 + i * 25) % 360, h2: (g.art.h2 + i * 25) % 360, motif: m };
  return (
    <div className={'relative overflow-hidden bg-raise ' + className} style={{ aspectRatio: '16/9' }}>
      {img ? <img src={img} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /> : <Art art={art} seed={g.id + 's' + i} w={640} h={360} />}
    </div>
  );
}

/* ---------- icons ---------- */
const P = {
  check: <path d="M5 12l4 4 10-10" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  search: <><circle cx="11" cy="11" r="6" /><path d="M20 20l-4-4" /></>,
  shield: <><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="1.5" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  down: <path d="M6 9l6 6 6-6" />,
  back: <path d="M15 6l-6 6 6 6" />,
  next: <path d="M9 6l6 6-6 6" />,
  up: <><path d="M4 20h3V11H4zM10.5 20h3V6h-3zM17 20h3V3h-3z" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  tag: <><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1" /></>,
  bolt: <path d="M13 3L5 14h6l-1 7 8-11h-6z" />,
  dl: <path d="M12 4v11m-4-4l4 4 4-4M5 20h14" />,
  play: <path d="M7 4l13 8-13 8z" />,
  folder: <path d="M3 6h7l2 2h9v11H3z" />,
  box: <><path d="M3 7l9-4 9 4-9 4z" /><path d="M3 7v10l9 4 9-4V7M12 11v10" /></>,
};
export const Ic = ({ n, s = 16, className = '' }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={'shrink-0 ' + className} aria-hidden="true">{P[n]}</svg>
);

/* ---------- atoms ---------- */
export const BTN = 'inline-flex items-center justify-center gap-2 rounded px-4 py-2 text-sm font-tech text-[15px] font-semibold transition-colors disabled:opacity-45 disabled:cursor-not-allowed';
export const B1 = BTN + ' bg-pink text-[#14102e] glow-cta font-bold uppercase tracking-wide';
export const B2 = BTN + ' border-2 border-line text-txt uppercase tracking-wide hover:border-aqua hover:text-aqua disabled:hover:border-line disabled:hover:text-txt';
export const B3 = BTN + ' border-2 border-rose/70 text-rose uppercase tracking-wide hover:bg-rose/10';
export function Logo({ big }) {
  return (
    <span className="y2k-logo flex items-center gap-2">
      <span aria-hidden="true" className={(big ? 'w-10 h-10 rounded-lg text-[22px]' : 'w-7 h-7 rounded-md text-[15px]') + ' flex items-center justify-center font-bold text-[#1a1203]'} style={{ background: 'linear-gradient(135deg,#ffb3ec,#c9a8ff,#8fdcff)' }}>G</span>
      <span className={'font-display leading-none chrome' + (big ? ' text-[26px]' : '')}>GameBazaar</span>
    </span>
  );
}
export const INP = 'w-full bg-ink border border-line rounded px-3 py-2 text-sm text-txt placeholder:text-mute/70 focus:border-pink focus:outline-none';

const TONES = {
  n: 'border-line text-mute',
  pink: 'border-pink/40 text-pink bg-pink/10',
  aqua: 'border-aqua/35 text-aqua bg-aqua/10',
  rose: 'border-rose/40 text-rose bg-rose/10',
  sun: 'border-sun/40 text-sun bg-sun/10',
};
export const Chip = ({ tone = 'n', children, className = '' }) => (
  <span className={'inline-flex items-center gap-1 text-[12px] leading-4 px-1.5 py-0.5 border whitespace-nowrap font-tech uppercase tracking-wider font-semibold ' + TONES[tone] + ' ' + className}>{children}</span>
);

export const Disc = ({ v, big = false }) =>
  v > 0 ? (
    <span className={'inline-block rounded-[3px] bg-[#62d98f] text-[#06210f] font-bold tabular-nums ' + (big ? 'px-2 py-1 text-base' : 'px-1.5 py-0.5 text-[13px]')}>-{v}%</span>
  ) : null;

export const SectionHead = ({ title, sub, right }) => (
  <div className="flex items-end justify-between gap-3 mb-3">
    <div className="min-w-0">
      <h2 className="font-display font-semibold text-xl text-txt">{title}</h2>
      {sub && <p className="text-mute text-[13px] mt-0.5">{sub}</p>}
    </div>
    {right}
  </div>
);

export const Bar = ({ v, tone = 'bg-sun' }) => (
  <div className="h-2 bg-raise overflow-hidden"><div className={'h-full ' + tone} style={{ width: v + '%' }} /></div>
);

/* ---------- context ---------- */
export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
