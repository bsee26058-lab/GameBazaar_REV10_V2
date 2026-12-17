import { useApp, money, sale, split, suggest, maxResale, monthsBetween, Cover, Ic, B1, B2, B3, INP, Chip } from './lib.jsx';
import { PcCheck } from './pc.jsx';
import { api } from './api.js';

const { useState, useEffect, useRef } = React;

function Modal({ onClose, locked = false, title, children }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape' && !locked) onClose(); };
    document.addEventListener('keydown', k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [locked]);
  return (
    <div className="fixed inset-0 z-[70] bg-black/75 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !locked) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={title} className="bg-panel border-2 border-line glow w-full sm:max-w-[560px] max-h-[94vh] overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

const Row = ({ k, v, strong = false, tone = '' }) => (
  <div className={'flex justify-between gap-4 py-1 text-sm tabular-nums ' + (strong ? 'font-semibold text-base' : '')}><span className="text-mute">{k}</span><span className={tone}>{v}</span></div>
);

const METHODS = {
  jazzcash: { name: 'JazzCash', pre: 'JC', hook: '/api/webhooks/jazzcash', field: 'JazzCash mobile account', cash: '5% launch cashback to your wallet' },
  nayapay: { name: 'NayaPay', pre: 'NP', hook: '/api/webhooks/nayapay', field: 'NayaPay mobile number', cash: '3% cashback to your NayaPay balance' },
  bank: { name: 'Bank transfer', pre: 'BK', field: '', cash: 'Any Pakistani bank app, confirmed by us' },
};

/* ---------- Checkout & local payment simulator ---------- */
export function Checkout({ co, onClose }) {
  const A = useApp();
  const g = A.gameMap[co.gameId];
  const pre = co.kind === 'preloved';
  const [method, setMethod] = useState(A.pay.demo ? 'jazzcash' : 'bank');
  const [phone, setPhone] = useState('0300-1234567');
  const [err, setErr] = useState('');
  const [phase, setPhase] = useState('method'); // method | pending | pinging | done | failed | bank | review
  const [txn, setTxn] = useState('');
  const [bank, setBank] = useState(null);
  const [copied, setCopied] = useState(false);
  const opts = Object.entries(METHODS).filter(([k]) => (k === 'bank' ? !!A.pay.bank : A.pay.demo));
  const [log, setLog] = useState([]);
  const [ids, setIds] = useState(null);
  const amount = (ids && ids.amount) || co.amount;
  const sp = split(amount);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const M = METHODS[method];

  const payBank = async () => {
    setErr('');
    try {
      const r = await api('POST', '/api/orders', { method: 'bank', gameId: co.gameId, kind: co.kind, listingId: co.listingId });
      setIds({ order: r.order.id, ref: r.order.ref, amount: r.order.amount });
      setBank(r.bank); setTxn(r.order.txn || '');
      setPhase(r.order.status === 'REVIEW' ? 'review' : 'bank');
    } catch (x) { setErr(x.message); }
  };
  const sendProof = async () => {
    setErr('');
    try { await api('POST', `/api/orders/${ids.order}/bank-proof`, { txn }); await A.refresh().catch(() => {}); setPhase('review'); }
    catch (x) { setErr(x.message); }
  };
  const copy = async (text) => { try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch (e) {} };

  const pay = async () => {
    if (method === 'bank') return payBank();
    if (!/^03\d{2}-?\d{7}$/.test(phone.replace(/\s/g, ''))) return setErr('Enter a valid mobile number like 0300-1234567.');
    setErr('');
    try {
      const { order } = await api('POST', '/api/orders', { method, phone, gameId: co.gameId, kind: co.kind, listingId: co.listingId });
      setIds({ order: order.id, ref: order.ref, amount: order.amount });
      setPhase('pending');
    } catch (x) { setErr(x.message); }
  };

  const ping = async (ok) => {
    setPhase('pinging');
    setLog([]);
    let r;
    try { r = await api('POST', '/api/dev/simulate-webhook', { orderId: ids.order, outcome: ok ? 'paid' : 'declined' }); }
    catch (x) { setLog([ '✗ ' + x.message ]); setPhase('failed'); return; }
    r.lines.forEach((ln, i) => {
      timers.current.push(setTimeout(() => {
        setLog((l) => [...l, ln]);
        if (i === r.lines.length - 1) {
          if (r.status === 'PAID') { A.afterOrder(co); setPhase('done'); } else setPhase('failed');
        }
      }, 380 * (i + 1)));
    });
  };

  const status = phase === 'done' ? 'PAID' : phase === 'failed' ? 'FAILED' : 'PENDING';
  const sTone = { PAID: 'aqua', FAILED: 'rose', PENDING: 'pink' }[status];

  return (
    <Modal onClose={onClose} locked={phase === 'pinging'} title="Checkout">
      <div className="flex items-center justify-between p-4 border-b border-line">
        <h2 className="font-tech font-bold uppercase tracking-wider text-xl">{phase === 'done' ? 'Payment verified' : 'Checkout'}</h2>
        <button onClick={onClose} aria-label="Close" className="text-mute hover:text-txt p-1" disabled={phase === 'pinging'}><Ic n="x" s={18} /></button>
      </div>
      <div className="p-4 space-y-4">
        <div className="flex gap-3 items-center">
          <div className="w-14 shrink-0 rounded overflow-hidden"><Cover g={g} label="none" /></div>
          <div className="min-w-0">
            <div className="font-semibold">{g.title}</div>
            <div className="text-xs text-mute">{pre ? 'Preloved license' : 'New license'} · {g.publisher}</div>
            {pre && <Chip tone="sun" className="mt-1">Seller @{co.seller}</Chip>}
          </div>
        </div>

        {phase === 'method' && (
          <>
            {g && !pre && <PcCheck g={g} compact />}
            <fieldset>
              <legend className="text-xs text-mute mb-2">Pay with</legend>
              <div className="grid grid-cols-2 gap-2">
                {opts.map(([k, v]) => (
                  <label key={k} htmlFor={'pm-' + k} className={'cursor-pointer rounded border p-3 ' + (method === k ? 'border-pink bg-pink/5' : 'border-line hover:border-mute')}>
                    <input id={'pm-' + k} type="radio" name="pm" className="sr-only" checked={method === k} onChange={() => setMethod(k)} />
                    <div className="font-semibold">{v.name}</div>
                    <div className="text-[11px] text-aqua mt-0.5">{v.cash}</div>
                  </label>
                ))}
              </div>
              {A.isAdmin && <p className="text-[11px] text-mute mt-2">Admin note: cards are for regions where wallets are not available. Not part of this build.</p>}
            </fieldset>
            {opts.length === 0 && <div className="rounded border border-rose/40 bg-rose/5 p-3 text-sm text-rose">Payments are not set up yet. Please check back soon.</div>}
            <div>
              {method !== 'bank' && <>
                <label htmlFor="pay-phone" className="block text-xs text-mute mb-1">{M.field}</label>
                <input id="pay-phone" inputMode="tel" className={INP} value={phone} onChange={(e) => setPhone(e.target.value)} />
                <p className="text-[11px] text-mute mt-1">You approve the payment inside your wallet app. We never ask for your MPIN.</p>
              </>}
              {method === 'bank' && <p className="text-[11px] text-mute">You will see our bank details on the next step. Pay from any bank app, then enter the transaction ID. We confirm it by hand, usually within a few hours.</p>}
              {err && <div role="alert" className="text-sm text-rose mt-1">{err}</div>}
            </div>
            <div className="border border-line rounded p-3 bg-ink/40">
              {pre ? (
                <>
                  <Row k="Preloved license" v={money(amount, 'PKR')} />
                  <Row k={`Seller @${co.seller} (65%)`} v={money(sp.seller, 'PKR')} />
                  <Row k="Publisher royalty (25%)" v={money(sp.pub, 'PKR')} />
                  <Row k="Platform (10%)" v={money(sp.plat, 'PKR')} />
                </>
              ) : (
                <>
                  <Row k="Retail price" v={money(g.price, 'PKR')} />
                  {g.disc > 0 && <Row k={`Discount (${g.disc}%)`} v={'-' + money(g.price - amount, 'PKR')} tone="text-aqua" />}
                  <Row k="Platform markup" v={money(0, 'PKR')} />
                </>
              )}
              <div className="border-t border-line mt-1 pt-1"><Row k="Total" v={money(amount, 'PKR')} strong /></div>
              {A.cur !== 'PKR' && <p className="text-[11px] text-mute mt-1">Wallets settle in PKR. That is about {money(amount, A.cur)}.</p>}
            </div>
            <button className={B1 + ' w-full'} disabled={opts.length === 0} onClick={pay}>{method === 'bank' ? 'Continue with bank transfer' : <>Pay {money(amount, 'PKR')} with {M.name}</>}</button>
          </>
        )}

        {(phase === 'bank' || phase === 'review') && ids && bank && (
          <>
            <div className="rounded border border-line bg-ink/40 p-3 text-sm space-y-2">
              <div className="text-xs text-mute uppercase tracking-wider">Send exactly this</div>
              <Row k="Amount" v={money(amount, 'PKR')} strong tone="text-aqua" />
              {bank.title && <Row k="Account title" v={bank.title} />}
              {bank.bank && <Row k="Bank" v={bank.bank} />}
              <div className="flex justify-between gap-3 items-center py-1">
                <span className="text-mute">IBAN</span>
                <span className="flex items-center gap-2 min-w-0"><span id="bank-iban" className="font-mono text-txt break-all text-right">{bank.iban}</span><button type="button" className={B2 + ' !px-2 !py-0.5 text-[12px] shrink-0'} onClick={() => copy(bank.iban)}>{copied ? 'Copied' : 'Copy'}</button></span>
              </div>
              <div className="flex justify-between gap-3 items-center py-1">
                <span className="text-mute">Reference</span>
                <span className="font-mono font-semibold text-sun" id="bank-ref">{ids.ref}</span>
              </div>
              {bank.note && <p className="text-[12px] text-mute">{bank.note}</p>}
            </div>
            <p className="text-[12px] text-mute">Put the reference in the transfer note or comment if your bank app has one. It helps us match your payment fast. Transfers are sent in PKR.</p>
            {phase === 'bank' && (
              <div>
                <label htmlFor="bank-txn" className="block text-xs text-mute mb-1">Transaction ID from your bank app</label>
                <input id="bank-txn" className={INP} value={txn} onChange={(e) => setTxn(e.target.value)} placeholder="e.g. the reference number on the receipt" />
                {err && <div role="alert" className="text-sm text-rose mt-1">{err}</div>}
                <div className="flex gap-2 mt-3">
                  <button className={B1 + ' flex-1'} onClick={sendProof}>I have paid</button>
                  <button className={B2} onClick={onClose}>Pay later</button>
                </div>
                <p className="text-[11px] text-mute mt-2">Paying later is fine. Your order stays in Library, Orders until you send the transaction ID.</p>
              </div>
            )}
            {phase === 'review' && (
              <div className="rounded border border-pink/30 bg-pink/5 p-3">
                <div className="font-semibold text-pink">Waiting for confirmation</div>
                <p className="text-sm text-txt/80 mt-1">We have your transaction ID ({txn}). As soon as an admin sees the money in the account, <span className="text-txt">{g.title}</span> unlocks in your Library. You can close this window.</p>
                <div className="flex gap-2 mt-3">
                  <button className={B1 + ' flex-1'} onClick={() => { onClose(); A.go('library'); }}>See my orders</button>
                  <button className={B2} onClick={onClose}>Close</button>
                </div>
              </div>
            )}
          </>
        )}

        {phase !== 'method' && phase !== 'bank' && phase !== 'review' && ids && (
          <>
            {phase === 'pending' && (
              <div className="rounded border border-pink/30 bg-pink/5 p-3 text-sm">
                <div className="font-semibold text-pink">Waiting for {M.name}</div>
                <p className="text-txt/80 mt-0.5">A payment request for {money(amount, 'PKR')} was sent to {phone}. Our server unlocks the game only when {M.name} confirms it.{A.isAdmin ? ' Admin note: on this test server you send that confirmation yourself below. A real gateway would call the webhook for you.' : ' Approve it below once you have confirmed it in the app.'}</p>
              </div>
            )}

            {A.isAdmin && (<>
            <div className="rounded border border-line bg-ink overflow-hidden">
              <div className="px-3 py-2 border-b border-line flex items-center justify-between text-xs">
                <span className="text-mute uppercase tracking-wider">Our database</span><Chip tone={sTone}>{status}</Chip>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono tabular-nums min-w-[420px]">
                  <thead className="text-mute"><tr className="text-left"><th className="px-3 py-1.5 font-normal">orders.id</th><th className="px-3 py-1.5 font-normal">txn_ref</th><th className="px-3 py-1.5 font-normal">amount</th><th className="px-3 py-1.5 font-normal">status</th></tr></thead>
                  <tbody><tr className="border-t border-line"><td className="px-3 py-1.5">{ids.order}</td><td className="px-3 py-1.5">{ids.ref}</td><td className="px-3 py-1.5">{amount}</td><td className={'px-3 py-1.5 ' + { PAID: 'text-aqua', FAILED: 'text-rose', PENDING: 'text-pink' }[status]}>{status}</td></tr></tbody>
                </table>
                <table className="w-full text-xs font-mono min-w-[420px]">
                  <thead className="text-mute"><tr className="text-left"><th className="px-3 py-1.5 font-normal">licenses.user</th><th className="px-3 py-1.5 font-normal">game</th><th className="px-3 py-1.5 font-normal">state</th></tr></thead>
                  <tbody><tr className="border-t border-line"><td className="px-3 py-1.5">{A.profile.handle}</td><td className="px-3 py-1.5">{g.id}</td><td className={'px-3 py-1.5 ' + (phase === 'done' ? 'text-aqua' : 'text-mute')}>{phase === 'done' ? 'ACTIVE' : '—'}</td></tr></tbody>
                </table>
              </div>
            </div>

            {(log.length > 0) && (
              <pre className="rounded border border-line bg-ink p-3 text-[11.5px] leading-relaxed font-mono overflow-x-auto whitespace-pre-wrap break-words" aria-live="polite">
                {log.map((l, i) => <div key={i} className={l.startsWith('✓') || l.startsWith('←') ? 'text-aqua' : l.startsWith('✗') ? 'text-rose' : l.startsWith('→') ? 'text-sun' : 'text-mute'}>{l}</div>)}
              </pre>
            )}
            </>)}

            {phase === 'pending' && (
              <div className="space-y-2">
                <button className={B1 + ' w-full'} onClick={() => ping(true)}><Ic n="bolt" s={16} />{A.isAdmin ? 'Backend Webhook Ping: ' + M.name + ' confirms payment' : 'Confirm payment'}</button>
                <div className="flex gap-2">
                  {A.isAdmin && <button className={B2 + ' flex-1 text-[13px]'} onClick={() => ping(false)}>Simulate declined payment</button>}
                  <button className={B2 + ' flex-1 text-[13px]'} onClick={onClose}>Cancel order</button>
                </div>
              </div>
            )}
            {phase === 'pinging' && <div className="text-sm text-mute text-center">{A.isAdmin ? 'Verifying with the database…' : 'Confirming your payment…'}</div>}
            {phase === 'done' && (
              <div className="rounded border border-aqua/40 bg-aqua/5 p-3">
                <div className="flex items-center gap-2 text-aqua font-semibold"><Ic n="check" s={18} />{g.title} is unlocked</div>
                <p className="text-sm text-txt/80 mt-1">{pre ? `The license moved from @${co.seller} to you. Seller payout ${money(sp.seller, 'PKR')}, publisher royalty ${money(sp.pub, 'PKR')}.` : 'It is in your Library now. No restart needed.'}</p>
                <div className="flex gap-2 mt-3">
                  <button className={B1 + ' flex-1'} onClick={() => { onClose(); A.go('library'); }}>Go to Library</button>
                  <button className={B2} onClick={onClose}>Close</button>
                </div>
              </div>
            )}
            {phase === 'failed' && (
              <div className="rounded border border-rose/40 bg-rose/5 p-3">
                <div className="text-rose font-semibold">Payment declined</div>
                <p className="text-sm text-txt/80 mt-1">You were not charged and nothing was unlocked.</p>
                <div className="flex gap-2 mt-3">
                  <button className={B1 + ' flex-1'} onClick={() => { setPhase('method'); setLog([]); }}>Try again</button>
                  <button className={B2} onClick={onClose}>Close</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}

/* ---------- Sell on Preloved ---------- */
export function SellModal({ entry, onClose }) {
  const A = useApp();
  const g = A.gameMap[entry.gameId];
  const sug = suggest(g, entry.completion);
  const top = maxResale(g);
  const [price, setPrice] = useState(String(sug));
  const p = Math.round(+price) || 0;
  const bad = p < Math.min(100, top) || p > top;
  const sp = split(p);
  const age = monthsBetween(g.release);
  return (
    <Modal onClose={onClose} title="Sell on Preloved">
      <div className="flex items-center justify-between p-4 border-b border-line">
        <h2 className="font-tech font-bold uppercase tracking-wider text-xl">Sell on Preloved</h2>
        <button onClick={onClose} aria-label="Close" className="text-mute hover:text-txt p-1"><Ic n="x" s={18} /></button>
      </div>
      <div className="p-4 space-y-4">
        <div className="flex gap-3 items-center">
          <div className="w-14 shrink-0 rounded overflow-hidden"><Cover g={g} label="none" /></div>
          <div className="min-w-0"><div className="font-semibold">{g.title}</div><div className="text-xs text-mute tabular-nums">{entry.hours} h played · {entry.completion}% completed · {age} months since release</div></div>
        </div>
        <div className="text-[13px] text-mute border border-line rounded p-3 bg-ink/40">
          Suggested price is <span className="text-txt font-semibold tabular-nums">{money(sug, 'PKR')}</span>. It comes from the game's age ({age} months) and how much you finished ({entry.completion}%). Store price today is {money(sale(g), 'PKR')}.
        </div>
        <div>
          <label htmlFor="sell-price" className="block text-xs text-mute mb-1">Your asking price (PKR)</label>
          <input id="sell-price" type="number" className={INP} value={price} onChange={(e) => setPrice(e.target.value)} />
          <div className="flex gap-2 mt-2">
            <button className={B2 + ' !py-1 !px-2.5 text-xs'} onClick={() => setPrice(String(sug))}>Suggested</button>
            <button className={B2 + ' !py-1 !px-2.5 text-xs'} onClick={() => setPrice(String(Math.max(Math.min(100, top), Math.round((sug * 0.85) / 50) * 50)))}>Quick sale (-15%)</button>
          </div>
          {bad && <div role="alert" className="text-sm text-rose mt-1.5">Price must be between {money(Math.min(100, top), 'PKR')} and {money(top, 'PKR')}, so buyers always see it below the store price.</div>}
        </div>
        <div className="border border-line rounded p-3 bg-ink/40">
          <Row k="You receive (65%)" v={money(sp.seller, 'PKR')} strong tone="text-aqua" />
          <Row k="Publisher royalty (25%)" v={money(sp.pub, 'PKR')} />
          <Row k="Platform (10%)" v={money(sp.plat, 'PKR')} />
        </div>
        <p className="text-[11px] text-mute">Listing moves the license out of your Library. You can withdraw it until it sells.</p>
        <div className="flex gap-2">
          <button className={B1 + ' flex-1'} disabled={bad} onClick={() => { A.listGame(entry, p); onClose(); }}>List on Preloved</button>
          <button className={B2} onClick={onClose}>Cancel</button>
        </div>
      </div>
    </Modal>
  );
}
