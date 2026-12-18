import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCircle2, ArrowRight } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { useAppState } from '../context/AppStateContext';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useAppState();
  const [filter, setFilter] = useState<'ALL' | 'UNREAD'>('ALL');

  const items = notifications.filter((n) => (filter === 'UNREAD' ? !n.read : true));

  return (
    <WorkspaceLayout
      title="Notification Centre"
      subtitle="Actionable alerts across question paper analysis, marking scheme approvals, evaluations, and result publication."
      actions={
        <button type="button" onClick={markAllNotificationsRead} className="btn-secondary text-xs">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Mark All Read
        </button>
      }
    >
      <div className="space-y-4">
        <div className="flex gap-2">
          {(['ALL', 'UNREAD'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                filter === tab
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab === 'ALL' ? `All (${notifications.length})` : `Unread (${notifications.filter((n) => !n.read).length})`}
            </button>
          ))}
        </div>

        <div className="saas-card divide-y divide-slate-200">
          {items.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">No unread notifications.</div>
          ) : (
            items.map((n) => (
              <div
                key={n.id}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  !n.read ? 'bg-blue-50/40' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-lg bg-slate-100 flex items-center justify-center text-blue-600 shrink-0">
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {n.type}
                      </span>
                      <span className="text-xs text-slate-400">{n.time}</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 mt-1">{n.title}</h3>
                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    markNotificationRead(n.id);
                    navigate(n.link);
                  }}
                  className="btn-secondary text-xs shrink-0"
                >
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};
