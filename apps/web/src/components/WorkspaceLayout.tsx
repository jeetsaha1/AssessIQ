import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  FilePlus2,
  UploadCloud,
  Activity,
  AlertCircle,
  BarChart3,
  History,
  Settings,
  HelpCircle,
  Search,
  Bell,
  ChevronDown,
  BookOpen,
  Menu,
  X,
  LogOut,
  CheckCircle2,
  Info,
  AlertTriangle,
  Sun,
  Moon,
  ShieldCheck,
  Crown,
  ExternalLink,
  ScanSearch,
  FileText,
  FileSpreadsheet,
  ClipboardCheck,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { useTheme } from '../context/ThemeContext';
import { ADMIN_SITE_URL, IS_ADMIN_PORTAL, TEACHER_SITE_URL } from '../config/portal';

const BASE_SIDEBAR_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/examinations/create?step=1', label: '1. Exam Details', icon: FilePlus2 },
  { to: '/examinations/create?step=2', label: '2. Upload Option', icon: UploadCloud },
  { to: '/examinations/create?step=3', label: '3. Question Analysis', icon: ScanSearch },
  { to: '/examinations/create?step=4', label: '4. Rubric', icon: ClipboardCheck },
  { to: '/answer-scripts', label: '5. Answer Copy', icon: FileText },
  { to: '/evaluation-centre', label: '6. Answer Copy OCR', icon: Activity },
  { to: '/evaluation/exam-cs-2026/stu-arjun', label: '7. Ans Copy Evaluation', icon: CheckCircle2 },
  { to: '/results', label: '8. CSV Generation', icon: FileSpreadsheet },
  { to: '/examinations', label: 'Examinations', icon: FolderKanban },
  { to: '/review-pending', label: 'Review Pending', icon: AlertCircle },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/history', label: 'History', icon: History },
  { to: '/security', label: 'Security & Privacy', icon: ShieldCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/support', label: 'Help & Support', icon: HelpCircle },
];

const ADMIN_SIDEBAR_ITEMS = [
  { to: '/admin', label: 'Admin Console', icon: Crown },
  { to: '/security', label: 'Security & Firewall', icon: ShieldCheck },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/support', label: 'Help & Support', icon: HelpCircle },
];

