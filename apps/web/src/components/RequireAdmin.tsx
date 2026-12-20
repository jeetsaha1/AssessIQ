import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { WorkspaceLayout } from './WorkspaceLayout';
import { useAppState } from '../context/AppStateContext';
import { ADMIN_SITE_URL, IS_ADMIN_PORTAL } from '../config/portal';

export const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { teacher, logSecurityEvent } = useAppState();

  if (teacher.role !== 'Administrator') {
    return (
      <WorkspaceLayout
        title="403 — Access Restricted"
        subtitle="Administrator privileges are required to view or modify this section."
      >
        <div className="saas-card p-8 max-w-xl mx-auto text-center space-y-4 border-red-200 dark:border-red-900">
          <div className="mx-auto h-12 w-12 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Administrator Access Only
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            You are currently signed in as a <strong>Teacher</strong> ({teacher.email}). Teachers cannot access the Admin Console or add Administrators. Only an existing Administrator can grant Admin permissions.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/dashboard"
              onClick={() =>
                logSecurityEvent({
                  event: 'Blocked Teacher access to /admin',
                  channel: 'Web Firewall',
                  status: 'Blocked',
                  detail: `${teacher.email} (Teacher) redirected from Admin Console`,
                })
              }
              className="btn-primary text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Teacher Dashboard
            </Link>
            {IS_ADMIN_PORTAL ? (
              <Link to="/admin/login" className="btn-secondary text-xs">
                Sign in at Admin Portal
              </Link>
            ) : (
              <a
                href={ADMIN_SITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs"
              >
                Open Admin Website ↗
              </a>
            )}
          </div>
        </div>
      </WorkspaceLayout>
    );
  }

  return <>{children}</>;
};
