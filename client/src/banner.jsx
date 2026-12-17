import { Y2ART, Y2NEON, Y2NSVG } from './y2kart.js';

/* The welcome banner and ticker from the store design: lavender gradient, floating Y2K stickers. */
const TAGS = ['ZERO MARKUP', 'JAZZCASH', 'NAYAPAY', 'PRELOVED', 'NO REGION LOCKS', 'VERIFIED MODS', 'MODS HUB'];
const ART = (k, st, cl = '') => <span key={k + JSON.stringify(st)} aria-hidden="true" className={'y2k-art fl ' + cl} style={st} dangerouslySetInnerHTML={{ __html: Y2ART[k] }} />;

export function Y2KBanner({ go }) {
  const toBrowse = () => { const el = document.getElementById('browse'); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-2xl border-2 border-[#1a0b2e]" style={{ background: 'linear-gradient(135deg,#2b17a8,#5b2de0 52%,#a23ee0)', boxShadow: '6px 6px 0 #1a0b2e' }}>
        {Y2NEON.map((n, i) => (
          <span key={i} aria-hidden="true" className="y2k-art neon" style={{ left: n[1] + '%', top: n[2] + '%', width: n[3], animationDelay: n[4] + 's', filter: 'drop-shadow(0 0 6px ' + n[0] + ')' }} dangerouslySetInnerHTML={{ __html: Y2NSVG[n[0]] }} />
        ))}
        <div className="relative z-10 grid lg:grid-cols-2 gap-4 p-6 sm:p-10">
          <div className="flex flex-col justify-center">
            <span className="pix text-[10px] text-white">✦ WELCOME TO GAMEBAZAAR ✦</span>
            <h1 className="mt-4">Play more. Pay less.</h1>
            <p className="text-white/85 mt-4 max-w-[460px]">The friendly PC game store with local wallets, fair prices, safe mods and a real second-hand market.</p>
            <div className="flex flex-wrap gap-2 mt-6">
              <button onClick={toBrowse} className="glow-cta font-semibold px-5 py-2.5 text-sm">Browse all games</button>
              <button onClick={() => go('library')} className="rounded-full px-5 py-2.5 text-sm border-2 border-white/70 text-white hover:bg-white/10">My library</button>
            </div>
            <div className="flex flex-wrap gap-2 mt-5">
              {['0% markup', 'JazzCash + NayaPay', 'No region locks'].map((t) => <span key={t} className="text-xs font-semibold rounded-full bg-[#1a0b2e] text-white px-3 py-1.5">✦ {t}</span>)}
            </div>
          </div>
          <div className="relative min-h-[380px] hidden sm:block" aria-hidden="true">
            {ART('chromeX', { left: '-4%', top: '14%', width: 210, '--r': '0deg' }, 'spin')}
            {ART('disc', { left: '20%', top: '-2%', width: 58, '--r': '-10deg', animationDelay: '.5s' })}
            {ART('tv', { right: '36%', top: '-3%', width: 62, '--r': '8deg', animationDelay: '1s' })}
            {ART('planet', { right: '-1%', top: '2%', width: 108, '--r': '10deg', animationDelay: '.3s' })}
            {ART('star4', { left: '3%', top: '0%', width: 58, '--r': '0deg', animationDelay: '.8s' })}
            {ART('phone', { left: '32%', top: '4%', width: 182, '--r': '-8deg' })}
            {ART('burst', { right: '6%', top: '34%', width: 86, '--r': '12deg', animationDelay: '.6s' })}
            {ART('thumb', { left: '16%', top: '38%', width: 56, '--r': '-12deg', animationDelay: '1.2s' })}
            {ART('smiley', { left: '4%', top: '58%', width: 58, '--r': '-6deg', animationDelay: '.2s' })}
            {ART('cursor', { left: '54%', top: '60%', width: 40, '--r': '0deg', animationDelay: '.9s' })}
            {ART('star4', { right: '28%', top: '48%', width: 40, '--r': '0deg', animationDelay: '1.4s' })}
            {ART('bell', { right: '1%', top: '58%', width: 46, '--r': '14deg', animationDelay: '.4s' })}
            {ART('pencil', { right: '15%', top: '70%', width: 48, '--r': '0deg', animationDelay: '1.1s' })}
            {ART('dollar', { right: '24%', bottom: '-2%', width: 56, '--r': '-8deg', animationDelay: '.7s' })}
            {ART('heart', { left: '58%', bottom: '-3%', width: 46, '--r': '10deg', animationDelay: '1.6s' })}
            {ART('pad', { left: '34%', bottom: '2%', width: 82, '--r': '-6deg', animationDelay: '.1s' })}
            <div className="absolute left-0 bottom-0 z-20 w-[180px] bg-[#e9e4ff] text-[#1a0b2e] border-2 border-[#1a0b2e] rounded-md overflow-hidden" style={{ fontFamily: "'Press Start 2P',monospace", boxShadow: '4px 4px 0 #1a0b2e' }}>
              <div className="flex justify-between px-2 py-1 text-[8px] text-white" style={{ background: 'linear-gradient(90deg,#7c3aed,#ff5fd2)' }}><span>deals.exe</span><span>▢ ✕</span></div>
              <div className="p-2 text-[8px] leading-4">Loading fresh deals...
                <div className="h-3 mt-1.5 border-2 border-[#1a0b2e] bg-white"><div className="h-full" style={{ width: '87%', background: 'repeating-linear-gradient(90deg,#ff5fd2 0 6px,#c9a8ff 6px 9px)' }} /></div>
                <div className="mt-1">87%</div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="overflow-hidden rounded-full border-2 border-[#1a0b2e] bg-raise" aria-hidden="true">
        <div className="y2k-marq-in pix text-[10px] py-3 text-white">
          {[0, 1].map((i) => <div key={i} className="flex gap-8 shrink-0">{TAGS.map((t) => <span key={t} className="flex gap-8">{t}<span className="text-pink">✦</span></span>)}</div>)}
        </div>
      </div>
    </div>
  );
}
