/* Pure rules: compare a game's minimum requirements with what we know about this PC. No React in here so it can be tested alone. */
export const gbOf = (s) => {
  const m = String(s || '').match(/(\d+(?:[.,]\d+)?)\s*(TB|GB|MB)?/i);
  if (!m) return 0;
  const n = parseFloat(m[1].replace(',', '.')), u = (m[2] || 'GB').toUpperCase();
  return u === 'TB' ? n * 1024 : u === 'MB' ? n / 1024 : n;
};
const NEEDS_DEDICATED = /\b(GTX|RTX|GT\s?\d|RX\s?\d|Quadro|R[579]\s?\d{3}|HD\s?[4-7]\d{3})\b/i;
const IS_DEDICATED = /(GeForce|GTX|RTX|Quadro|Radeon\s*(RX|R[579]\s*\d{3}|HD\s*[4-7]\d{3}|Pro)|\bArc\b)/i;
const UNKNOWN_GPU = /SwiftShader|llvmpipe|Basic Render|Basic Display|Software|Remote Display|Parsec|Virtual/i;

/* pc = { source: 'launcher' | 'browser', windows, ramGb, freeGb, gpus: [] }  ->  list of { k, t, d } problems */
export function pcIssues(g, pc) {
  const out = [];
  if (!pc || !g || g.runtime) return out;
  if (pc.windows === false) return [{ k: 'os', t: 'This device is not a Windows PC', d: 'GameBazaar games are Windows PC games. You can still buy it and play it later on a Windows PC.' }];
  const sp = g.specs;
  if (!sp) return out;
  const exact = pc.source === 'launcher';
  const needRam = gbOf(sp.ram), ram = +pc.ramGb || 0;
  if (needRam > 0 && ram > 0 && ram < needRam * 0.7 && (exact || ram < 8)) out.push({ k: 'ram', t: 'Not enough memory (RAM)', d: `Needs ${needRam} GB. This PC has ${exact ? '' : 'about '}${+ram.toFixed(1)} GB.` });
  const needDisk = gbOf(sp.disk), free = +pc.freeGb || 0;
  if (exact && needDisk > 0 && free > 0 && free < needDisk) out.push({ k: 'disk', t: 'Not enough free storage', d: `Needs ${needDisk} GB. Only ${+free.toFixed(1)} GB is free on the drive where games install. You can change that drive in Library.` });
  const needGpu = String(sp.gpu || ''), names = (pc.gpus || []).filter((n) => n && !UNKNOWN_GPU.test(n));
  if (NEEDS_DEDICATED.test(needGpu) && !/intel|integrated/i.test(needGpu) && names.length && !names.some((n) => IS_DEDICATED.test(n))) out.push({ k: 'gpu', t: 'Graphics card is probably too weak', d: `Needs ${needGpu}. This PC has ${names.join(', ')}, which looks like graphics built into the processor.` });
  return out;
}
