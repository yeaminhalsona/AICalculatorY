import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Save,
  Shield,
  User,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useAppState } from '../hooks/useAppState';
import { BrandLogo } from '../components/BrandLogo';
import {
  CalcError,
  calcInputClass,
  calcLabelClass,
} from '../components/calculators/CalculatorUI';

type Mode = 'login' | 'register' | 'verify' | 'forgot' | 'reset';

export function AuthPage() {
  const { user, login, register, verifyEmailOtp, resendOtp, forgotPassword, resetPassword, updateName, logout } = useAuth();
  const { navigate, notify } = useAppState();

  const [mode, setMode] = useState<Mode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [editName, setEditName] = useState(user?.name ?? '');
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    setEditName(user?.name ?? '');
  }, [user?.name]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email.trim().toLowerCase(), password);
        notify('Logged in successfully', 'success');
        navigate('home');
      } else if (mode === 'register') {
        const res = await register(name.trim(), email.trim().toLowerCase(), password);
        setInfoMsg(res.message);
        setCooldown(60);
        setOtp('');
        setMode('verify');
      } else if (mode === 'verify') {
        await verifyEmailOtp(email.trim().toLowerCase(), otp.trim());
        notify('Email verified! Welcome to AI Calculator Y.', 'success');
        navigate('home');
      } else if (mode === 'forgot') {
        const res = await forgotPassword(email.trim().toLowerCase());
        setInfoMsg(res.message);
        setCooldown(60);
        setOtp('');
        setPassword('');
        setMode('reset');
      } else {
        const res = await resetPassword(email.trim().toLowerCase(), otp.trim(), password);
        notify(res.message, 'success');
        setInfoMsg(res.message);
        setMode('login');
      }
    } catch (e2) {
      const error = e2 as Error & { code?: string };
      if (error.code === 'EMAIL_NOT_VERIFIED') {
        setMode('verify');
        setCooldown(60);
        setInfoMsg(error.message);
      } else {
        setErr(error.message || 'Authentication failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async (purpose: 'verify' | 'reset') => {
    setErr(null);
    setBusy(true);
    try {
      const res = await resendOtp(email.trim().toLowerCase(), purpose);
      setInfoMsg(res.message);
      setCooldown(60);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not resend OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setSavingName(true);
    try {
      await updateName(editName.trim());
      notify('Profile updated', 'success');
    } catch (e2) {
      notify(e2 instanceof Error ? e2.message : 'Update failed', 'error');
    } finally {
      setSavingName(false);
    }
  };

  if (user) {
    const isAdmin = user.role === 'admin' || user.role === 'MASTER_ADMIN';
    return (
      <div className="max-w-2xl space-y-6 pb-10">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl accent-gradient text-white shadow-lg">
                <User className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-[var(--text-primary)]">{user.name}</h1>
                <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                  <span>{user.email}</span>
                  {user.emailVerified && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                </div>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-500">
              {isAdmin && <Shield className="h-3.5 w-3.5" />}
              {user.role === 'MASTER_ADMIN' ? 'Master Admin' : user.role === 'admin' ? 'Admin' : 'Free Plan'}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3.5">
              <div className="text-[11px] text-[var(--text-muted)]">Current Plan</div>
              <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">{user.planName}</div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3.5">
              <div className="text-[11px] text-[var(--text-muted)]">History Limit</div>
              <div className="mt-1 font-mono-num text-sm font-bold text-[var(--text-primary)]">{user.historyLimit} entries</div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3.5">
              <div className="text-[11px] text-[var(--text-muted)]">Email Status</div>
              <div className="mt-1 text-sm font-bold text-emerald-500">
                {user.emailVerified ? 'Verified' : 'Unverified'}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3.5">
              <div className="text-[11px] text-[var(--text-muted)]">Account Role</div>
              <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">{user.role}</div>
            </div>
            <div className="col-span-2 rounded-2xl border border-[var(--border-subtle)] bg-white/[0.03] p-3.5">
              <div className="text-[11px] text-[var(--text-muted)]">Account Created</div>
              <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                {new Date(user.createdAt).toLocaleString()}
              </div>
            </div>
          </div>

          <form onSubmit={(e) => void handleSaveName(e)} className="mt-6 space-y-2">
            <label className={calcLabelClass}>Display Name</label>
            <div className="flex gap-2">
              <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)} className={calcInputClass} maxLength={80} />
              <button type="submit" disabled={savingName} className="accent-gradient inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white">
                <Save className="h-3.5 w-3.5" />
                Save
              </button>
            </div>
          </form>

          <div className="mt-6 flex flex-wrap gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="accent-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-md"
              >
                <Shield className="h-4 w-4" />
                Open Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={() => void logout().then(() => notify('Logged out', 'info'))}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-500"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-4 pb-12">
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="mb-5 flex flex-col items-center text-center">
          <BrandLogo size="lg" compact />
          <h1 className="mt-3 text-2xl font-extrabold text-[var(--text-primary)]">
            {mode === 'login' ? 'Welcome Back' : mode === 'register' ? 'Create Account' : mode === 'verify' ? 'Verify Email OTP' : mode === 'forgot' ? 'Forgot Password' : 'Reset Password'}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Free Plan access for everyone. Verified users log in directly with email &amp; password.
          </p>
        </div>

        {(mode === 'login' || mode === 'register') && (
          <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-[var(--bg-input)] p-1">
            <button type="button" onClick={() => { setMode('login'); setErr(null); setInfoMsg(null); }} className={`rounded-lg py-2 text-xs font-semibold ${mode === 'login' ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'}`}>
              Login
            </button>
            <button type="button" onClick={() => { setMode('register'); setErr(null); setInfoMsg(null); }} className={`rounded-lg py-2 text-xs font-semibold ${mode === 'register' ? 'accent-gradient text-white' : 'text-[var(--text-secondary)]'}`}>
              Sign Up
            </button>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label className={calcLabelClass}>Full Name</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={calcInputClass} required />
            </div>
          )}

          <div>
            <label className={calcLabelClass}>Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${calcInputClass} pl-10`} required />
            </div>
          </div>

          {(mode === 'verify' || mode === 'reset') && (
            <div>
              <label className={calcLabelClass}>6-Digit Email OTP</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className={`${calcInputClass} text-center font-mono-num text-lg tracking-[0.4em]`}
                required
              />
            </div>
          )}

          {(mode === 'login' || mode === 'register' || mode === 'reset') && (
            <div>
              <label className={calcLabelClass}>{mode === 'reset' ? 'New Password' : 'Password'}</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={calcInputClass} minLength={6} required />
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-500">
              {infoMsg}
            </div>
          )}

          <CalcError message={err} />

          <button type="submit" disabled={busy} className="accent-gradient flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white shadow-lg transition hover:brightness-110 disabled:opacity-50">
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'login' ? 'Login' : mode === 'register' ? 'Create Account & Send OTP' : mode === 'verify' ? 'Verify Email & Activate' : mode === 'forgot' ? 'Send Reset OTP' : 'Reset Password'}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          {mode === 'login' && (
            <button type="button" onClick={() => { setMode('forgot'); setErr(null); setInfoMsg(null); }} className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-emerald-500">
              <KeyRound className="h-3.5 w-3.5" />
              Forgot password?
            </button>
          )}
          {(mode === 'forgot' || mode === 'verify' || mode === 'reset') && (
            <button type="button" onClick={() => { setMode('login'); setErr(null); setInfoMsg(null); }} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
              ← Back to Login
            </button>
          )}
          {(mode === 'verify' || mode === 'reset') && (
            <button type="button" disabled={cooldown > 0 || busy} onClick={() => void handleResend(mode === 'verify' ? 'verify' : 'reset')} className="font-semibold text-orange-500 disabled:text-[var(--text-muted)]">
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
