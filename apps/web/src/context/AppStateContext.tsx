import React, { createContext, useContext, useState } from 'react';
import {
  INITIAL_EXAMINATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SCRIPTS,
  INITIAL_USERS,
} from '../data/mockData';
import type {
  ActiveSession,
  AppNotification,
  Examination,
  PlatformUser,
  SecurityEvent,
  StudentScriptEvaluation,
  ToastMessage,
} from '../types/domain';
import { sanitizeTextInput } from '../utils/security';

export interface TeacherProfileState {
  id: string;
  name: string;
  email: string;
  mobile: string;
  institution: string;
  department: string;
  role: 'Teacher' | 'Administrator';
  isPrimaryAdmin?: boolean;
  authProvider: string;
}

interface AppStateContextValue {
  teacher: TeacherProfileState;
  accessToken: string | null;
  users: PlatformUser[];
  loginWithPassword: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; user?: TeacherProfileState; error?: string }>;
  registerTeacherAccount: (data: {
    name: string;
    email: string;
    institution: string;
    department?: string;
    password: string;
  }) => Promise<{ ok: boolean; user?: PlatformUser; error?: string }>;
  logoutSession: () => Promise<void>;
  addUserByAdmin: (data: {
    name: string;
    email: string;
    mobile: string;
    department: string;
    role: 'Administrator' | 'Teacher';
  }) => { ok: boolean; error?: string };
  promoteTeacherToAdmin: (userId: string) => void;
  revokeAdminRole: (userId: string) => void;
  toggleUserStatus: (userId: string) => void;
  updateTeacherProfile: (updates: Partial<TeacherProfileState>) => void;
  examinations: Examination[];
  addExamination: (exam: Examination) => void;
  scripts: StudentScriptEvaluation[];
  updateScript: (scriptId: string, updater: (s: StudentScriptEvaluation) => StudentScriptEvaluation) => void;
  addScripts: (newScripts: StudentScriptEvaluation[]) => void;
  notifications: AppNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notif: Omit<AppNotification, 'id' | 'read'>) => void;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  isBatchPaused: boolean;
  setIsBatchPaused: React.Dispatch<React.SetStateAction<boolean>>;
  securityEvents: SecurityEvent[];
  logSecurityEvent: (ev: Omit<SecurityEvent, 'id' | 'timestamp'>) => void;
  sessions: ActiveSession[];
  revokeSession: (id: string) => void;
  firewallEnabled: boolean;
  setFirewallEnabled: (v: boolean) => void;
  idleLockMinutes: number;
  setIdleLockMinutes: (mins: number) => void;
}

const INITIAL_SECURITY_EVENTS: SecurityEvent[] = [
  {
    id: 'sec-1',
    timestamp: 'Today, 18:10',
    event: 'Primary Administrator signed in (Password Verified)',
    channel: 'Workspace',
    status: 'Verified',
    detail: 'Authenticated admin@stxavier.edu with password lock',
  },
  {
    id: 'sec-2',
    timestamp: 'Today, 17:42',
    event: 'Blocked unsafe file extension (.exe)',
    channel: 'Web Firewall',
    status: 'Blocked',
    detail: 'Upload shield rejected non-document file before staging',
  },
  {
    id: 'sec-3',
    timestamp: 'Yesterday, 14:20',
    event: 'CSV Export formula-injection check passed',
    channel: 'Workspace',
    status: 'Verified',
    detail: 'All exported cells escaped cleanly for Excel/CSV safety',
  },
];

