import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search, UploadCloud, Activity, Table2, ScanSearch } from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

export const ExaminationsPage: React.FC = () => {
  const { examinations } = useAppState();
  const [query, setQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');

  const subjects = ['ALL', ...Array.from(new Set(examinations.map((e) => e.subject)))];
  const filtered = examinations.filter((e) => {
    const matchesQ =
      e.name.toLowerCase().includes(query.toLowerCase()) ||
      e.classSemester.toLowerCase().includes(query.toLowerCase());
    const matchesS = subjectFilter === 'ALL' || e.subject === subjectFilter;
    return matchesQ && matchesS;
  });

  return (
    <WorkspaceLayout
      title="Examinations"
      subtitle="Create, configure, and manage all active and published examinations."
      actions={
        <Link to="/examinations/create?step=1" className="btn-primary">
          <FilePlus2 className="h-4 w-4" /> Start 1. Exam Details
        </Link>
      }
    >
      <div className="saas-card p-4 mb-6 flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by examination name or class..."
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {subjects.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setSubjectFilter(subj)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                subjectFilter === subj
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {filtered.map((exam) => (
          <div key={exam.id} className="saas-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-blue-600">{exam.subject}</span>
                <span>•</span>
                <span>{exam.classSemester}</span>
                <span>•</span>
                <span>{exam.date}</span>
              </div>
              <h2 className="text-base font-bold text-slate-900">{exam.name}</h2>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-1">
                <span>Mode: <strong>{exam.mode}</strong></span>
                <span>Max Marks: <strong>{exam.maxMarks}</strong></span>
                <span>Questions: <strong>{exam.totalQuestions}</strong></span>
                <span>Students: <strong>{exam.totalStudents}</strong></span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link to="/answer-scripts" className="btn-secondary text-xs">
                <UploadCloud className="h-3.5 w-3.5" /> 5. Answer Copy
              </Link>
              <Link to="/evaluation-centre" className="btn-secondary text-xs">
                <Activity className="h-3.5 w-3.5" /> 6. Answer Copy OCR
              </Link>
              <Link to={`/evaluation/${exam.id}/stu-arjun`} className="btn-primary text-xs">
                <ScanSearch className="h-3.5 w-3.5" /> 7. Ans Copy Evaluation
              </Link>
              <Link to="/results" className="btn-secondary text-xs">
                <Table2 className="h-3.5 w-3.5" /> 8. CSV Generation
              </Link>
            </div>
          </div>
        ))}
      </div>
    </WorkspaceLayout>
  );
};
