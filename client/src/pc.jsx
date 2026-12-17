import { useApp } from './lib.jsx';
import { pcIssues } from './pcrules.js';
export { pcIssues };

/* What the browser can tell us without the launcher. RAM is rounded and capped at 8 GB, so it is only an estimate. */
let cached = null;
export function browserPc() {
  if (cached) return cached;
  let gpu = '';
  try {
    const c = document.createElement('canvas'), gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    const x = gl && gl.getExtension('WEBGL_debug_renderer_info');
    if (x) gpu = String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL) || '');
  } catch (e) {}
  const m = gpu.match(/^ANGLE \((.*)\)$/);
  if (m) { const parts = m[1].split(', '); gpu = (parts[1] || parts[0] || '').replace(/\s*Direct3D\d+.*$/, '').replace(/\s*\(0x[0-9a-f]+\)$/i, ''); }
  cached = { source: 'browser', windows: /Windows/.test(navigator.userAgent || ''), ramGb: navigator.deviceMemory || 0, cores: navigator.hardwareConcurrency || 0, gpus: gpu ? [gpu] : [], freeGb: 0, os: '' };
  return cached;
}

export const DISCLAIMER = 'This is only an estimate. If you install anyway, GameBazaar is not responsible for crashes, slow performance, or any damage to your PC or files.';

export function PcCheck({ g, compact }) {
  const A = useApp();
  const pc = A.pc;
  if (!pc || !g || g.runtime) return null;
  const issues = pcIssues(g, pc);
  const exact = pc.source === 'launcher';
  if (issues.length) {
    return (
      <div role="alert" className="border border-rose/50 bg-rose/10 rounded-md p-4 text-sm" id="pc-warning">
        <div className="font-semibold text-rose">{pc.windows === false ? 'This device can’t run PC games' : `Your PC may not be able to run ${g.title}`}</div>
        <ul className="mt-2 space-y-1.5">{issues.map((i) => <li key={i.k}><span className="font-medium">{i.t}.</span> <span className="text-txt/85">{i.d}</span></li>)}</ul>
        {pc.windows !== false && <p className="text-[12px] text-mute mt-3">{DISCLAIMER}</p>}
        {!exact && pc.windows !== false && <p className="text-[12px] text-mute mt-1">Estimated from your browser. The GameBazaar Launcher checks your real RAM, graphics card and free space.</p>}
      </div>
    );
  }
  if (compact || !g.specs) return null;
  if (exact) {
    return <div className="border border-aqua/40 bg-aqua/5 rounded-md px-4 py-3 text-sm" id="pc-ok"><span className="text-aqua font-semibold">Your PC meets the minimum requirements.</span> <span className="text-mute text-[12px]">{[pc.ramGb ? Math.round(pc.ramGb * 10) / 10 + ' GB RAM' : '', (pc.gpus || [])[0] || '', pc.freeGb ? Math.round(pc.freeGb) + ' GB free' : ''].filter(Boolean).join(' · ')}</span></div>;
  }
  return <div className="border border-line bg-panel rounded-md px-4 py-3 text-sm text-mute" id="pc-ok">Looks fine from here. Install the GameBazaar Launcher for an exact check of your RAM, graphics card and free space.</div>;
}
