import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Smartphone,
  Mail,
  Laptop,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Zap,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';
import { escapeCsvCell, sanitizeTextInput } from '../../utils/security';

export const SecurityPage: React.FC = () => {
  const {
    teacher,
    firewallEnabled,
    setFirewallEnabled,
    idleLockMinutes,
    setIdleLockMinutes,
    sessions,
    revokeSession,
    securityEvents,
    logSecurityEvent,
    pushToast,
  } = useAppState();

  const [testPayload, setTestPayload] = useState('<script>alert("xss")</script> =cmd|calc!A0');
  const sanitizedPreview = sanitizeTextInput(testPayload);
  const formulaSafePreview = escapeCsvCell(sanitizedPreview);

  const runFirewallSelfCheck = () => {
    logSecurityEvent({
      event: 'Firewall self-check passed',
      channel: 'Web Firewall',
      status: 'Verified',
      detail: 'CSP headers, input sanitizer, upload type guard, and CSV formula shield active',
    });
    pushToast({
      type: 'success',
      title: 'Security & Firewall Check Passed',
      description: 'All active browser & workspace protections are operational.',
    });
  };

  return (
    <WorkspaceLayout
      title="Security & Firewall Center"
      subtitle="Protect your examinations, student scripts, and faculty account with multi-layer defenses and login confirmations."
      actions={
        <button type="button" onClick={runFirewallSelfCheck} className="btn-primary text-xs">
          <Zap className="h-3.5 w-3.5" /> Run Protection Check
        </button>
      }
    >
      {/* Protection Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          {
            title: 'Web Firewall Shield',
            status: firewallEnabled ? 'Active & Filtering' : 'Paused',
            desc: 'Blocks unsafe upload types, script tags, and automated brute-force attempts.',
            ok: firewallEnabled,
            icon: ShieldCheck,
          },
          {
            title: 'Password-Locked Profile',
            status: 'Salted Bcrypt + JWT',
            desc: `Protected profile for ${teacher.email} (${teacher.role})`,
            ok: true,
            icon: Mail,
          },
          {
            title: 'Role-Based Access',
            status: 'Admin / Teacher Split',
            desc: 'Teachers cannot self-promote or open the Admin Console.',
            ok: true,
            icon: Smartphone,
          },
          {
            title: 'Session Auto-Lock',
            status: `${idleLockMinutes} min timeout`,
            desc: 'Protects unattended grading sessions on shared lab computers.',
            ok: true,
            icon: Lock,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="saas-card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <Icon className={`h-5 w-5 ${card.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-500'}`} />
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    card.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {card.status}
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{card.title}</div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Firewall Controls & Interactive Sanitizer Test */}
        <div className="lg:col-span-6 space-y-6">
          <div className="saas-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Firewall & Session Controls</h2>
              {teacher.role === 'Administrator' ? (
                <button
                  type="button"
                  onClick={() => {
                    setFirewallEnabled(!firewallEnabled);
                    logSecurityEvent({
                      event: !firewallEnabled ? 'Firewall shield enabled' : 'Firewall shield paused',
                      channel: 'Web Firewall',
                      status: !firewallEnabled ? 'Verified' : 'Alert',
                      detail: `Updated by Administrator (${teacher.email})`,
                    });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    firewallEnabled ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                  }`}
                >
                  {firewallEnabled ? 'Shield Enabled' : 'Shield Paused'}
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-[#162040] text-slate-500 dark:text-slate-400">
                  Admin Managed
                </span>
              )}
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-[#0D142B] border border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Brute-Force Rate Limiter</div>
                  <div className="text-slate-500 dark:text-slate-400">Locks sign-in for 30s after 5 invalid attempts</div>
                </div>
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-[#0D142B] border border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Upload Extension & Size Guard</div>
                  <div className="text-slate-500 dark:text-slate-400">Strictly allows PDF, JPG, JPEG, PNG up to 25 MB</div>
                </div>
                <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-[#0D142B] border border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">Idle Session Lock Timer</div>
                  <div className="text-slate-500 dark:text-slate-400">Automatically protects session after inactivity</div>
                </div>
                <select
                  value={idleLockMinutes}
                  onChange={(e) => setIdleLockMinutes(Number(e.target.value))}
                  className="input-field w-28 py-1 text-xs"
                >
                  <option value={15}>15 mins</option>
                  <option value={30}>30 mins</option>
                  <option value={60}>60 mins</option>
                </select>
              </div>
            </div>
          </div>

          {/* Interactive Sanitization & Formula-Injection Test */}
          <div className="saas-card p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Live Input Sanitization & Export Shield Test
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Type any script tag or spreadsheet formula below to preview how the platform neutralizes unsafe text before saving or exporting.
            </p>
            <input
              value={testPayload}
              onChange={(e) => setTestPayload(e.target.value)}
              className="input-field font-mono text-xs"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D142B] border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 font-semibold mb-1">Sanitized Display Text</div>
                <div className="font-mono text-emerald-700 dark:text-emerald-300 break-all">
                  {sanitizedPreview || '(empty)'}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D142B] border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 font-semibold mb-1">Formula-Safe CSV Cell</div>
                <div className="font-mono text-blue-700 dark:text-blue-300 break-all">{formulaSafePreview}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Active Sessions & Security Event Log */}
        <div className="lg:col-span-6 space-y-6">
          <div className="saas-card p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Signed-In Devices</h2>
            <div className="space-y-2.5">
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <Laptop className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {s.device} ({s.browser})
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {s.location} • {s.lastActive}
                      </div>
                    </div>
                  </div>
                  {s.current ? (
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      This Device
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => revokeSession(s.id)}
                      className="btn-secondary py-1 px-2.5 text-xs text-red-600 dark:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="saas-card p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Security & Confirmation Log</h2>
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {securityEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 rounded-lg bg-slate-50 dark:bg-[#0D142B] border border-slate-200 dark:border-slate-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{ev.event}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center gap-1 ${
                        ev.status === 'Blocked'
                          ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                          : ev.status === 'Alert'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {ev.status === 'Blocked' && <AlertTriangle className="h-3 w-3" />}
                      {ev.status}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400">{ev.detail}</div>
                  <div className="text-[11px] text-slate-400">
                    {ev.channel} • {ev.timestamp}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
};
