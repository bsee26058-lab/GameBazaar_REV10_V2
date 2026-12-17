import { Art, Ic, B1, INP, Logo } from './lib.jsx';
import { api } from './api.js';

const { useState, useEffect } = React;

const EMAIL_RE = /^[^\s@<>()",;:\\]{1,64}@[A-Za-z0-9.-]{1,80}\.[A-Za-z]{2,}$/;

export function AuthScreen({ onDone }) {
  const [mode, setMode] = useState('in'); // in | up | verify | forgot | reset
  const [handle, setHandle] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [mail, setMail] = useState(false);
  const [open, setOpen] = useState(false);
  const [lockUntil, setLockUntil] = useState(0);
  const [, tick] = useState(0);
  useEffect(() => { api('GET', '/api/config').then((c) => { setMail(!!c.mail); setOpen(!!c.open); }).catch(() => {}); }, []);
  useEffect(() => {
    if (!lockUntil) return;
    const t = setInterval(() => { tick((n) => n + 1); if (Date.now() > lockUntil) { setLockUntil(0); setErr(''); } }, 500);
    return () => clearInterval(t);
  }, [lockUntil]);
  const secs = Math.max(0, Math.ceil((lockUntil - Date.now()) / 1000));

  const call = async (url, body, then) => {
    setBusy(true);
    try { const r = await api('POST', url, body); setErr(''); await (then ? then(r) : onDone()); }
    catch (x) {
      setErr(x.message || 'Could not reach the server.');
      if (x.data && x.data.retry) setLockUntil(Date.now() + x.data.retry * 1000);
    } finally { setBusy(false); }
  };
  const to = (m, msg = '') => { setMode(m); setErr(''); setInfo(msg); setCode(''); };
  const signIn = (e) => {
    e.preventDefault();
    if (secs > 0) return;
    const h = handle.trim();
    if (!h || !pw) return setErr('Enter your username or email, and your password.');
    call('/api/login', { handle: h, password: pw });
  };
  const signUp = (e) => {
    e.preventDefault();
    const h = handle.trim();
    if (!/^[A-Za-z0-9_.]{3,20}$/.test(h)) return setErr('Username must be 3 to 20 letters, numbers, dots or underscores.');
    if (!EMAIL_RE.test(email.trim())) return setErr('Enter a real email address, like name@example.com.');
    if (pw.length < 8) return setErr('Use a password with at least 8 characters.');
    if (pw !== pw2) return setErr('The two passwords do not match.');
    call('/api/signup', { handle: h, name: name.trim(), email: email.trim(), password: pw }, (r) => (r.verify ? to('verify', 'We sent a 6-digit code to ' + email.trim() + '. It can take a minute. Check spam too.') : onDone()));
  };
  const verify = (e) => { e.preventDefault(); if (!/^\d{6}$/.test(code.trim())) return setErr('Enter the 6 digit code from the email.'); call('/api/signup/verify', { email: email.trim(), code: code.trim() }); };
  const resend = () => call('/api/signup/resend', { email: email.trim() }, () => setInfo('A new code is on its way.'));
  const forgot = (e) => {
    e.preventDefault();
    if (!EMAIL_RE.test(email.trim())) return setErr('Enter the email address on your account.');
    call('/api/forgot', { email: email.trim() }, () => to('reset', 'If that email has an account, a 6-digit code is on its way.'));
  };
  const reset = (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) return setErr('Enter the 6 digit code from the email.');
    if (pw.length < 8) return setErr('Use a password with at least 8 characters.');
    if (pw !== pw2) return setErr('The two passwords do not match.');
    call('/api/reset', { email: email.trim(), code: code.trim(), password: pw });
  };

  const tab = (k, label) => (
    <button type="button" role="tab" aria-selected={mode === k} onClick={() => to(k)}
      className={'flex-1 py-2.5 text-sm font-semibold border-b-2 ' + (mode === k ? 'border-pink text-txt' : 'border-transparent text-mute hover:text-txt')}>{label}</button>
  );
  const link = (label, m) => <button type="button" className="text-xs text-sun hover:underline" onClick={() => to(m)}>{label}</button>;
  const fld = (id, label, val, set, o = {}) => (
    <div>
      <label htmlFor={id} className="block text-xs text-mute mb-1">{label}</label>
      <input id={id} type={o.type || 'text'} inputMode={o.mode} autoComplete={o.ac} maxLength={o.max} className={INP + (o.mono ? ' font-mono tracking-[0.4em] text-center text-lg' : '')} value={val} onChange={(e) => set(e.target.value)} />
    </div>
  );
  const submit = { in: signIn, up: signUp, verify, forgot, reset }[mode];
  const cta = { in: 'Sign in', up: mail ? 'Send me a code' : 'Create account', verify: 'Verify and continue', forgot: 'Send reset code', reset: 'Set new password' }[mode];

  return (
    <div className="relative min-h-[100vh] flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 opacity-90" aria-hidden="true"><Art art={{ h1: 262, h2: 318, motif: 'sunset' }} seed="login" w={1200} h={800} /></div>
      <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" aria-hidden="true" />
      <div className="wrap relative w-full py-10">
        <div className="mx-auto w-full max-w-[400px]">
          <div className="mb-5 flex justify-center"><span className="inline-flex bg-ink border-2 border-pink px-4 py-2 rounded-md"><Logo big /></span></div>
          <div className="bg-panel border border-line rounded-md glow">
            {(mode === 'in' || mode === 'up') ? <div className="flex border-b border-line" role="tablist">{tab('in', 'Sign in')}{tab('up', 'Create account')}</div>
              : <div className="px-5 pt-4 font-display uppercase tracking-widest text-sm">{mode === 'verify' ? 'Check your email' : mode === 'forgot' ? 'Forgot password' : 'Reset password'}</div>}
            <form onSubmit={submit} className="p-5 space-y-3.5" noValidate>
              {mode === 'in' && <>{fld('au-user', 'Username or email', handle, setHandle, { ac: 'username' })}{fld('au-pass', 'Password', pw, setPw, { type: 'password', ac: 'current-password' })}</>}
              {mode === 'up' && <>
                {fld('au-user', 'Username', handle, setHandle, { ac: 'username' })}
                {fld('au-email', 'Email', email, setEmail, { type: 'email', ac: 'email' })}
                {fld('au-name', 'Display name (optional)', name, setName)}
                {fld('au-pass', 'Password', pw, setPw, { type: 'password', ac: 'new-password' })}
                {fld('au-pass2', 'Repeat password', pw2, setPw2, { type: 'password', ac: 'new-password' })}
                {!mail && !open ? <p role="status" className="text-sm text-sun">Sign-ups are closed for the moment. Please check back soon, or ask the host to open them.</p> : <p className="text-[11px] text-mute">{mail ? 'We will email you a 6-digit code to confirm this address.' : 'Use an email you can open. It is how you can sign in.'}</p>}
              </>}
              {mode === 'verify' && fld('au-code', '6-digit code', code, setCode, { mode: 'numeric', ac: 'one-time-code', max: 6, mono: true })}
              {mode === 'forgot' && <>{fld('au-email', 'Your account email', email, setEmail, { type: 'email', ac: 'email' })}</>}
              {mode === 'reset' && <>
                {fld('au-code', '6-digit code', code, setCode, { mode: 'numeric', ac: 'one-time-code', max: 6, mono: true })}
                {fld('au-pass', 'New password', pw, setPw, { type: 'password', ac: 'new-password' })}
                {fld('au-pass2', 'Repeat new password', pw2, setPw2, { type: 'password', ac: 'new-password' })}
              </>}
              {info && <div role="status" className="text-sm text-aqua">{info}</div>}
              {err && <div role="alert" className="text-sm text-rose">{err}{secs > 0 ? ` (${secs}s)` : ''}</div>}
              <button type="submit" className={B1 + ' w-full'} disabled={busy || secs > 0 || (mode === 'up' && !mail && !open)}>{busy ? 'Please wait...' : cta}</button>
              <div className="flex justify-between gap-3 flex-wrap">
                {mode === 'in' && mail && link('Forgot password?', 'forgot')}
                {mode === 'verify' && <><button type="button" className="text-xs text-sun hover:underline" disabled={busy || secs > 0} onClick={resend}>Send the code again</button>{link('Back', 'up')}</>}
                {(mode === 'forgot' || mode === 'reset') && link('Back to sign in', 'in')}
              </div>
            </form>
          </div>
          <p className="text-xs text-mute mt-4 flex items-start gap-2"><Ic n="lock" s={14} className="mt-0.5" />Everything on GameBazaar needs an account. Your password is stored securely and never in plain text.</p>
        </div>
      </div>
    </div>
  );
}
