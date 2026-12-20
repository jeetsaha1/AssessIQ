import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Eye,
  EyeOff,
  ArrowRight,
  Lock,
  Sun,
  Moon,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { useTheme } from '../../context/ThemeContext';
import { ADMIN_SITE_URL, IS_ADMIN_PORTAL } from '../../config/portal';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, authLoading, teacher, loginWithPassword, pushToast, logSecurityEvent } =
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

  // If already signed in (remembered until explicit logout), go straight to intended page or role home
  if (!authLoading && isAuthenticated) {
    const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
    const target = fromPath || (IS_ADMIN_PORTAL && teacher.role === 'Administrator' ? '/admin' : '/dashboard');
    return <Navigate to={target} replace />;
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
      detail: `Persistent password-verified sign-in for ${res.user.email}`,
    });
    pushToast({
      type: 'success',
      title: `Signed in as ${res.user.role}`,
      description: `Welcome back, ${res.user.name}. Your session is remembered until you log out.`,
    });

    const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
    if (fromPath && !(fromPath === '/admin' && res.user.role !== 'Administrator')) {
      navigate(fromPath, { replace: true });
    } else {
      navigate(IS_ADMIN_PORTAL && res.user.role === 'Administrator' ? '/admin' : '/dashboard', { replace: true });
    }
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
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sign In to Your Account</h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Your Admin or Teacher identity is remembered securely until you sign out
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md saas-card p-6 sm:p-7 space-y-5">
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
              autoComplete="email"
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
                autoComplete="current-password"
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
              checked={rememberUntilLogout}
              onChange={(e) => setRememberUntilLogout(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            Keep me signed in until I log out
          </label>

          <button type="submit" disabled={lockoutSeconds > 0 || submitting} className="btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {submitting ? 'Verifying Credentials...' : 'Unlock & Sign In'}
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <a
            href={ADMIN_SITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Admin Website ↗
          </a>
          <Link to="/register" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
            Register as Teacher
          </Link>
        </div>
      </div>
    </div>
  );
};
