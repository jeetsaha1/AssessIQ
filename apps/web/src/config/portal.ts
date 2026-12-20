export type PortalMode = 'teacher' | 'admin';

export const PORTAL_MODE: PortalMode =
  import.meta.env.VITE_PORTAL === 'admin' ? 'admin' : 'teacher';

export const IS_ADMIN_PORTAL = PORTAL_MODE === 'admin';

export const TEACHER_SITE_URL =
  import.meta.env.VITE_TEACHER_URL || 'http://localhost:5174';

export const ADMIN_SITE_URL =
  import.meta.env.VITE_ADMIN_URL || 'http://localhost:5175';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function apiUrl(path: string): string {
  if (!API_BASE_URL) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
