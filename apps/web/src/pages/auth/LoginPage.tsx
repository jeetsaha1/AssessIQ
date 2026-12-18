import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Lock,
  Sun,
  Moon,
  AlertTriangle,
  Crown,
  UserCheck,
  Loader2,
} from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { useTheme } from '../../context/ThemeContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginWithPassword, pushToast, logSecurityEvent } = useAppState();
  const { theme, toggleTheme } = useTheme();

  const [email, setEmail] = useState('admin@stxavier.edu');
  const [password, setPassword] = useState('AdminSecure@2026');
  const [remember, setRemember] = useState(true);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0 || submitting) return;

    setSubmitting(true);
    setErrorMsg('');

    const res = await loginWithPassword(email, password);
    setSubmitting(false);

    if (!res.ok || !res.user) {
      const next = failedAttempts + 1;
      setFailedAttempts(next);
      if (next >= 5) {
        setLockoutSeconds(30);
        setErrorMsg('Too many failed password attempts. Login locked for 30 seconds.');
        logSecurityEvent({
          event: 'Brute-force password attempts blocked',
          channel: 'Web Firewall',
          status: 'Blocked',
          detail: `Temporarily locked sign-in for ${email} after 5 failed attempts`,
        });
      } else {
        setErrorMsg(`${res.error || 'Invalid email or password.'} (${5 - next} attempt(s) remaining)`);
      }
      return;
    }

    setFailedAttempts(0);
    logSecurityEvent({
      event: `${res.user.role} signed in`,
      channel: 'Workspace',
      status: 'Verified',
      detail: `Password-verified sign-in for ${res.user.email}`,
    });
    pushToast({
      type: 'success',
      title: `Signed in as ${res.user.role}`,
      description: `Welcome, ${res.user.name}.`,
    });
    navigate(res.user.role === 'Administrator' ? '/admin' : '/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/60 dark:from-[#060B19] dark:via-[#0B132B] dark:to-[#111936] flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-8">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle Light/Dark Mode"
          className="p-2.5 rounded-lg bg-white dark:bg-[#111933] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-amber-300 shadow-sm"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2 mb-6">
        <Link to="/" className="inline-flex items-center gap-2.5 text-slate-900 dark:text-white font-bold text-lg">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <BookOpen className="h-5 w-5" />
          </div>
          <span>AssessIQ</span>
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign In</h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Password-locked profile access with strict Administrator &amp; Teacher separation
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md saas-card p-6 sm:p-7 space-y-5">
        {/* Quick Demo Profile Selector */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Quick Fill Profile
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('admin@stxavier.edu');
                setPassword('AdminSecure@2026');
                setErrorMsg('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                email === 'admin@stxavier.edu'
                  ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Crown className="h-3.5 w-3.5" /> Admin (You)
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('ananya.kulkarni@stxavier.edu');
                setPassword('Teacher@2026');
                setErrorMsg('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                email === 'ananya.kulkarni@stxavier.edu'
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" /> Sample Teacher
            </button>
          </div>
        </div>

        {(errorMsg || lockoutSeconds > 0) && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3 py-2.5 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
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
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@institution.edu"
              className="input-field"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
              <Link to="/forgot-password" className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline">
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pl-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            Remember me on this trusted browser
          </label>

          <button type="submit" disabled={lockoutSeconds > 0 || submitting} className="btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting ? 'Verifying Password...' : 'Unlock & Sign In'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
            <ShieldCheck className="h-3.5 w-3.5" /> Password Locked • Strict RBAC
          </span>
          <Link to="/register" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            Register as Teacher
          </Link>
        </div>
      </div>
    </div>
  );
};
