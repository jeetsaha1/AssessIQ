import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Pause,
  Play,
  RotateCcw,
  Search,
  ScanSearch,
  CheckCircle2,
  AlertTriangle,
  Eye,
  X,
  ShieldCheck,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { SequencePipeline } from '../../components/SequencePipeline';
import { useAppState } from '../../context/AppStateContext';
import type { ScriptProcessingStatus, StudentScriptEvaluation } from '../../types/domain';

const ALL_STATUSES: ('ALL' | ScriptProcessingStatus)[] = [
  'ALL',
  'Uploaded',
  'Processing',
  'Text Extracted',
  'Evaluating',
  'Verification Required',
  'Ready for Review',
  'Approved',
  'Failed',
];

const STATUS_STYLE: Record<ScriptProcessingStatus, string> = {
  Uploaded: 'bg-slate-100 text-slate-700',
  Processing: 'bg-blue-50 text-blue-700',
  'Text Extracted': 'bg-sky-50 text-sky-700',
  Evaluating: 'bg-indigo-50 text-indigo-700',
  'Verification Required': 'bg-amber-50 text-amber-700 border border-amber-200',
  'Ready for Review': 'bg-blue-50 text-blue-700 border border-blue-200',
  Approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Failed: 'bg-red-50 text-red-700 border border-red-200',
};