const INITIAL_SESSIONS: ActiveSession[] = [
  {
    id: 'sess-1',
    device: 'Windows Desktop Workstation',
    browser: 'Chrome 131',
    location: 'Mumbai, IN (Current Session)',
    lastActive: 'Active now',
    current: true,
  },
];

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<PlatformUser[]>(INITIAL_USERS);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [teacher, setTeacher] = useState<TeacherProfileState>({
    id: INITIAL_USERS[0].id,
    name: INITIAL_USERS[0].name,
    email: INITIAL_USERS[0].email,
    mobile: INITIAL_USERS[0].mobile,
    institution: INITIAL_USERS[0].institution,
    department: INITIAL_USERS[0].department,
    role: INITIAL_USERS[0].role,
    isPrimaryAdmin: INITIAL_USERS[0].isPrimaryAdmin,
    authProvider: INITIAL_USERS[0].authProvider,
  });

  const [examinations, setExaminations] = useState<Examination[]>(INITIAL_EXAMINATIONS);
  const [scripts, setScripts] = useState<StudentScriptEvaluation[]>(INITIAL_SCRIPTS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isBatchPaused, setIsBatchPaused] = useState(false);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>(INITIAL_SECURITY_EVENTS);
  const [sessions, setSessions] = useState<ActiveSession[]>(INITIAL_SESSIONS);
  const [firewallEnabled, setFirewallEnabled] = useState(true);
  const [idleLockMinutes, setIdleLockMinutes] = useState(30);

  const pushToast = (toast: Omit<ToastMessage, 'id'>) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const logSecurityEvent = (ev: Omit<SecurityEvent, 'id' | 'timestamp'>) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setSecurityEvents((prev) => [
      { ...ev, id: `sec-${Date.now()}`, timestamp: `Today, ${now}` },
      ...prev,
    ]);
  };

  const loginWithPassword = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; user?: TeacherProfileState; error?: string }> => {
    const cleanEmail = sanitizeTextInput(email).toLowerCase();

    // 1. Try real backend API first
    try {
      const resp = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: cleanEmail, password }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as {
          accessToken: string;
          user: {
            id: string;
            name: string;
            email: string;
            mobile?: string;
            institution: string;
            department: string;
            role: 'admin' | 'teacher';
            isPrimaryAdmin?: boolean;
          };
        };
        const mappedRole: 'Administrator' | 'Teacher' =
          data.user.role === 'admin' ? 'Administrator' : 'Teacher';
        const profile: TeacherProfileState = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          mobile: data.user.mobile || '',
          institution: data.user.institution,
          department: data.user.department,
          role: mappedRole,
          isPrimaryAdmin: data.user.isPrimaryAdmin,
          authProvider: 'Password Protected (Verified)',
        };
        setAccessToken(data.accessToken);
        setTeacher(profile);
        return { ok: true, user: profile };
      }

      if (resp.status === 401 || resp.status === 403 || resp.status === 429 || resp.status === 400) {
        const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: errBody.error || 'Invalid email or password.' };
      }
    } catch {
      // Backend API not running; fall back to strict password check on local directory
    }

    // 2. Local password-locked fallback when API server is offline
    const matched = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!matched) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    if (matched.status === 'Suspended') {
      logSecurityEvent({
        event: 'Blocked suspended user login',
        channel: 'Web Firewall',
        status: 'Blocked',
        detail: `Suspended account attempted login: ${matched.email}`,
      });
      return { ok: false, error: 'This account has been suspended by an Administrator.' };
    }
    if (matched.password !== password) {
      logSecurityEvent({
        event: 'Failed password login attempt',
        channel: 'Web Firewall',
        status: 'Blocked',
        detail: `Incorrect password entered for ${matched.email}`,
      });
      return { ok: false, error: 'Invalid email or password.' };
    }

    const profile: TeacherProfileState = {
      id: matched.id,
      name: matched.name,
      email: matched.email,
      mobile: matched.mobile,
      institution: matched.institution,
      department: matched.department,
      role: matched.role,
      isPrimaryAdmin: matched.isPrimaryAdmin,
      authProvider: 'Password Protected',
    };
    setTeacher(profile);
    return { ok: true, user: profile };
  };

  // Public self-registration ALWAYS creates a Teacher (never an Administrator)
  const registerTeacherAccount = async (data: {
    name: string;
    email: string;
    institution: string;
    department?: string;
    password: string;
  }): Promise<{ ok: boolean; user?: PlatformUser; error?: string }> => {
    const cleanEmail = sanitizeTextInput(data.email).toLowerCase();
    const cleanName = sanitizeTextInput(data.name) || 'Faculty Teacher';
    const cleanInst = sanitizeTextInput(data.institution) || teacher.institution;
    const cleanDept = sanitizeTextInput(data.department || 'Academic Faculty');

    try {
      const resp = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          institution: cleanInst,
          department: cleanDept,
          password: data.password,
        }),
      });

      if (resp.ok) {
        const body = (await resp.json()) as { accessToken: string; user: { id: string } };
        setAccessToken(body.accessToken);
        const created: PlatformUser = {
          id: body.user.id,
          name: cleanName,
          email: cleanEmail,
          mobile: '',
          password: data.password,
          institution: cleanInst,
          department: cleanDept,
          role: 'Teacher',
          status: 'Active',
          addedBy: 'Self Registered (Teacher)',
          createdAt: new Date().toISOString().slice(0, 10),
          authProvider: 'Password Protected (Verified)',
        };
        setUsers((prev) => [...prev, created]);
        setTeacher({
          id: created.id,
          name: created.name,
          email: created.email,
          mobile: '',
          institution: created.institution,
          department: created.department,
          role: 'Teacher',
          authProvider: created.authProvider,
        });
        return { ok: true, user: created };
      }

      if (resp.status === 409 || resp.status === 400) {
        const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: errBody.error || 'Could not register account.' };
      }
    } catch {
      // Fallback if API server is offline
    }

    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const newUser: PlatformUser = {
      id: `usr-teacher-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      mobile: '',
      password: data.password,
      institution: cleanInst,
      department: cleanDept,
      role: 'Teacher',
      status: 'Active',
      addedBy: 'Self Registered (Teacher)',
      createdAt: new Date().toISOString().slice(0, 10),
      authProvider: 'Password Protected',
    };
    setUsers((prev) => [...prev, newUser]);
    setTeacher({
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      mobile: '',
      institution: newUser.institution,
      department: newUser.department,
      role: 'Teacher',
      authProvider: newUser.authProvider,
    });
    return { ok: true, user: newUser };
  };

  const logoutSession = async () => {
    setAccessToken(null);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore offline
    }
  };

  const addUserByAdmin = (data: {
    name: string;
    email: string;
    mobile: string;
    department: string;
    role: 'Administrator' | 'Teacher';
  }): { ok: boolean; error?: string } => {
    if (teacher.role !== 'Administrator') {
      logSecurityEvent({
        event: 'Unauthorized Admin creation attempt blocked',
        channel: 'Web Firewall',
        status: 'Blocked',
        detail: `${teacher.email} (Teacher) attempted to add a ${data.role}`,
      });
      return { ok: false, error: 'Access Denied: Only an existing Administrator can add Admins.' };
    }
    const cleanEmail = sanitizeTextInput(data.email).toLowerCase();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'A user with this email address already exists.' };
    }

    const created: PlatformUser = {
      id: `usr-${Date.now()}`,
      name: sanitizeTextInput(data.name),
      email: cleanEmail,
      mobile: sanitizeTextInput(data.mobile),
      password: data.role === 'Administrator' ? 'AdminSecure@2026' : 'Teacher@2026',
      institution: teacher.institution,
      department: sanitizeTextInput(data.department),
      role: data.role,
      status: 'Active',
      addedBy: teacher.name,
      createdAt: new Date().toISOString().slice(0, 10),
      authProvider: 'Password Protected',
    };
    setUsers((prev) => [created, ...prev]);
    logSecurityEvent({
      event: `New ${data.role} added by ${teacher.name}`,
      channel: 'Workspace',
      status: 'Verified',
      detail: `Created ${data.role} account for ${created.email}`,
    });
    pushToast({
      type: 'success',
      title: `${data.role} Added`,
      description: `${created.name} (${created.email}) granted ${data.role} access.`,
    });
    return { ok: true };
  };

  const promoteTeacherToAdmin = (userId: string) => {
    if (teacher.role !== 'Administrator') {
      pushToast({ type: 'error', title: 'Access Denied', description: 'Only Administrators can promote users.' });
      return;
    }
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, role: 'Administrator', addedBy: `Promoted by ${teacher.name}` } : u))
    );
    const target = users.find((u) => u.id === userId);
    logSecurityEvent({
      event: 'Teacher promoted to Administrator',
      channel: 'Workspace',
      status: 'Alert',
      detail: `${target?.email || userId} promoted by ${teacher.name}`,
    });
    pushToast({ type: 'success', title: 'Role Updated', description: `${target?.name} is now an Administrator.` });
  };

  const revokeAdminRole = (userId: string) => {
    if (teacher.role !== 'Administrator') return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.isPrimaryAdmin || target.id === teacher.id) {
      pushToast({ type: 'warning', title: 'Cannot revoke Primary Administrator' });
      return;
    }
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: 'Teacher' } : u)));
    logSecurityEvent({
      event: 'Administrator role revoked',
      channel: 'Workspace',
      status: 'Alert',
      detail: `${target.email} changed to Teacher by ${teacher.name}`,
    });
    pushToast({ type: 'info', title: 'Admin access revoked', description: `${target.name} is now a Teacher.` });
  };

  const toggleUserStatus = (userId: string) => {
    if (teacher.role !== 'Administrator') return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.isPrimaryAdmin || target.id === teacher.id) {
      pushToast({ type: 'warning', title: 'Cannot suspend Primary Administrator' });
      return;
    }
    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u)));
    logSecurityEvent({
      event: `User ${nextStatus.toLowerCase()}`,
      channel: 'Workspace',
      status: 'Alert',
      detail: `${target.email} set to ${nextStatus} by ${teacher.name}`,
    });
    pushToast({ type: 'info', title: `Account ${nextStatus}`, description: target.name });
  };

  const updateTeacherProfile = (updates: Partial<TeacherProfileState>) => {
    const cleaned: Partial<TeacherProfileState> = { ...updates };
    delete cleaned.role;
    delete cleaned.isPrimaryAdmin;
    if (cleaned.name !== undefined) cleaned.name = sanitizeTextInput(cleaned.name);
    if (cleaned.institution !== undefined) cleaned.institution = sanitizeTextInput(cleaned.institution);
    if (cleaned.department !== undefined) cleaned.department = sanitizeTextInput(cleaned.department);
    setTeacher((prev) => ({ ...prev, ...cleaned }));
    setUsers((prev) => prev.map((u) => (u.id === teacher.id ? { ...u, ...cleaned } : u)));
    pushToast({ type: 'success', title: 'Profile settings updated' });
  };

  const addExamination = (exam: Examination) => {
    setExaminations((prev) => [exam, ...prev]);
    pushToast({
      type: 'success',
      title: 'Examination Created & Ready',
      description: `${exam.name} (${exam.mode}) saved with approved marking scheme.`,
    });
  };

  const updateScript = (
    scriptId: string,
    updater: (s: StudentScriptEvaluation) => StudentScriptEvaluation
  ) => {
    setScripts((prev) => prev.map((s) => (s.id === scriptId ? updater(s) : s)));
  };

  const addScripts = (newScripts: StudentScriptEvaluation[]) => {
    setScripts((prev) => [...newScripts, ...prev]);
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const addNotification = (notif: Omit<AppNotification, 'id' | 'read'>) => {
    setNotifications((prev) => [{ ...notif, id: `notif-${Date.now()}`, read: false }, ...prev]);
  };

  const revokeSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    logSecurityEvent({
      event: 'Remote session revoked',
      channel: 'Workspace',
      status: 'Alert',
      detail: `Terminated device session ${id}`,
    });
    pushToast({ type: 'warning', title: 'Device session signed out' });
  };

  return (
    <AppStateContext.Provider
      value={{
        teacher,
        accessToken,
        users,
        loginWithPassword,
        registerTeacherAccount,
        logoutSession,
        addUserByAdmin,
        promoteTeacherToAdmin,
        revokeAdminRole,
        toggleUserStatus,
        updateTeacherProfile,
        examinations,
        addExamination,
        scripts,
        updateScript,
        addScripts,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        addNotification,
        toasts,
        pushToast,
        dismissToast,
        isBatchPaused,
        setIsBatchPaused,
        securityEvents,
        logSecurityEvent,
        sessions,
        revokeSession,
        firewallEnabled,
        setFirewallEnabled,
        idleLockMinutes,
        setIdleLockMinutes,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export const useAppState = () => {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
};
