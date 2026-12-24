import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_EXAMINATIONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SCRIPTS,
  INITIAL_USERS,
} from '../data/mockData';
import type {
  ActiveSession,
  AdminActivityLog,
  AppNotification,
  Examination,
  PlatformUser,
  SecurityEvent,
  StudentScriptEvaluation,
  ToastMessage,
} from '../types/domain';
import { sanitizeTextInput } from '../utils/security';
import { apiUrl, PORTAL_MODE } from '../config/portal';

const STORAGE_USERS_KEY = 'assessiq_users_v2';
const STORAGE_SESSION_KEY = `assessiq_${PORTAL_MODE}_session_v2`;
const STORAGE_ACTIVITY_KEY = 'assessiq_admin_activity_v2';

export interface TeacherProfileState {
  id: string;
  name: string;
  email: string;
  mobile: string;
  institution: string;
  department: string;
  subjectName?: string;
  subjectCode?: string;
  role: 'Teacher' | 'Administrator';
  isPrimaryAdmin?: boolean;
  authProvider: string;
}

const GUEST_PROFILE: TeacherProfileState = {
  id: '',
  name: 'Guest',
  email: '',
  mobile: '',
  institution: "St. Xavier's Institute of Technology",
  department: '',
  subjectName: '',
  subjectCode: '',
  role: 'Teacher',
  isPrimaryAdmin: false,
  authProvider: 'Not Signed In',
};

interface PersistedSession {
  user: TeacherProfileState;
  rememberUntilLogout: boolean;
  signedInAt: string;
}

function loadStoredUsers(): PlatformUser[] {
  try {
    const raw = localStorage.getItem(STORAGE_USERS_KEY);
    if (!raw) return INITIAL_USERS;
    const parsed = JSON.parse(raw) as PlatformUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_USERS;
    // Ensure seeded accounts always exist if missing from older local storage
    const merged = [...parsed];
    for (const seed of INITIAL_USERS) {
      if (!merged.some((u) => u.email.toLowerCase() === seed.email.toLowerCase())) {
        merged.push(seed);
      }
    }
    return merged;
  } catch {
    return INITIAL_USERS;
  }
}

