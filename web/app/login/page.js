'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, setToken, startDemo } from '@/lib/api';
import Field from '@/components/Field';
import { FormError } from '@/components/feedback';
import InstallButton from '@/components/InstallButton';
import { Logo, MailIcon, LockIcon, UserIcon } from '@/components/Icons';
import { rules } from '@/lib/validate';
import { useFormErrors } from '@/lib/useForm';

// modes: login (password) | otp (passwordless) | register
export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState('login'); const [sent, setSent] = useState(false);
  const [f, setF] = useState({ name: '', email: '', password: '', otp: '' });
  const [err, setErr] = useState(''); const [info, setInfo] = useState(''); const [busy, setBusy] = useState(false); const [showPw, setShowPw] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setErr(''); };

  const needsPw = mode === 'login' || mode === 'register';
  const v = useFormErrors(f, {
    ...(mode === 'register' && { name: rules.name }),
    email: rules.email,
    ...(needsPw && { password: mode === 'login' ? (x) => rules.required(x, 'Password') : rules.password }),
    ...(sent && { otp: rules.otp }),
  });
  const switchMode = (m) => { setMode(m); setSent(false); setErr(''); setInfo(''); v.reset(); setF((x) => ({ ...x, otp: '' })); };

  const run = async (fn) => { setBusy(true); setErr(''); setInfo(''); try { await fn(); } catch (x) { setErr(x.message); } finally { setBusy(false); } };
  const startCooldown = () => { setCooldown(60); const t = setInterval(() => setCooldown((c) => (c <= 1 ? (clearInterval(t), 0) : c - 1)), 1000); };
  const sendCode = () => run(async () => {
    await api('/auth/otp/request', { method: 'POST', body: { email: f.email.trim(), purpose: mode === 'register' ? 'register' : 'login' } });
    setSent(true); setInfo('We sent a 6-digit code to ' + f.email.trim() + '. It expires in 10 minutes.'); startCooldown();
  });
  const finish = (r) => { setToken(r.token); router.replace('/'); };

  function submit(e) {
    e.preventDefault();
    if (!v.check()) return;
    const body = { ...f, email: f.email.trim(), name: f.name.trim() };
    if (mode === 'login') return run(async () => finish(await api('/auth/login', { method: 'POST', body })));
    if (!sent) return sendCode();
    if (mode === 'otp') return run(async () => finish(await api('/auth/login-otp', { method: 'POST', body: { email: body.email, otp: f.otp } })));
    return run(async () => finish(await api('/auth/register', { method: 'POST', body })));
  }

  const title = mode === 'register' ? 'Create account' : mode === 'otp' ? 'Email login' : 'Welcome back';
  const sub = mode === 'register' ? 'Start tracking every rupee in minutes.' : mode === 'otp' ? "We'll email you a one-time code." : 'Log in to see where your money goes.';
  return (
    <div className="pt-10 pb-8">
      <div className="flex flex-col items-center text-center mb-7">
        <Logo size={60} />
        <h1 className="mt-4 text-[1.65rem] font-extrabold tracking-tight">ExpenseHub</h1>
        <p className="text-sm text-[var(--muted)] mt-1">Track. Budget. Save.</p>
      </div>
      <form onSubmit={submit} noValidate className="card !p-6 space-y-3.5">
        <div className="mb-1"><h2 className="text-xl font-bold">{title}</h2><p className="text-sm text-[var(--muted)]">{sub}</p></div>
        {mode === 'register' && <Field icon={UserIcon} placeholder="Full name" autoComplete="name" value={f.name} onChange={set('name')} onBlur={v.blur('name')} error={v.shown('name')} disabled={sent} />}
        <Field icon={MailIcon} type="email" placeholder="Email address" autoComplete="email" value={f.email} onChange={set('email')} onBlur={v.blur('email')} error={v.shown('email')} disabled={sent} />
        {needsPw && (
          <div className="relative">
            <Field icon={LockIcon} type={showPw ? 'text' : 'password'} placeholder={mode === 'register' ? 'Password (min 8 characters)' : 'Password'} autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              value={f.password} onChange={set('password')} onBlur={v.blur('password')} error={v.shown('password')} disabled={sent && mode === 'register'} />
            <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-3 text-xs font-semibold text-[var(--brand)]" aria-label={showPw ? 'Hide password' : 'Show password'}>{showPw ? 'Hide' : 'Show'}</button>
          </div>)}
        {sent && <Field className="text-center !text-2xl !font-semibold tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={f.otp}
          onChange={(e) => { setF({ ...f, otp: e.target.value.replace(/\D/g, '') }); setErr(''); }} onBlur={v.blur('otp')} error={v.shown('otp')} autoFocus />}
        {info && <p className="text-sm text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">{info}</p>}
        <FormError>{err}</FormError>
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : sent ? (mode === 'register' ? 'Verify & create account' : 'Verify & log in') : 'Send code'}</button>
        <div className="flex flex-col items-center gap-2 pt-1">
          {sent && <button type="button" className="link disabled:opacity-50" disabled={cooldown > 0 || busy} onClick={sendCode}>{cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}</button>}
          {sent && <button type="button" className="link" onClick={() => { setSent(false); setInfo(''); setErr(''); setF((x) => ({ ...x, otp: '' })); }}>Change email</button>}
          {mode === 'login' && <button type="button" className="link" onClick={() => switchMode('otp')}>Forgot password? Use email code</button>}
        </div>
      </form>
      <InstallButton variant="login" />
      {process.env.NEXT_PUBLIC_DEMO === 'true' && (
        <button type="button" onClick={() => { startDemo(); router.replace('/'); }}
          className="mt-4 w-full rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50 py-3 text-sm font-semibold text-violet-800">
          Explore demo — no server needed
        </button>)}
      {process.env.NEXT_PUBLIC_DEV_BYPASS === 'true' && (
        <button type="button" disabled={busy} onClick={() => run(async () => finish(await api('/auth/dev-login', { method: 'POST' })))}
          className="mt-4 w-full rounded-2xl border-2 border-dashed border-amber-400 bg-amber-50 py-3 text-sm font-semibold text-amber-800">
          Skip login (local dev only)
        </button>)}
      <p className="text-center text-sm text-[var(--muted)] mt-5">
        {mode === 'login' ? 'New here? ' : 'Already have an account? '}
        <button type="button" className="link" onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Log in'}</button>
      </p>
      <p className="text-center text-xs text-[#a3a8c4] mt-8">© {new Date().getFullYear()} ExpenseHub. All rights reserved.</p>
    </div>
  );
}
