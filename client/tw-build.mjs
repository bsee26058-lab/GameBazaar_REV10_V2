// Compiles the Tailwind CSS this app needs into a static stylesheet (no CDN at runtime).
import { compile } from '/opt/npm-tools/node_modules/tailwindcss/dist/lib.mjs';
import fs from 'fs'; import path from 'path';
const root = '/opt/npm-tools/node_modules/tailwindcss/';
const input = `@layer theme, base, components, utilities;
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "tailwindcss/utilities.css" layer(utilities);
@theme {
  --color-ink:#090b1d; --color-panel:#11153a; --color-raise:#1b2150; --color-line:#2c3578; --color-txt:#fff6ee; --color-mute:#9ba4d8;
  --color-pink:#ff5fa2; --color-aqua:#1fd6c4; --color-sun:#ffb454; --color-rose:#ff4d4d;
  --font-display: Michroma, Orbitron, Impact, sans-serif; --font-tech: "Barlow Condensed", "Arial Narrow", sans-serif; --font-logo: Michroma, sans-serif;
  --font-sans: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
  --radius-xs: 2px; --radius-sm: 2px; --radius-md: 3px;
}
@layer base { *, ::before, ::after { border-color: #2c3578; } }`;
const c = await compile(input, {
  base: root,
  loadStylesheet: async (id, base) => {
    const p = id.startsWith('tailwindcss/') ? path.join(root, id.slice('tailwindcss/'.length)) : path.resolve(base, id);
    return { path: p, base: path.dirname(p), content: fs.readFileSync(p, 'utf8') };
  },
});
const dir = new URL('./src/', import.meta.url).pathname;
const src = fs.readdirSync(dir).filter((f) => /\.(jsx?|html)$/.test(f)).map((f) => fs.readFileSync(dir + f, 'utf8')).join('\n');
const cands = [...new Set(src.split(/[\s"'`{}()<>,;=]+/).filter(Boolean))];
fs.mkdirSync(new URL('./dist/', import.meta.url).pathname, { recursive: true });
fs.writeFileSync(new URL('./dist/tw.css', import.meta.url).pathname, c.build(cands) + '\n/* match the original design: 2px default corners */\n.rounded{border-radius:2px}.rounded-md{border-radius:3px}\n');
console.log('tailwind css bytes', fs.statSync(new URL('./dist/tw.css', import.meta.url).pathname).size);