export const EvaluationCentrePage: React.FC = () => {
  const { teacher, scripts, updateScript, verifyScriptSubject, isBatchPaused, setIsBatchPaused, pushToast } =
    useAppState();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ScriptProcessingStatus>('ALL');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [sortDesc, setSortDesc] = useState(true);
  const [detailScript, setDetailScript] = useState<StudentScriptEvaluation | null>(null);
  const [simulating, setSimulating] = useState(false);

  const uniqueSubjectCodes = Array.from(new Set(scripts.map((s) => s.subjectCode).filter(Boolean)));

  // Simulated batch progression when active & not paused
  useEffect(() => {
    if (!simulating || isBatchPaused) return;
    const timer = setInterval(() => {
      scripts.forEach((sc) => {
        if (sc.processingStatus === 'Uploaded') {
          updateScript(sc.id, (s) => ({ ...s, processingStatus: 'Processing', progress: 25 }));
        } else if (sc.processingStatus === 'Processing') {
          updateScript(sc.id, (s) => ({ ...s, processingStatus: 'Text Extracted', progress: 50 }));
        } else if (sc.processingStatus === 'Text Extracted') {
          updateScript(sc.id, (s) => ({ ...s, processingStatus: 'Evaluating', progress: 75 }));
        } else if (sc.processingStatus === 'Evaluating') {
          updateScript(sc.id, (s) => ({ ...s, processingStatus: 'Ready for Review', progress: 100 }));
        }
      });
    }, 1500);
    return () => clearInterval(timer);
  }, [simulating, isBatchPaused, scripts, updateScript]);

  const filtered = scripts
    .filter((s) => {
      const qMatch =
        s.studentName.toLowerCase().includes(query.toLowerCase()) ||
        s.rollNumber.includes(query) ||
        s.enrollmentNumber.includes(query) ||
        s.subjectCode.toLowerCase().includes(query.toLowerCase());
      const sMatch = statusFilter === 'ALL' || s.processingStatus === statusFilter;
      const subjMatch =
        subjectFilter === 'ALL'
          ? true
          : subjectFilter === 'MINE'
          ? s.subjectCode.toUpperCase() === (teacher.subjectCode || '').toUpperCase()
          : s.subjectCode === subjectFilter;
      return qMatch && sMatch && subjMatch;
    })
    .sort((a, b) => (sortDesc ? b.progress - a.progress : a.progress - b.progress));

  const totalCount = scripts.length;
  const completedCount = scripts.filter(
    (s) => s.processingStatus === 'Approved' || s.processingStatus === 'Ready for Review'
  ).length;
  const processingCount = scripts.filter(
    (s) => s.processingStatus === 'Uploaded' || s.processingStatus === 'Processing' || s.processingStatus === 'Text Extracted' || s.processingStatus === 'Evaluating'
  ).length;
  const attentionCount = scripts.filter(
    (s) => s.processingStatus === 'Verification Required' || s.processingStatus === 'Ready for Review'
  ).length;
  const failedCount = scripts.filter((s) => s.processingStatus === 'Failed').length;
  const overallProgress = totalCount > 0 ? Math.round(scripts.reduce((a, b) => a + b.progress, 0) / totalCount) : 0;

  const handleRetry = (id: string) => {
    updateScript(id, (s) => ({
      ...s,
      processingStatus: 'Processing',
      progress: 35,
      failureReason: undefined,
    }));
    setSimulating(true);
    pushToast({ type: 'info', title: 'Retrying evaluation', description: 'Script re-queued for text extraction and evaluation.' });
  };

  return (
    <WorkspaceLayout
      title="Step 6: Answer Copy OCR"
      subtitle="Step 6 of 8 — Extract handwritten text via OCR and monitor processing progress before evaluation."
      actions={
        <>
          <button
            type="button"
            onClick={() => {
              setIsBatchPaused(!isBatchPaused);
              pushToast({ type: 'info', title: isBatchPaused ? 'Batch evaluation resumed' : 'Batch evaluation paused' });
            }}
            className="btn-secondary text-xs"
          >
            {isBatchPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {isBatchPaused ? 'Resume Batch' : 'Pause Batch'}
          </button>
          <button
            type="button"
            onClick={() => setSimulating((s) => !s)}
            className="btn-primary text-xs"
          >
            <Play className="h-3.5 w-3.5" />
            {simulating ? 'Live Simulation Running' : 'Simulate Next Processing Steps'}
          </button>
        </>
      }
    >
      {/* Completion Banner when no processing/failed */}
      <SequencePipeline activeStep={6} />
      {processingCount === 0 && failedCount === 0 && (
        <div className="mb-5 rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center justify-between text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
            OCR extraction complete — all student answer copies ready for evaluation.
          </div>
          <Link to="/evaluation/exam-cs-2026/stu-arjun" className="font-bold text-emerald-700 hover:underline">
            Proceed to 7. Ans Copy Evaluation →
          </Link>
        </div>
      )}

      {/* Summary Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Total Scripts', value: totalCount, cls: 'text-slate-900' },
          { label: 'Completed', value: completedCount, cls: 'text-emerald-600' },
          { label: 'Processing', value: processingCount, cls: 'text-blue-600' },
          { label: 'Needs Attention', value: attentionCount, cls: 'text-amber-600' },
          { label: 'Failed', value: failedCount, cls: 'text-red-600' },
          { label: 'Overall Progress', value: `${overallProgress}%`, cls: 'text-slate-900' },
        ].map((stat) => (
          <div key={stat.label} className="saas-card p-4">
            <div className="text-[11px] font-medium text-slate-500">{stat.label}</div>
            <div className={`text-xl font-bold mt-1 ${stat.cls}`}>{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Subject-Code Separation Filter Strip */}
      <div className="saas-card p-3.5 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
            Separate by Subject Code:
          </span>
          <button
            type="button"
            onClick={() => setSubjectFilter('ALL')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold ${
              subjectFilter === 'ALL'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-300'
            }`}
          >
            All Subjects ({scripts.length})
          </button>
          {teacher.subjectCode && (
            <button
              type="button"
              onClick={() => setSubjectFilter('MINE')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold font-mono ${
                subjectFilter === 'MINE'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              My Subject ({teacher.subjectCode})
            </button>
          )}
          {uniqueSubjectCodes.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setSubjectFilter(code)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold font-mono ${
                subjectFilter === code
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-300'
              }`}
            >
              {code} ({scripts.filter((s) => s.subjectCode === code).length})
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="saas-card p-4 mb-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by 10-digit enrollment no, name, roll no, or subject code..."
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ScriptProcessingStatus)}
            className="input-field w-auto py-1.5 text-xs"
          >
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === 'ALL' ? 'All Statuses' : st}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSortDesc((s) => !s)}
            className="btn-secondary py-1.5 px-3 text-xs"
          >
            Sort by Progress ({sortDesc ? 'High → Low' : 'Low → High'})
          </button>
        </div>
      </div>

      {/* Student Rows */}
      <div className="saas-card divide-y divide-slate-200">
        {filtered.map((s) => (
          <div key={s.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70">
            <div className="space-y-1.5 min-w-[290px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  {s.subjectCode}
                </span>
                <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                  ID: {s.enrollmentNumber}
                </span>
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-300">
                  Roll {s.rollNumber}
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">{s.studentName}</span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_STYLE[s.processingStatus]}`}>
                  {s.processingStatus}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                {s.assignedTeacherName && <span>Owner: {s.assignedTeacherName}</span>}
                {s.subjectVerified ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                    <ShieldCheck className="h-3 w-3" /> Subject Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void verifyScriptSubject(s.id)}
                    className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
                  >
                    Verify Subject Match ({s.subjectCode})
                  </button>
                )}
              </div>
              {s.failureReason && (
                <div className="flex items-center gap-1.5 text-xs text-red-600">
                  <AlertTriangle className="h-3.5 w-3.5" /> {s.failureReason}
                </div>
              )}
            </div>

            <div className="flex-1 max-w-md">
              <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                <span>{s.uploadedFile}</span>
                <span className="font-semibold">{s.progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    s.processingStatus === 'Failed'
                      ? 'bg-red-600'
                      : s.processingStatus === 'Approved'
                      ? 'bg-emerald-600'
                      : 'bg-blue-600'
                  }`}
                  style={{ width: `${s.progress}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDetailScript(s)}
                className="btn-secondary py-1.5 px-3 text-xs"
              >
                <Eye className="h-3.5 w-3.5" /> Details
              </button>
              {s.processingStatus === 'Failed' ? (
                <button
                  type="button"
                  onClick={() => handleRetry(s.id)}
                  className="btn-primary py-1.5 px-3 text-xs bg-red-600 hover:bg-red-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </button>
              ) : (
                <Link to={`/evaluation/${s.examId}/${s.id}`} className="btn-primary py-1.5 px-3 text-xs">
                  <ScanSearch className="h-3.5 w-3.5" /> Evaluate Copy
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Processing Details Modal */}
      {detailScript && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-elevated max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Processing Details — {detailScript.studentName}
              </h3>
              <button type="button" onClick={() => setDetailScript(null)} className="text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div><strong>Enrollment Number (10-digit):</strong> {detailScript.enrollmentNumber}</div>
              <div><strong>Roll Number:</strong> {detailScript.rollNumber}</div>
              <div><strong>Subject Code:</strong> {detailScript.subjectCode} ({detailScript.assignedTeacherName || 'Assigned Faculty'})</div>
              <div><strong>Subject Verification:</strong> {detailScript.subjectVerified ? `Verified by ${detailScript.verifiedByEmail}` : 'Pending Teacher Verification'}</div>
              <div><strong>Uploaded Document:</strong> {detailScript.uploadedFile}</div>
              <div><strong>Current Status:</strong> {detailScript.processingStatus}</div>
              <div><strong>Confidence Score:</strong> {detailScript.confidenceScore}%</div>
              <div><strong>Pages Detected:</strong> {detailScript.pages.length}</div>
            </div>
            <div className="flex justify-end gap-2">
              <Link to={`/evaluation/${detailScript.examId}/${detailScript.id}`} className="btn-primary text-xs">
                Open Answer Sheet
              </Link>
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
};
