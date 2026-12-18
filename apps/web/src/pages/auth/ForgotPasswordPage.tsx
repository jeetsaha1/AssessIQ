import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, ArrowLeft, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const ForgotPasswordPage: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/60 dark:from-[#060B19] dark:via-[#0B132B] dark:to-[#111936] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4 sm:top-6 sm:right-8">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="p-2.5 rounded-lg bg-white dark:bg-[#111933] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-amber-300 shadow-sm"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2 mb-6">
        <Link to="/" className="inline-flex items-center gap-2 text-slate-900 dark:text-white font-bold text-lg">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
          AssessIQ
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Forgot your password?</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">Enter your institutional email and we’ll send a reset link.</p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md saas-card p-7">
        {sent ? (
          <div className="text-center space-y-4 py-3">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Reset instructions sent</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              If an account exists for <strong>{email}</strong>, a password reset link has been sent.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Link to="/reset-password" className="btn-primary text-xs">
                Preview Reset Password Screen
              </Link>
              <Link to="/login" className="btn-secondary text-xs">
                Back to Login
              </Link>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@institution.edu"
                className="input-field"
              />
            </div>
            <button type="submit" className="btn-primary w-full py-2.5">
              Send Reset Link
            </button>
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Sign In
            </Link>
          </form>
        )}
      </div>
    </div>
  );
};