interface WorkspaceLayoutProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  title,
  subtitle,
  actions,
  children,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const {
    teacher,
    examinations,
    scripts,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    toasts,
    dismissToast,
    firewallEnabled,
    logoutSession,
  } = useAppState();

  const sidebarItems = IS_ADMIN_PORTAL ? ADMIN_SIDEBAR_ITEMS : BASE_SIDEBAR_ITEMS;

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingReviewCount = scripts.filter(
    (s) => s.processingStatus === 'Ready for Review' || s.processingStatus === 'Verification Required'
  ).length;

  const searchResults =
    searchQuery.trim().length > 0
      ? [
          ...examinations
            .filter(
              (e) =>
                e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                e.subject.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .map((e) => ({ label: e.name, sub: e.subject, to: '/examinations' })),
          ...scripts
            .filter(
              (s) =>
                s.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                s.rollNumber.includes(searchQuery) ||
                s.enrollmentNumber.includes(searchQuery) ||
                s.subjectCode.toLowerCase().includes(searchQuery.toLowerCase())
            )
            .map((s) => ({
              label: `${s.studentName} (${s.enrollmentNumber})`,
              sub: `${s.subjectCode} • Roll ${s.rollNumber} • ${s.processingStatus}`,
              to: `/evaluation/${s.examId}/${s.id}`,
            })),
        ].slice(0, 6)
      : [];

  const isNavItemActive = (to: string) => {
    const currentFull = `${location.pathname}${location.search}`;
    if (to.includes('?')) {
      if (currentFull === to) return true;
      return location.pathname === '/examinations/create' && !location.search && to.endsWith('step=1');
    }
    return (
      location.pathname === to ||
      (to.startsWith('/evaluation/') && location.pathname.startsWith('/evaluation/'))
    );
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#090F20] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Persistent Deep Navy Left Sidebar (Desktop) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 bg-[#0B132B] text-slate-300 border-r border-slate-800 shrink-0">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-800/80">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
              <BookOpen className="h-4 w-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold text-white leading-tight">AssessIQ</div>
              <div className="text-[10px] text-blue-300">
                {IS_ADMIN_PORTAL ? 'Administrator Portal' : 'Teacher Studio'}
              </div>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                  active
                    ? 'bg-gradient-to-r from-blue-600/30 to-indigo-600/20 text-white border border-blue-500/40'
                    : 'text-slate-300 hover:bg-[#162040] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${active ? 'text-blue-400' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {item.to === '/review-pending' && pendingReviewCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300">
                    {pendingReviewCount}
                  </span>
                )}
                {item.to === '/security' && firewallEnabled && (
                  <span className="h-2 w-2 rounded-full bg-emerald-400" title="Protection Active" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-2.5">
          {IS_ADMIN_PORTAL ? (
            <a
              href={TEACHER_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-between px-3 py-2 rounded-lg bg-[#162040] hover:bg-[#1E2B54] text-blue-300 hover:text-white font-semibold border border-blue-500/30 transition-colors"
            >
              <span>Teacher Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : teacher.role === 'Administrator' ? (
            <a
              href={ADMIN_SITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-between px-3 py-2 rounded-lg bg-indigo-950/70 hover:bg-indigo-900/70 text-indigo-300 hover:text-white font-semibold border border-indigo-500/30 transition-colors"
            >
              <span>Admin Website</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : null}
          <div>
            <div className="font-semibold text-slate-200 truncate">{teacher.institution}</div>
            <div className="flex items-center justify-between mt-0.5">
              <span>2026–2027</span>
              <span className="text-emerald-400 font-medium">Protected</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/60" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative w-64 bg-[#0B132B] text-slate-300 flex flex-col h-full z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="text-sm font-bold text-white">AssessIQ</span>
              <button type="button" onClick={() => setMobileSidebarOpen(false)} className="p-1 text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {sidebarItems.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                      active ? 'bg-blue-600/25 text-white' : 'text-slate-300 hover:bg-[#162040]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="h-16 bg-white/95 dark:bg-[#0D142B]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              aria-label="Open sidebar"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search examinations, students, roll numbers..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111933] pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-[#162040] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
              {searchResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-[#111933] border border-slate-200 dark:border-slate-700 rounded-xl shadow-elevated p-1.5 z-40">
                  {searchResults.map((res, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigate(res.to);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#1D2B53] flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-slate-900 dark:text-white">{res.label}</span>
                      <span className="text-slate-500 dark:text-slate-400">{res.sub}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Firewall Status Pill */}
            <Link
              to="/security"
              className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                firewallEnabled
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {firewallEnabled ? 'Firewall Shield Active' : 'Firewall Paused'}
            </Link>

            {/* Light / Dark Mode Switch */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Mode"
              title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-[#162040] transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setAccountOpen(false);
                }}
                className="relative p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#162040]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-[#111933] border border-slate-200 dark:border-slate-700 rounded-xl shadow-elevated z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                    {notifications.slice(0, 5).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          markNotificationRead(n.id);
                          setNotifOpen(false);
                          navigate(n.link);
                        }}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 dark:hover:bg-[#162040] transition-colors ${
                          !n.read ? 'bg-blue-50/40 dark:bg-blue-950/30' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">{n.title}</span>
                          {!n.read && <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                        <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                      </button>
                    ))}
                  </div>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-slate-50 dark:bg-[#0D142B] hover:bg-slate-100 dark:hover:bg-[#162040] border-t border-slate-200 dark:border-slate-800"
                  >
                    View All Notifications
                  </Link>
                </div>
              )}
            </div>

            {/* Help */}
            <Link
              to="/support"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#162040]"
              aria-label="Help & Support"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>

            {/* User Profile & Account Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(!accountOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-[#162040]"
              >
                <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  {teacher.name
                    .split(' ')
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white leading-none">{teacher.name}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{teacher.role}</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-[#111933] border border-slate-200 dark:border-slate-700 rounded-xl shadow-elevated p-2 z-40 space-y-1 text-xs">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-semibold text-slate-900 dark:text-white">{teacher.name}</div>
                    <div className="text-slate-500 dark:text-slate-400 truncate">{teacher.email}</div>
                    <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                      Role: {teacher.role}
                    </div>
                  </div>
                  {IS_ADMIN_PORTAL ? (
                    <a
                      href={TEACHER_SITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40 font-semibold text-blue-700 dark:text-blue-300"
                    >
                      <span className="flex items-center gap-2">
                        <BookOpen className="h-3.5 w-3.5" /> Teacher Website
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : teacher.role === 'Administrator' ? (
                    <a
                      href={ADMIN_SITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 font-semibold text-indigo-700 dark:text-indigo-300"
                    >
                      <span className="flex items-center gap-2">
                        <Crown className="h-3.5 w-3.5" /> Admin Website
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : null}
                  <Link
                    to="/security"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#162040] font-medium text-slate-700 dark:text-slate-200"
                  >
                    Security & Privacy
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-[#162040] font-medium text-slate-700 dark:text-slate-200"
                  >
                    Account Settings
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      setAccountOpen(false);
                      await logoutSession();
                      navigate(IS_ADMIN_PORTAL ? '/admin/login' : '/login', { replace: true });
                    }}
                    className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 font-medium text-red-600 dark:text-red-400"
                  >
                    <LogOut className="h-3.5 w-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Header */}
        <div className="bg-white dark:bg-[#0D142B] border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-5">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">{title}</h1>
              {subtitle && <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </div>
        </div>

        {/* Page Body */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Global Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-50 space-y-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-white dark:bg-[#111933] border border-slate-200 dark:border-slate-700 rounded-xl shadow-elevated p-3.5 flex items-start gap-3"
          >
            {toast.type === 'success' && <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600 shrink-0 mt-0.5" />}
            {toast.type === 'info' && <Info className="h-4.5 w-4.5 text-blue-600 shrink-0 mt-0.5" />}
            {toast.type === 'warning' && <AlertTriangle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />}
            {toast.type === 'error' && <AlertCircle className="h-4.5 w-4.5 text-red-600 shrink-0 mt-0.5" />}
            <div className="flex-1 text-xs">
              <div className="font-semibold text-slate-900 dark:text-white">{toast.title}</div>
              {toast.description && <div className="text-slate-600 dark:text-slate-400 mt-0.5">{toast.description}</div>}
            </div>
            <button type="button" onClick={() => dismissToast(toast.id)} className="text-slate-400 hover:text-slate-600">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
