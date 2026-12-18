import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, GitCompare, ScanSearch } from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

export const HistoryPage: React.FC = () => {
  const { examinations, pushToast } = useAppState();
  const [compareIds, setCompareIds] = useState<string[]>([examinations[0].id, examinations[1].id]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id]
    );
  };

  const comparedExams = examinations.filter((e) => compareIds.includes(e.id));

  return (
    <WorkspaceLayout
      title="Examination History"
      subtitle="Review past examinations, download archived reports, and compare performance across cohorts."
    >
      <div className="saas-card overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-4 font-semibold">Compare</th>
                <th className="p-4 font-semibold">Examination</th>
                <th className="p-4 font-semibold">Subject</th>
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold">Students</th>
                <th className="p-4 font-semibold">Mode</th>
                <th className="p-4 font-semibold">Avg Marks</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {examinations.map((ex) => (
                <tr key={ex.id} className="hover:bg-slate-50/70">
                  <td className="p-4">
                    <input
                      type="checkbox"
                      checked={compareIds.includes(ex.id)}
                      onChange={() => toggleCompare(ex.id)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                  </td>
                  <td className="p-4 font-bold text-slate-900">{ex.name}</td>
                  <td className="p-4 text-slate-600">{ex.subject}</td>
                  <td className="p-4 text-slate-500">{ex.date}</td>
                  <td className="p-4">{ex.totalStudents}</td>
                  <td className="p-4">{ex.mode}</td>
                  <td className="p-4 font-semibold">
                    {ex.averageMarks} / {ex.maxMarks}
                  </td>
                  <td className="p-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                      {ex.status}
                    </span>
                  </td>
                  <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                    <Link to="/results" className="btn-secondary py-1 px-2.5 text-xs">
                      <Eye className="h-3.5 w-3.5" /> Results
                    </Link>
                    <Link to={`/evaluation/${ex.id}/stu-arjun`} className="btn-secondary py-1 px-2.5 text-xs">
                      <ScanSearch className="h-3.5 w-3.5" /> Evaluate
                    </Link>
                    <button
                      type="button"
                      onClick={() => pushToast({ type: 'success', title: 'Archived Report Downloaded', description: ex.name })}
                      className="btn-secondary py-1 px-2.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compare Performance Panel */}
      {comparedExams.length >= 2 && (
        <div className="saas-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <GitCompare className="h-4 w-4 text-blue-600" /> Examination Performance Comparison
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {comparedExams.map((ex) => {
              const avgPct = ex.maxMarks > 0 ? Math.round((ex.averageMarks / ex.maxMarks) * 100) : 0;
              return (
                <div key={ex.id} className="rounded-lg border border-slate-200 p-4 space-y-2">
                  <div className="text-xs font-semibold text-blue-600">{ex.subject} • {ex.mode}</div>
                  <div className="text-sm font-bold text-slate-900">{ex.name}</div>
                  <div className="text-xs text-slate-600">
                    Average: <strong>{ex.averageMarks}/{ex.maxMarks} ({avgPct}%)</strong> • Cohort: {ex.totalStudents} students
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-blue-600" style={{ width: `${avgPct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
};