function loadStoredSession(): PersistedSession | null {
  try {
    const localRaw = localStorage.getItem(STORAGE_SESSION_KEY);
    if (localRaw) {
      const parsed = JSON.parse(localRaw) as PersistedSession;
      if (parsed?.user?.email) return parsed;
    }
    const sessionRaw = sessionStorage.getItem(STORAGE_SESSION_KEY);
    if (sessionRaw) {
      const parsed = JSON.parse(sessionRaw) as PersistedSession;
      if (parsed?.user?.email) return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

function persistSession(session: PersistedSession | null): void {
  try {
    localStorage.removeItem(STORAGE_SESSION_KEY);
    sessionStorage.removeItem(STORAGE_SESSION_KEY);
    if (!session) return;
    const payload = JSON.stringify(session);
    if (session.rememberUntilLogout) {
      localStorage.setItem(STORAGE_SESSION_KEY, payload);
    } else {
      sessionStorage.setItem(STORAGE_SESSION_KEY, payload);
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface AppStateContextValue {
  isAuthenticated: boolean;
  authLoading: boolean;
  teacher: TeacherProfileState;
  accessToken: string | null;
  users: PlatformUser[];
  adminActivityLogs: AdminActivityLog[];
  refreshAdminData: (tokenOverride?: string) => Promise<void>;
  loginWithPassword: (
    email: string,
    password: string,
    rememberUntilLogout?: boolean
  ) => Promise<{ ok: boolean; user?: TeacherProfileState; error?: string }>;
  registerTeacherAccount: (data: {
    name: string;
    email: string;
    institution: string;
    department?: string;
    subjectName?: string;
    subjectCode?: string;
    password: string;
  }) => Promise<{ ok: boolean; user?: PlatformUser; error?: string }>;
  logoutSession: () => Promise<void>;
  addUserByAdmin: (data: {
    name: string;
    email: string;
    mobile: string;
    department: string;
    subjectName?: string;
    subjectCode?: string;
    role: 'Administrator' | 'Teacher';
    temporaryPassword?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  promoteTeacherToAdmin: (userId: string) => Promise<void>;
  revokeAdminRole: (userId: string) => Promise<void>;
  toggleUserStatus: (userId: string) => Promise<void>;
  updateTeacherProfile: (updates: Partial<TeacherProfileState>) => void;
  updateMySubjectCode: (subjectCode: string, subjectName: string) => Promise<{ ok: boolean; error?: string }>;
  saveScriptsBatchToDb: (
    items: Array<{
      examKey: string;
      examName: string;
      studentName: string;
      rollNumber: string;
      enrollmentNumber: string;
      subjectCode: string;
      subjectName?: string;
      fileName: string;
    }>
  ) => Promise<{ ok: boolean; error?: string; assignedByCode?: Record<string, { email: string; name: string }> }>;
  verifyScriptSubject: (scriptId: string) => Promise<{ ok: boolean; error?: string }>;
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
    event: 'Password-locked session protection initialized',
    channel: 'Workspace',
    status: 'Verified',
    detail: 'Persistent session tracking active across Teacher & Admin roles',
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

const INITIAL_ADMIN_ACTIVITY: AdminActivityLog[] = [
  {
    id: 'act-1',
    actor: 'ananya.kulkarni@stxavier.edu',
    actorName: 'Dr. Ananya Kulkarni',
    role: 'Teacher',
    action: 'LOGIN_SUCCESS',
    detail: 'Signed in cleanly (Password Verified)',
    ip: '127.0.0.1',
    at: '2026-12-19 19:45',
  },
  {
    id: 'act-2',
    actor: 'rahul.deshmukh@stxavier.edu',
    actorName: 'Prof. Rahul Deshmukh',
    role: 'Teacher',
    action: 'LOGIN_SUCCESS',
    detail: 'Signed in cleanly (Password Verified)',
    ip: '127.0.0.1',
    at: '2026-12-18 16:20',
  },
];

function loadStoredActivity(): AdminActivityLog[] {
  try {
    const raw = localStorage.getItem(STORAGE_ACTIVITY_KEY);
    if (!raw) return INITIAL_ADMIN_ACTIVITY;
    const parsed = JSON.parse(raw) as AdminActivityLog[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_ADMIN_ACTIVITY;
  } catch {
    return INITIAL_ADMIN_ACTIVITY;
  }
}

const AppStateContext = createContext<AppStateContextValue | undefined>(undefined);

function mapApiUserToProfile(apiUser: {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  institution: string;
  department: string;
  subjectName?: string;
  subjectCode?: string;
  role: 'admin' | 'teacher';
  isPrimaryAdmin?: boolean;
}): TeacherProfileState {
  return {
    id: apiUser.id,
    name: apiUser.name,
    email: apiUser.email,
    mobile: apiUser.mobile || '',
    institution: apiUser.institution,
    department: apiUser.department,
    subjectName: apiUser.subjectName || '',
    subjectCode: apiUser.subjectCode || '',
    role: apiUser.role === 'admin' ? 'Administrator' : 'Teacher',
    isPrimaryAdmin: apiUser.isPrimaryAdmin,
    authProvider: 'Password Protected (Verified)',
  };
}

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [users, setUsers] = useState<PlatformUser[]>(loadStoredUsers);
  const [adminActivityLogs, setAdminActivityLogs] = useState<AdminActivityLog[]>(loadStoredActivity);
  const initialStored = loadStoredSession();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(Boolean(initialStored));
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [teacher, setTeacher] = useState<TeacherProfileState>(
    initialStored ? initialStored.user : GUEST_PROFILE
  );

  const [examinations, setExaminations] = useState<Examination[]>(INITIAL_EXAMINATIONS);
  const [scripts, setScripts] = useState<StudentScriptEvaluation[]>(INITIAL_SCRIPTS);
  const [notifications, setNotifications] = useState<AppNotification[]>(INITIAL_NOTIFICATIONS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isBatchPaused, setIsBatchPaused] = useState(false);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>(INITIAL_SECURITY_EVENTS);
  const [sessions, setSessions] = useState<ActiveSession[]>(INITIAL_SESSIONS);
  const [firewallEnabled, setFirewallEnabled] = useState(true);
  const [idleLockMinutes, setIdleLockMinutes] = useState(30);

  // Persist user directory and admin login activity across reloads
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
    } catch {
      // Ignore storage errors
    }
  }, [users]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVITY_KEY, JSON.stringify(adminActivityLogs));
    } catch {
      // Ignore storage errors
    }
  }, [adminActivityLogs]);

  const recordAdminActivity = (entry: Omit<AdminActivityLog, 'id' | 'at'>) => {
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setAdminActivityLogs((prev) => [
      { ...entry, id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, at: stamp },
      ...prev,
    ]);
  };

  const refreshAdminData = async (tokenOverride?: string) => {
    const token = tokenOverride || accessToken;
    if (!token) return;

    try {
      const [uResp, aResp] = await Promise.all([
        fetch(apiUrl('/api/admin/users'), { headers: { Authorization: `Bearer ${token}` } }),
        fetch(apiUrl('/api/admin/activity'), { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (uResp.ok) {
        const uData = (await uResp.json()) as {
          users: Array<{
            _id: string;
            name: string;
            email: string;
            mobile?: string;
            institution: string;
            department: string;
            subjectName?: string;
            subjectCode?: string;
            role: 'admin' | 'teacher';
            isPrimaryAdmin?: boolean;
            status: 'active' | 'suspended';
            addedBy: string;
            createdAt: string;
            lastLogin?: string;
          }>;
        };
        if (Array.isArray(uData.users) && uData.users.length > 0) {
          setUsers((prev) => {
            const mapped: PlatformUser[] = uData.users.map((u) => ({
              id: u._id,
              name: u.name,
              email: u.email,
              mobile: u.mobile || '',
              institution: u.institution,
              department: u.department,
              subjectName: u.subjectName || '',
              subjectCode: u.subjectCode || '',
              role: u.role === 'admin' ? 'Administrator' : 'Teacher',
              isPrimaryAdmin: u.isPrimaryAdmin,
              status: u.status === 'suspended' ? 'Suspended' : 'Active',
              addedBy: u.addedBy,
              createdAt: String(u.createdAt).slice(0, 10),
              lastLogin: u.lastLogin ? new Date(u.lastLogin).toISOString().slice(0, 16).replace('T', ' ') : 'Never',
              authProvider: 'Password Protected (Verified)',
            }));
            const extras = prev.filter(
              (p) => !mapped.some((m) => m.email.toLowerCase() === p.email.toLowerCase())
            );
            return [...mapped, ...extras];
          });
        }
      }

      if (aResp.ok) {
        const aData = (await aResp.json()) as {
          logs: Array<{
            _id: string;
            actor: string;
            action: AdminActivityLog['action'];
            after?: { role?: string } | null;
            ip?: string;
            at: string;
          }>;
        };
        if (Array.isArray(aData.logs)) {
          setAdminActivityLogs((prev) => {
            const mapped: AdminActivityLog[] = aData.logs.map((l) => {
              const roleVal =
                l.after?.role === 'admin'
                  ? 'Administrator'
                  : l.after?.role === 'teacher'
                  ? 'Teacher'
                  : 'Teacher';
              return {
                id: l._id,
                actor: l.actor,
                role: roleVal,
                action: l.action,
                detail:
                  l.action === 'LOGIN_SUCCESS'
                    ? 'Signed in cleanly (Database Verified)'
                    : l.action === 'LOGIN_FAILED_PASSWORD'
                    ? 'Failed password attempt'
                    : l.action === 'USER_REGISTERED'
                    ? 'New Teacher registered'
                    : l.action.replace(/_/g, ' '),
                ip: l.ip || 'unknown',
                at: new Date(l.at).toISOString().slice(0, 16).replace('T', ' '),
              };
            });
            return mapped.length > 0 ? mapped : prev;
          });
        }
      }
    } catch {
      // Ignore offline
    }
  };

  // Restore session from backend httpOnly refresh cookie (if API is running) or keep stored browser session
  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const resp = await fetch(apiUrl(`/api/auth/refresh?portal=${PORTAL_MODE}`), {
          method: 'POST',
          credentials: 'include',
        });

        if (resp.ok && active) {
          const data = (await resp.json()) as {
            accessToken: string;
            user?: {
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
          setAccessToken(data.accessToken);
          if (data.user) {
            const restored = mapApiUserToProfile(data.user);
            setTeacher(restored);
            setIsAuthenticated(true);
            persistSession({
              user: restored,
              rememberUntilLogout: true,
              signedInAt: new Date().toISOString(),
            });

            // If Administrator, sync user directory & teacher login activity from MongoDB Atlas
            if (restored.role === 'Administrator' && active) {
              await refreshAdminData(data.accessToken);
            }
          }
        } else if (active) {
          // If API explicitly returned 401/403, respect local stored session only if valid for this portal
          const stored = loadStoredSession();
          if (stored && (PORTAL_MODE !== 'admin' || stored.user.role === 'Administrator')) {
            setTeacher(stored.user);
            setIsAuthenticated(true);
          }
        }
      } catch {
        // API server offline: rely on persisted browser session until explicit logout
        if (active) {
          const stored = loadStoredSession();
          if (stored && (PORTAL_MODE !== 'admin' || stored.user.role === 'Administrator')) {
            setTeacher(stored.user);
            setIsAuthenticated(true);
          }
        }
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, []);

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
    password: string,
    rememberUntilLogout = true
  ): Promise<{ ok: boolean; user?: TeacherProfileState; error?: string }> => {
    const cleanEmail = sanitizeTextInput(email).toLowerCase();

    // 1. Try real backend API first
    try {
      const resp = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: cleanEmail, password, portal: PORTAL_MODE }),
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
        const profile = mapApiUserToProfile(data.user);
        const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
        setAccessToken(data.accessToken);
        setTeacher(profile);
        setIsAuthenticated(true);
        setUsers((prev) =>
          prev.map((u) => (u.email.toLowerCase() === profile.email.toLowerCase() ? { ...u, lastLogin: nowStamp } : u))
        );
        recordAdminActivity({
          actor: profile.email,
          actorName: profile.name,
          role: profile.role,
          action: 'LOGIN_SUCCESS',
          detail: 'Signed in cleanly (Database Verified)',
          ip: 'Browser Session',
        });
        if (profile.role === 'Administrator') {
          void refreshAdminData(data.accessToken);
        }
        persistSession({
          user: profile,
          rememberUntilLogout,
          signedInAt: new Date().toISOString(),
        });
        return { ok: true, user: profile };
      }

      if (resp.status === 401 || resp.status === 403 || resp.status === 429 || resp.status === 400) {
        const errBody = (await resp.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: errBody.error || 'Invalid email or password.' };
      }
    } catch {
      // Backend API offline; check persisted local directory
    }

    // 2. Local password-locked verification (persisted across reloads)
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
      recordAdminActivity({
        actor: matched.email,
        actorName: matched.name,
        role: matched.role,
        action: 'LOGIN_FAILED_PASSWORD',
        detail: 'Incorrect password attempt',
        ip: 'Browser Session',
      });
      return { ok: false, error: 'Invalid email or password.' };
    }
    if (PORTAL_MODE === 'admin' && matched.role !== 'Administrator') {
      logSecurityEvent({
        event: 'Blocked Teacher sign-in on Admin Portal',
        channel: 'Web Firewall',
        status: 'Blocked',
        detail: `${matched.email} (Teacher) attempted to enter Admin Portal`,
      });
      return { ok: false, error: 'Access Denied: Admin Portal is restricted to Administrators only.' };
    }

    const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    setUsers((prev) =>
      prev.map((u) => (u.email.toLowerCase() === matched.email.toLowerCase() ? { ...u, lastLogin: nowStamp } : u))
    );
    recordAdminActivity({
      actor: matched.email,
      actorName: matched.name,
      role: matched.role,
      action: 'LOGIN_SUCCESS',
      detail: 'Signed in cleanly (Password Verified)',
      ip: 'Browser Session',
    });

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
    setIsAuthenticated(true);
    persistSession({
      user: profile,
      rememberUntilLogout,
      signedInAt: new Date().toISOString(),
    });
    return { ok: true, user: profile };
  };

  // Public self-registration ALWAYS creates a Teacher (never an Administrator)
  const registerTeacherAccount = async (data: {
    name: string;
    email: string;
    institution: string;
    department?: string;
    subjectName?: string;
    subjectCode?: string;
    password: string;
  }): Promise<{ ok: boolean; user?: PlatformUser; error?: string }> => {
    const cleanEmail = sanitizeTextInput(data.email).toLowerCase();
    const cleanName = sanitizeTextInput(data.name) || 'Faculty Teacher';
    const cleanInst = sanitizeTextInput(data.institution) || "St. Xavier's Institute of Technology";
    const cleanDept = sanitizeTextInput(data.department || 'Academic Faculty');
    const cleanSubjectName = sanitizeTextInput(data.subjectName || '');
    const cleanSubjectCode = sanitizeTextInput(data.subjectCode || '').toUpperCase();

    try {
      const resp = await fetch(apiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          institution: cleanInst,
          department: cleanDept,
          subjectName: cleanSubjectName,
          subjectCode: cleanSubjectCode,
          password: data.password,
        }),
      });

      if (resp.ok) {
        const body = (await resp.json()) as {
          accessToken: string;
          user: { id: string; subjectCode?: string; subjectName?: string };
        };
        setAccessToken(body.accessToken);
        const created: PlatformUser = {
          id: body.user.id,
          name: cleanName,
          email: cleanEmail,
          mobile: '',
          password: data.password,
          institution: cleanInst,
          department: cleanDept,
          subjectName: body.user.subjectName || cleanSubjectName,
          subjectCode: body.user.subjectCode || cleanSubjectCode,
          role: 'Teacher',
          status: 'Active',
          addedBy: 'Self Registered (Teacher)',
          createdAt: new Date().toISOString().slice(0, 10),
          authProvider: 'Password Protected (Verified)',
        };
        const profile: TeacherProfileState = {
          id: created.id,
          name: created.name,
          email: created.email,
          mobile: '',
          institution: created.institution,
          department: created.department,
          subjectName: created.subjectName,
          subjectCode: created.subjectCode,
          role: 'Teacher',
          authProvider: created.authProvider,
        };
        setUsers((prev) => [...prev, { ...created, lastLogin: new Date().toISOString().slice(0, 16).replace('T', ' ') }]);
        recordAdminActivity({
          actor: created.email,
          actorName: created.name,
          role: 'Teacher',
          action: 'USER_REGISTERED',
          detail: `New Teacher registered (${cleanInst})`,
          ip: 'Browser Session',
        });
        setTeacher(profile);
        setIsAuthenticated(true);
        persistSession({
          user: profile,
          rememberUntilLogout: true,
          signedInAt: new Date().toISOString(),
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
    if (cleanSubjectCode && users.some((u) => (u.subjectCode || '').toUpperCase() === cleanSubjectCode)) {
      return { ok: false, error: `Subject code ${cleanSubjectCode} is already assigned to another teacher.` };
    }

    const newUser: PlatformUser = {
      id: `usr-teacher-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      mobile: '',
      password: data.password,
      institution: cleanInst,
      department: cleanDept,
      subjectName: cleanSubjectName,
      subjectCode: cleanSubjectCode,
      role: 'Teacher',
      status: 'Active',
      addedBy: 'Self Registered (Teacher)',
      createdAt: new Date().toISOString().slice(0, 10),
      authProvider: 'Password Protected',
    };
    const profile: TeacherProfileState = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      mobile: '',
      institution: newUser.institution,
      department: newUser.department,
      subjectName: newUser.subjectName,
      subjectCode: newUser.subjectCode,
      role: 'Teacher',
      authProvider: newUser.authProvider,
    };
    setUsers((prev) => [...prev, { ...newUser, lastLogin: new Date().toISOString().slice(0, 16).replace('T', ' ') }]);
    recordAdminActivity({
      actor: newUser.email,
      actorName: newUser.name,
      role: 'Teacher',
      action: 'USER_REGISTERED',
      detail: `New Teacher registered (${cleanInst})`,
      ip: 'Browser Session',
    });
    setTeacher(profile);
    setIsAuthenticated(true);
    persistSession({
      user: profile,
      rememberUntilLogout: true,
      signedInAt: new Date().toISOString(),
    });
    return { ok: true, user: newUser };
  };

  const logoutSession = async () => {
    const emailBeforeLogout = teacher.email;
    setAccessToken(null);
    setIsAuthenticated(false);
    setTeacher(GUEST_PROFILE);
    persistSession(null);
    if (emailBeforeLogout) {
      logSecurityEvent({
        event: 'Signed out cleanly',
        channel: 'Workspace',
        status: 'Verified',
        detail: `Session cleared for ${emailBeforeLogout}`,
      });
    }
    try {
      await fetch(apiUrl(`/api/auth/logout?portal=${PORTAL_MODE}`), { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore offline
    }
    pushToast({ type: 'info', title: 'Signed out', description: 'Your session has been locked.' });
  };

  const addUserByAdmin = async (data: {
    name: string;
    email: string;
    mobile: string;
    department: string;
    subjectName?: string;
    subjectCode?: string;
    role: 'Administrator' | 'Teacher';
    temporaryPassword?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!isAuthenticated || teacher.role !== 'Administrator') {
      logSecurityEvent({
        event: 'Unauthorized Admin creation attempt blocked',
        channel: 'Web Firewall',
        status: 'Blocked',
        detail: `${teacher.email} attempted to add a ${data.role}`,
      });
      return { ok: false, error: 'Access Denied: Only an existing Administrator can add Admins.' };
    }

    const cleanEmail = sanitizeTextInput(data.email).toLowerCase();
    const cleanSubjectCode = sanitizeTextInput(data.subjectCode || '').toUpperCase();
    const cleanSubjectName = sanitizeTextInput(data.subjectName || '');
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'A user with this email address already exists.' };
    }
    if (cleanSubjectCode && users.some((u) => (u.subjectCode || '').toUpperCase() === cleanSubjectCode)) {
      return { ok: false, error: `Subject code ${cleanSubjectCode} is already assigned to another teacher.` };
    }

    const assignedPassword =
      data.temporaryPassword ||
      (data.role === 'Administrator' ? 'AdminSecure@2026' : 'Teacher@2026');

    let createdId = `usr-${Date.now()}`;

    if (accessToken) {
      try {
        const resp = await fetch(apiUrl('/api/admin/users'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            name: sanitizeTextInput(data.name),
            email: cleanEmail,
            mobile: sanitizeTextInput(data.mobile),
            department: sanitizeTextInput(data.department),
            subjectName: cleanSubjectName,
            subjectCode: cleanSubjectCode,
            role: data.role === 'Administrator' ? 'admin' : 'teacher',
            temporaryPassword: assignedPassword,
          }),
        });
        if (resp.ok) {
          const body = (await resp.json()) as { user: { id: string } };
          createdId = body.user.id;
        } else {
          const err = (await resp.json().catch(() => ({}))) as { error?: string };
          return { ok: false, error: err.error || 'Failed to add user.' };
        }
      } catch {
        // Offline fallback
      }
    }

    const created: PlatformUser = {
      id: createdId,
      name: sanitizeTextInput(data.name),
      email: cleanEmail,
      mobile: sanitizeTextInput(data.mobile),
      password: assignedPassword,
      institution: teacher.institution,
      department: sanitizeTextInput(data.department),
      subjectName: cleanSubjectName,
      subjectCode: cleanSubjectCode,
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

  const promoteTeacherToAdmin = async (userId: string) => {
    if (!isAuthenticated || teacher.role !== 'Administrator') {
      pushToast({ type: 'error', title: 'Access Denied', description: 'Only Administrators can promote users.' });
      return;
    }
    if (accessToken) {
      await fetch(apiUrl(`/api/admin/users/${userId}/role`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ role: 'admin' }),
      }).catch(() => {});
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

  const revokeAdminRole = async (userId: string) => {
    if (!isAuthenticated || teacher.role !== 'Administrator') return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.isPrimaryAdmin || target.id === teacher.id) {
      pushToast({ type: 'warning', title: 'Cannot revoke Primary Administrator' });
      return;
    }
    if (accessToken) {
      await fetch(apiUrl(`/api/admin/users/${userId}/role`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ role: 'teacher' }),
      }).catch(() => {});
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

  const toggleUserStatus = async (userId: string) => {
    if (!isAuthenticated || teacher.role !== 'Administrator') return;
    const target = users.find((u) => u.id === userId);
    if (!target || target.isPrimaryAdmin || target.id === teacher.id) {
      pushToast({ type: 'warning', title: 'Cannot suspend Primary Administrator' });
      return;
    }
    const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active';
    if (accessToken) {
      await fetch(apiUrl(`/api/admin/users/${userId}/status`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ status: nextStatus === 'Active' ? 'active' : 'suspended' }),
      }).catch(() => {});
    }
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
    setTeacher((prev) => {
      const next = { ...prev, ...cleaned };
      if (isAuthenticated) {
        persistSession({
          user: next,
          rememberUntilLogout: true,
          signedInAt: new Date().toISOString(),
        });
      }
      return next;
    });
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

  const updateMySubjectCode = async (
    rawCode: string,
    rawName: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const code = sanitizeTextInput(rawCode).toUpperCase();
    const subjectName = sanitizeTextInput(rawName);
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) {
      return { ok: false, error: 'Subject code must be 3–20 alphanumeric/hyphen characters.' };
    }
    const conflict = users.find(
      (u) => (u.subjectCode || '').toUpperCase() === code && u.email.toLowerCase() !== teacher.email.toLowerCase()
    );
    if (conflict) {
      return { ok: false, error: `Subject code ${code} is already assigned to ${conflict.name}.` };
    }

    if (accessToken) {
      try {
        const resp = await fetch(apiUrl('/api/workflow/profile/subject'), {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ subjectCode: code, subjectName }),
        });
        if (!resp.ok) {
          const err = (await resp.json().catch(() => ({}))) as { error?: string };
          return { ok: false, error: err.error || 'Could not update subject code.' };
        }
      } catch {
        // Continue with local state update if offline
      }
    }

    updateTeacherProfile({ subjectCode: code, subjectName });
    return { ok: true };
  };

  const saveScriptsBatchToDb = async (
    items: Array<{
      examKey: string;
      examName: string;
      studentName: string;
      rollNumber: string;
      enrollmentNumber: string;
      subjectCode: string;
      subjectName?: string;
      fileName: string;
    }>
  ): Promise<{ ok: boolean; error?: string; assignedByCode?: Record<string, { email: string; name: string }> }> => {
    for (const item of items) {
      if (!/^\d{10}$/.test(item.enrollmentNumber.trim())) {
        return { ok: false, error: `Enrollment number for ${item.studentName} must be exactly 10 digits.` };
      }
    }

    const assignedByCode: Record<string, { email: string; name: string }> = {};
    for (const item of items) {
      const code = item.subjectCode.trim().toUpperCase();
      const matched = users.find((u) => (u.subjectCode || '').toUpperCase() === code);
      if (matched) {
        assignedByCode[code] = { email: matched.email, name: matched.name };
      }
    }

    if (accessToken) {
      try {
        const resp = await fetch(apiUrl('/api/workflow/scripts/batch'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ scripts: items }),
        });
        if (resp.ok) {
          const body = (await resp.json()) as {
            scripts: Array<{
              _id: string;
              subjectCode: string;
              assignedTeacherEmail?: string;
              assignedTeacherName?: string;
            }>;
          };
          for (const rec of body.scripts || []) {
            if (rec.assignedTeacherEmail) {
              assignedByCode[rec.subjectCode] = {
                email: rec.assignedTeacherEmail,
                name: rec.assignedTeacherName || rec.assignedTeacherEmail,
              };
            }
          }
        } else if (resp.status === 400 || resp.status === 403) {
          const err = (await resp.json().catch(() => ({}))) as { error?: string };
          return { ok: false, error: err.error || 'Failed to save student scripts to database.' };
        }
      } catch {
        // Offline fallback keeps UI flowing
      }
    }

    return { ok: true, assignedByCode };
  };

  const verifyScriptSubject = async (scriptId: string): Promise<{ ok: boolean; error?: string }> => {
    const target = scripts.find((s) => s.id === scriptId);
    if (!target) return { ok: false, error: 'Script not found.' };

    const teacherCode = (teacher.subjectCode || '').toUpperCase();
    const targetCode = (target.subjectCode || '').toUpperCase();

    if (teacher.role !== 'Administrator' && teacherCode !== targetCode) {
      logSecurityEvent({
        event: 'Subject code mismatch blocked',
        channel: 'Web Firewall',
        status: 'Blocked',
        detail: `${teacher.email} (${teacherCode || 'NO CODE'}) attempted to verify ${targetCode} script`,
      });
      pushToast({
        type: 'error',
        title: 'Subject Code Verification Failed',
        description: `This copy belongs to ${targetCode}. Your unique subject code is ${teacherCode || 'Not Assigned'}.`,
      });
      return { ok: false, error: `Subject code mismatch (${targetCode} vs ${teacherCode || 'Unassigned'}).` };
    }

    if (accessToken && target.dbId) {
      try {
        const resp = await fetch(apiUrl(`/api/workflow/scripts/${target.dbId}/verify-subject`), {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!resp.ok) {
          const err = (await resp.json().catch(() => ({}))) as { error?: string };
          return { ok: false, error: err.error || 'Verification rejected by server.' };
        }
      } catch {
        // Offline fallback
      }
    }

    updateScript(scriptId, (s) => ({
      ...s,
      subjectVerified: true,
      verifiedByEmail: teacher.email,
    }));
    pushToast({
      type: 'success',
      title: 'Subject Code Verified',
      description: `Verified ${target.studentName} (${target.enrollmentNumber}) for subject ${targetCode}.`,
    });
    return { ok: true };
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
        isAuthenticated,
        authLoading,
        teacher,
        accessToken,
        users,
        adminActivityLogs,
        refreshAdminData,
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
        updateMySubjectCode,
        saveScriptsBatchToDb,
        verifyScriptSubject,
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
