import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Users,
  Crown,
  Ban,
  CheckCircle2,
  ArrowUpCircle,
  ArrowDownCircle,
  Clock,
  RefreshCw,
  LogIn,
  AlertTriangle,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

export const AdminConsolePage: React.FC = () => {
  const {
    teacher,
    users,
    examinations,
    adminActivityLogs,
    refreshAdminData,
    addUserByAdmin,
    promoteTeacherToAdmin,
    revokeAdminRole,
    toggleUserStatus,
  } = useAppState();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [department, setDepartment] = useState('Department of Computer Science');
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [newRole, setNewRole] = useState<'Administrator' | 'Teacher'>('Administrator');
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'Administrator' | 'Teacher'>('ALL');
  const [activityFilter, setActivityFilter] = useState<'ALL' | 'TEACHER_LOGINS'>('ALL');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    void refreshAdminData();
  }, []);

  const adminsCount = users.filter((u) => u.role === 'Administrator').length;
  const teachersCount = users.filter((u) => u.role === 'Teacher').length;
  const filteredUsers = users.filter((u) => (roleFilter === 'ALL' ? true : u.role === roleFilter));

  const filteredLogs = adminActivityLogs.filter((log) => {
    if (activityFilter === 'TEACHER_LOGINS') {
      return log.role === 'Teacher' && (log.action === 'LOGIN_SUCCESS' || log.action === 'USER_REGISTERED' || log.action === 'LOGIN_FAILED_PASSWORD');
    }
    return true;
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshAdminData();
    setRefreshing(false);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = await addUserByAdmin({
      name,
      email,
      mobile,
      department,
      subjectName,
      subjectCode,
      role: newRole,
      temporaryPassword: temporaryPassword.trim() || undefined,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not add user.');
      return;
    }
    setName('');
    setEmail('');
    setMobile('');
    setSubjectName('');
    setSubjectCode('');
    setTemporaryPassword('');
  };

  return (
    <WorkspaceLayout
      title="Administrator Console"
      subtitle={`Restricted Institution Control • Signed in as Admin: ${teacher.name} (${teacher.email})`}
      actions={
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleRefresh} className="btn-secondary text-xs">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh Logins
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
            <Crown className="h-3.5 w-3.5" /> Exclusive Admin Access
          </span>
        </div>
      }
    >
      {/* Admin KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="saas-card p-4 border-t-2 border-t-indigo-500">
          <div className="text-xs text-slate-500 dark:text-slate-400">Administrators</div>
          <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">{adminsCount}</div>
        </div>
        <div className="saas-card p-4 border-t-2 border-t-blue-500">
          <div className="text-xs text-slate-500 dark:text-slate-400">Faculty Teachers</div>
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{teachersCount}</div>
        </div>
        <div className="saas-card p-4 border-t-2 border-t-emerald-500">
          <div className="text-xs text-slate-500 dark:text-slate-400">Recorded Sign-Ins</div>
          <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {adminActivityLogs.filter((l) => l.action === 'LOGIN_SUCCESS').length}
          </div>
        </div>
        <div className="saas-card p-4 border-t-2 border-t-amber-500">
          <div className="text-xs text-slate-500 dark:text-slate-400">Institution Exams</div>
          <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{examinations.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Add Admin / Faculty Form */}
        <div className="lg:col-span-4 saas-card p-6 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Add Administrator or Teacher
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Teachers cannot self-register or promote themselves to Administrator. Only an existing Administrator can create or promote Admins.
          </p>

          {formError && (
            <div className="rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 p-2.5 text-xs text-red-700 dark:text-red-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleAddUser} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Role to Assign</label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-[#0B132B]">
                {(['Administrator', 'Teacher'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setNewRole(r)}
                    className={`py-1.5 rounded-md text-xs font-semibold ${
                      newRole === r
                        ? 'bg-white dark:bg-indigo-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Prof. Meera Deshpande"
                className="input-field text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Institutional Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="meera.admin@stxavier.edu"
                className="input-field text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mobile Number</label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+91 98201 99123"
                className="input-field text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Department</label>
              <input
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="input-field text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Subject Name
                </label>
                <input
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  placeholder="e.g. Algorithms"
                  className="input-field text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Unique Subject Code
                </label>
                <input
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CS401"
                  className="input-field text-xs font-mono uppercase"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Password (optional, defaults to role password)
              </label>
              <input
                type="password"
                value={temporaryPassword}
                onChange={(e) => setTemporaryPassword(e.target.value)}
                placeholder="Min 8 chars with uppercase & number"
                className="input-field text-xs"
              />
            </div>

            <button type="submit" className="btn-primary w-full text-xs py-2.5">
              <ShieldCheck className="h-4 w-4" /> Authorize &amp; Add {newRole}
            </button>
          </form>
        </div>

        {/* Directory Table with Last Login */}
        <div className="lg:col-span-8 saas-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-4.5 w-4.5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Administrators &amp; Teachers Directory ({filteredUsers.length})
              </h2>
            </div>
            <div className="flex gap-1.5">
              {(['ALL', 'Administrator', 'Teacher'] as const).map((rf) => (
                <button
                  key={rf}
                  type="button"
                  onClick={() => setRoleFilter(rf)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                    roleFilter === rf
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {rf}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#0D142B] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="p-3.5 font-semibold">Name &amp; Contact</th>
                  <th className="p-3.5 font-semibold">Role</th>
                  <th className="p-3.5 font-semibold">Last Login</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Admin Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-[#162040]/50">
                    <td className="p-3.5">
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        {u.name}
                        {u.isPrimaryAdmin && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                            Primary Admin
                          </span>
                        )}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">{u.email}</div>
                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span>{u.department}</span>
                        {u.subjectCode && (
                          <span className="px-1.5 py-0.5 rounded bg-cyan-50 dark:bg-cyan-950/60 text-cyan-700 dark:text-cyan-300 font-mono font-semibold border border-cyan-200 dark:border-cyan-800">
                            {u.subjectCode}{u.subjectName ? ` • ${u.subjectName}` : ''}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          u.role === 'Administrator'
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                            : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {u.lastLogin || 'Never'}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          u.status === 'Active'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {u.isPrimaryAdmin ? (
                        <span className="text-[11px] text-slate-400 italic">Protected Root</span>
                      ) : (
                        <>
                          {u.role === 'Teacher' ? (
                            <button
                              type="button"
                              onClick={() => void promoteTeacherToAdmin(u.id)}
                              className="btn-secondary py-1 px-2 text-[11px] text-indigo-600 dark:text-indigo-300"
                            >
                              <ArrowUpCircle className="h-3 w-3" /> Make Admin
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void revokeAdminRole(u.id)}
                              className="btn-secondary py-1 px-2 text-[11px] text-amber-700 dark:text-amber-300"
                            >
                              <ArrowDownCircle className="h-3 w-3" /> Revoke Admin
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void toggleUserStatus(u.id)}
                            className={`btn-secondary py-1 px-2 text-[11px] ${
                              u.status === 'Active' ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {u.status === 'Active' ? <Ban className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                            {u.status === 'Active' ? 'Suspend' : 'Activate'}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Teacher Login & Sign-In Activity Feed */}
      <div className="saas-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LogIn className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Teacher Login &amp; Access Activity ({filteredLogs.length})
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Every Teacher sign-in, new registration, and failed login attempt is recorded here for Administrators.
              </p>
            </div>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setActivityFilter('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                activityFilter === 'ALL'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-300'
              }`}
            >
              All Activity
            </button>
            <button
              type="button"
              onClick={() => setActivityFilter('TEACHER_LOGINS')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                activityFilter === 'TEACHER_LOGINS'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-300'
              }`}
            >
              Teacher Logins Only
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D142B] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3.5 font-semibold">User Email</th>
                <th className="p-3.5 font-semibold">Role</th>
                <th className="p-3.5 font-semibold">Event</th>
                <th className="p-3.5 font-semibold">Details</th>
                <th className="p-3.5 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-500">
                    No sign-in activity recorded yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-[#162040]/50">
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-white">
                      {log.actorName ? `${log.actorName} (${log.actor})` : log.actor}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          log.role === 'Administrator'
                            ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                            : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                        }`}
                      >
                        {log.role}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {log.action === 'LOGIN_FAILED_PASSWORD' ? (
                        <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                          <AlertTriangle className="h-3.5 w-3.5" /> Failed Login
                        </span>
                      ) : log.action === 'LOGIN_SUCCESS' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Signed In
                        </span>
                      ) : (
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-400">{log.detail}</td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">{log.at}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </WorkspaceLayout>
  );
};
