import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Sun, Moon } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { useTheme } from '../../context/ThemeContext';
import { evaluatePasswordStrength } from '../../utils/security';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const { pushToast, logSecurityEvent } = useAppState();
  const { theme, toggleTheme } = useTheme();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  const strength = evaluatePasswordStrength(password);

  const handleReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (strength.score < 2) {
      setError('Password must be strong (8+ characters with mixed case, number, or symbol).');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    logSecurityEvent({
      event: 'Password updated',
      channel: 'Email',
      status: 'Verified',
      detail: 'Password reset completed & confirmation email queued',
    });
    pushToast({ type: 'success', title: 'Password updated', description: 'Please sign in with your new password.' });
    navigate('/login');
  };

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
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Set a new password</h1>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md saas-card p-7 space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">New Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-primary w-full py-2.5">
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
};
