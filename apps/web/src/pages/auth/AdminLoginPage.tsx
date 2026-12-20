import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Crown,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Lock,
  Sun,
  Moon,
  AlertTriangle,
  Loader2,
  ArrowLeft,
} from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { useTheme } from '../../context/ThemeContext';
import { IS_ADMIN_PORTAL, TEACHER_SITE_URL } from '../../config/portal';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, authLoading, teacher, loginWithPassword, logoutSession, pushToast, logSecurityEvent } =
    useAppState();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberUntilLogout, setRememberUntilLogout] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const t = setTimeout(() => setLockoutSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [lockoutSeconds]);

  // If already signed in as Administrator, go straight into /admin
  if (!authLoading && isAuthenticated && teacher.role === 'Administrator') {
    return <Navigate to="/admin" replace />;
  }

  // If signed in as Teacher, redirect to Teacher Dashboard
  if (!authLoading && isAuthenticated && teacher.role !== 'Administrator') {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0 || submitting) return;

    setSubmitting(true);
    setErrorMsg('');

    const res = await loginWithPassword(email, password, rememberUntilLogout);
    setSubmitting(false);

    if (!res.ok || !res.user) {
      const next = failedAttempts + 1;
      setFailedAttempts(next);
      if (next >= 5) {
        setLockoutSeconds(30);
        setErrorMsg('Too many failed attempts. Admin Portal locked for 30 seconds.');
        logSecurityEvent({
          event: 'Admin Portal brute-force attempts blocked',
          channel: 'Web Firewall',
          status: 'Blocked',
          detail: `Locked Admin Portal after 5 failed attempts (${email})`,
        });
      } else {
        setErrorMsg(`${res.error || 'Invalid email or password.'} (${5 - next} attempt(s) remaining)`);
      }
      return;
    }

    // Strict Admin-only verification: Teachers cannot enter via Admin Portal
    if (res.user.role !== 'Administrator') {
      await logoutSession();
      setErrorMsg('Access Denied: This portal is restricted to Administrators only. Please use Teacher Sign In.');
      logSecurityEvent({
        event: 'Blocked Teacher sign-in on Admin Portal',
        channel: 'Web Firewall',
        status: 'Blocked',
        detail: `${res.user.email} (Teacher) attempted to enter via /admin/login`,
      });
      return;
    }

    setFailedAttempts(0);
    logSecurityEvent({
      event: 'Administrator signed in via Admin Portal',
      channel: 'Workspace',
      status: 'Verified',
      detail: `Persistent Admin session started for ${res.user.email}`,
    });
    pushToast({
      type: 'success',
      title: 'Administrator Signed In',
      description: `Welcome, ${res.user.name}. Your session is remembered until you log out.`,
    });
    navigate('/admin', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#070D1F] text-slate-100 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 left-4 sm:top-6 sm:left-8">
        {IS_ADMIN_PORTAL ? (
          <a
            href={TEACHER_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Open Teacher Website ↗
          </a>
        ) : (
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to AssessIQ Home
          </Link>
        )}
      </div>

      <div className="absolute top-4 right-4 sm:top-6 sm:right-8">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Light/Dark Mode"
          className="p-2.5 rounded-lg bg-[#111933] border border-slate-700 text-amber-300 shadow-sm"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2 mb-6">
        <div className="mx-auto h-12 w-12 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/25">
          <Crown className="h-6 w-6" />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-700/60 text-[11px] font-semibold text-indigo-300">
          AssessIQ • Restricted Administration
        </div>
        <h1 className="text-2xl font-bold text-white">Administrator Portal</h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Sign in with your authorized Administrator credentials to manage faculty, admins, and login activity
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md rounded-xl bg-[#111933] border border-slate-800 shadow-elevated p-6 sm:p-7 space-y-5">
        {(errorMsg || lockoutSeconds > 0) && (
          <div className="rounded-lg bg-red-950/60 border border-red-800 px-3 py-2.5 flex items-start gap-2 text-xs text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              {lockoutSeconds > 0
                ? `Security Lockout active: wait ${lockoutSeconds}s before retrying.`
                : errorMsg}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Administrator Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@institution.edu"
              className="w-full rounded-lg border border-slate-700 bg-[#0B132B] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-indigo-400 hover:underline">
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter Administrator password"
                className="w-full rounded-lg border border-slate-700 bg-[#0B132B] pl-10 pr-10 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-200"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={rememberUntilLogout}
              onChange={(e) => setRememberUntilLogout(e.target.checked)}
              className="rounded border-slate-600 bg-[#0B132B] text-indigo-500"
            />
            Keep Administrator signed in until explicit logout
          </label>

          <button
            type="submit"
            disabled={lockoutSeconds > 0 || submitting}
            className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 inline-flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
            {submitting ? 'Verifying Administrator...' : 'Enter Admin Console'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" /> Admins Only
          </span>
          <a
            href={TEACHER_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-400 hover:underline"
          >
            Open Teacher Website ↗
          </a>
        </div>
      </div>
    </div>
  );
};
