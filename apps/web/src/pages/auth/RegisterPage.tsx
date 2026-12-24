import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BookOpen, ArrowRight, Sun, Moon, CheckCircle2, ShieldCheck, Lock, Loader2 } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { useTheme } from '../../context/ThemeContext';
import { evaluatePasswordStrength } from '../../utils/security';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, authLoading, teacher, registerTeacherAccount, pushToast, logSecurityEvent } = useAppState();
  const { theme, toggleTheme } = useTheme();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [institution, setInstitution] = useState('');
  const [department, setDepartment] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strength = evaluatePasswordStrength(password);
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-500'];

  if (!authLoading && isAuthenticated) {
    return <Navigate to={teacher.role === 'Administrator' ? '/admin' : '/dashboard'} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (strength.score < 2) {
      setError('Please use a stronger password (8+ chars with uppercase, number, or symbol).');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setSubmitting(true);

    const res = await registerTeacherAccount({
      name: fullName,
      email,
      institution,
      department,
      subjectName,
      subjectCode,
      password,
    });

    setSubmitting(false);
    if (!res.ok || !res.user) {
      setError(res.error || 'Registration failed.');
      return;
    }

    logSecurityEvent({
      event: 'Teacher account registered (Password Locked)',
      channel: 'Workspace',
      status: 'Verified',
      detail: `Created password-protected Teacher account for ${res.user.email}`,
    });
    pushToast({
      type: 'success',
      title: 'Teacher Account Created',
      description: `Signed in as ${res.user.name}.`,
    });
    navigate('/dashboard');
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
          AssessIQ
        </Link>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create Teacher Account</h1>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Set up your password-locked faculty profile
        </p>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md saas-card p-6 sm:p-7 space-y-4">
        <div className="rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-3 py-2 flex items-start gap-2 text-[11px] text-blue-800 dark:text-blue-200">
          <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>
            Public sign-up creates a <strong>Teacher</strong> account. Administrator access can only be granted by an existing Administrator.
          </span>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Prof. Aarav Kulkarni"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="faculty@university.edu"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Institution Name</label>
              <input
                required
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
                placeholder="St. Xavier's Institute"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Department</label>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Subject Name
              </label>
              <input
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Data Structures"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Unique Subject Code
              </label>
              <input
                required
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                placeholder="CS401"
                className="input-field font-mono uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Confirm Password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          {password.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px]">
                <span className="text-slate-500 dark:text-slate-400">Password Strength</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{strength.label}</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-full ${
                      idx <= strength.score ? strengthColors[strength.score] : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span className={strength.checks.length ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>
                  <CheckCircle2 className="h-3 w-3 inline mr-0.5" /> 8+ chars
                </span>
                <span className={strength.checks.upper ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>Uppercase</span>
                <span className={strength.checks.number ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>Number</span>
                <span className={strength.checks.special ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : ''}>Symbol</span>
              </div>
            </div>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Create Teacher Account <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400">
            <ShieldCheck className="h-3.5 w-3.5" /> Password Locked
          </span>
          <div>
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
