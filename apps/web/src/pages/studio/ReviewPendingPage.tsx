import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ScanSearch } from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

export const ReviewPendingPage: React.FC = () => {
  const { examinations, scripts } = useAppState();
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | 'High' | 'Medium' | 'Low'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Pending Approval' | 'Further Review Requested'>('ALL');

  const reviewQueue = scripts.filter((s) => {
    const needsAttention =
      s.processingStatus === 'Ready for Review' ||
      s.processingStatus === 'Verification Required' ||
      s.teacherEvaluationStatus === 'Further Review Requested';
    if (!needsAttention) return false;
    const pMatch = priorityFilter === 'ALL' || (s.reviewPriority || 'Medium') === priorityFilter;
    const sMatch = statusFilter === 'ALL' || s.teacherEvaluationStatus === statusFilter;
    return pMatch && sMatch;
  });

  return (
    <WorkspaceLayout
      title="Review Pending Queue"
      subtitle="Scripts flagged for unreadable handwriting, ambiguous answers, calculation issues, or uncertain visual error locations."
    >
      <div className="saas-card p-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 mr-1">Priority:</span>
          {(['ALL', 'High', 'Medium', 'Low'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                priorityFilter === p ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="input-field w-auto py-1.5 text-xs"
        >
          <option value="ALL">All Review Statuses</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Further Review Requested">Further Review Requested</option>
        </select>
      </div>

      {reviewQueue.length === 0 ? (
        <div className="saas-card p-10 text-center text-sm text-slate-500">
          No scripts match the selected priority or status filters.
        </div>
      ) : (
        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="p-4 font-semibold">Student & Roll No</th>
                  <th className="p-4 font-semibold">Examination</th>
                  <th className="p-4 font-semibold">Reason for Review</th>
                  <th className="p-4 font-semibold">Confidence</th>
                  <th className="p-4 font-semibold">Priority & Status</th>
                  <th className="p-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reviewQueue.map((item) => {
                  const exam = examinations.find((e) => e.id === item.examId);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="p-4">
                        <div className="font-bold text-slate-900">{item.studentName}</div>
                        <div className="text-xs font-mono text-slate-500">Roll {item.rollNumber}</div>
                      </td>
                      <td className="p-4 text-xs text-slate-700">{exam?.name || 'Examination'}</td>
                      <td className="p-4">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          {item.reviewReason || 'Uncertain deduction'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="text-xs font-bold text-slate-900">{item.confidenceScore}%</div>
                      </td>
                      <td className="p-4">
                        <div className="text-xs font-semibold text-slate-800">{item.reviewPriority || 'Medium'} Priority</div>
                        <div className="text-[11px] text-slate-500">{item.teacherEvaluationStatus}</div>
                      </td>
                      <td className="p-4 text-right">
                        <Link to={`/evaluation/${item.examId}/${item.id}`} className="btn-primary text-xs py-1.5 px-3">
                          <ScanSearch className="h-3.5 w-3.5" /> Open Answer Sheet
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
};
