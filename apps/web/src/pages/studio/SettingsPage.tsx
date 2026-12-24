import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

export const SettingsPage: React.FC = () => {
  const { teacher, updateTeacherProfile, updateMySubjectCode, pushToast } = useAppState();
  const [name, setName] = useState(teacher.name);
  const [email, setEmail] = useState(teacher.email);
  const [institution, setInstitution] = useState(teacher.institution);
  const [department, setDepartment] = useState(teacher.department);
  const [subjectName, setSubjectName] = useState(teacher.subjectName || '');
  const [subjectCode, setSubjectCode] = useState(teacher.subjectCode || '');
  const [retentionDays, setRetentionDays] = useState('180');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [reviewAlerts, setReviewAlerts] = useState(true);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    updateTeacherProfile({ name, email, institution, department });
    if (subjectCode.trim()) {
      const res = await updateMySubjectCode(subjectCode, subjectName || department);
      if (!res.ok) {
        pushToast({ type: 'error', title: 'Subject Code Conflict', description: res.error });
      }
    }
  };

  return (
    <WorkspaceLayout
      title="Settings & Profile"
      subtitle="Manage your personal information, institution details, password, notifications, and document retention."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-7 saas-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Teacher Profile & Institution</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Institution Name</label>
              <input value={institution} onChange={(e) => setInstitution(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Department</label>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Assigned Subject Name</label>
              <input
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="Data Structures & Algorithms"
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Unique Subject Code</label>
              <input
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                placeholder="CS401"
                className="input-field font-mono uppercase"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Notification & Document Retention Preferences</h3>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} className="rounded text-blue-600" />
              Notify me when batch evaluations finish or require approval
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={reviewAlerts} onChange={(e) => setReviewAlerts(e.target.checked)} className="rounded text-blue-600" />
              Highlight scripts requiring manual handwriting review immediately
            </label>
            <div className="max-w-xs">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Answer-Script Retention Window</label>
              <select value={retentionDays} onChange={(e) => setRetentionDays(e.target.value)} className="input-field text-xs">
                <option value="90">90 Days after publication</option>
                <option value="180">180 Days (1 Semester)</option>
                <option value="365">365 Days (Academic Year)</option>
              </select>
            </div>
          </div>

          <button type="submit" className="btn-primary text-xs">
            <Save className="h-3.5 w-3.5" /> Save Profile & Preferences
          </button>
        </form>

        <div className="lg:col-span-5 saas-card p-6 space-y-4 h-fit">
          <h2 className="text-base font-bold text-slate-900">Password Management</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Current Password</label>
              <input type="password" defaultValue="••••••••" className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">New Password</label>
              <input type="password" placeholder="Enter new password" className="input-field" />
            </div>
            <button
              type="button"
              onClick={() => pushToast({ type: 'success', title: 'Password updated' })}
              className="btn-secondary text-xs"
            >
              Update Password
            </button>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
};
