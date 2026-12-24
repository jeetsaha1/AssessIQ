import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Download,
  FileSpreadsheet,
  FileText,
  ArrowUpDown,
  Eye,
  ScanSearch,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { SequencePipeline } from '../../components/SequencePipeline';
import { useAppState } from '../../context/AppStateContext';
import { escapeCsvCell } from '../../utils/security';

const calcGrade = (pct: number) => {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  return 'D';
};

export const ResultsPage: React.FC = () => {
  const { scripts, pushToast, logSecurityEvent } = useAppState();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const computedRows = useMemo(() => {
    return scripts
      .map((s) => {
        const qValues = Object.values(s.questionMarks);
        const aiTotal = qValues.reduce((a, b) => a + b.ai, 0);
        const finalTotal = qValues.reduce((a, b) => a + b.final, 0);
        const maxTotal = qValues.reduce((a, b) => a + b.max, 0);
        const pct = maxTotal > 0 ? Math.round((finalTotal / maxTotal) * 1000) / 10 : 0;
        return {
          ...s,
          aiTotal,
          finalTotal,
          maxTotal,
          pct,
          grade: calcGrade(pct),
        };
      })
      .filter((r) => {
        const qMatch =
          r.studentName.toLowerCase().includes(query.toLowerCase()) ||
          r.rollNumber.includes(query) ||
          r.enrollmentNumber.includes(query) ||
          r.subjectCode.toLowerCase().includes(query.toLowerCase());
        const sMatch = statusFilter === 'ALL' || r.teacherEvaluationStatus === statusFilter;
        const cMatch = subjectFilter === 'ALL' || r.subjectCode === subjectFilter;
        return qMatch && sMatch && cMatch;
      })
      .sort((a, b) => (sortAsc ? a.finalTotal - b.finalTotal : b.finalTotal - a.finalTotal));
  }, [scripts, query, statusFilter, subjectFilter, sortAsc]);

  const subjectCodes = useMemo(
    () => ['ALL', ...Array.from(new Set(scripts.map((s) => s.subjectCode).filter(Boolean)))],
    [scripts]
  );

  const totalPages = Math.max(1, Math.ceil(computedRows.length / pageSize));
  const pagedRows = computedRows.slice((page - 1) * pageSize, page * pageSize);

  const triggerDownload = (filename: string, body: string, title: string) => {
    const blob = new Blob([body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title, description: `Downloaded ${filename}` });
  };

  const handleExportCsv = () => {
    const header =
      'Serial,Student Name,Enrollment Number,Roll Number,Subject Code,Q1,Q2,Q3,Total Marks,Max Marks,Percentage,Grade,Status\n';
    const body = computedRows
      .map((r, i) =>
        [
          i + 1,
          escapeCsvCell(r.studentName),
          escapeCsvCell(r.enrollmentNumber),
          escapeCsvCell(r.rollNumber),
          escapeCsvCell(r.subjectCode),
          r.questionMarks.Q1?.final ?? 0,
          r.questionMarks.Q2?.final ?? 0,
          r.questionMarks.Q3?.final ?? 0,
          r.finalTotal,
          r.maxTotal,
          `${r.pct}%`,
          escapeCsvCell(r.grade),
          escapeCsvCell(r.teacherEvaluationStatus),
        ].join(',')
      )
      .join('\n');
    logSecurityEvent({
      event: 'Formula-safe CSV exported',
      channel: 'Workspace',
      status: 'Verified',
      detail: `Exported ${computedRows.length} student records with formula escaping`,
    });
    triggerDownload('CS401_Consolidated_Results.csv', header + body, 'Consolidated CSV Exported');
  };

  const handleExportAiComparison = () => {
    const header = 'Roll Number,Student Name,AI Proposed Total,Teacher Approved Total,Difference,Status\n';
    const body = computedRows
      .map((r) =>
        [
          escapeCsvCell(r.rollNumber),
          escapeCsvCell(r.studentName),
          r.aiTotal,
          r.finalTotal,
          (r.finalTotal - r.aiTotal).toFixed(1),
          escapeCsvCell(r.teacherEvaluationStatus),
        ].join(',')
      )
      .join('\n');
    logSecurityEvent({
      event: 'AI vs Teacher audit CSV exported',
      channel: 'Workspace',
      status: 'Verified',
      detail: `Exported audit comparison for ${computedRows.length} scripts`,
    });
    triggerDownload('CS401_AI_vs_Teacher_Audit.csv', header + body, 'AI vs Teacher Modification Exported');
  };

  return (
    <WorkspaceLayout
      title="Step 8: CSV Generation"
      subtitle="Step 8 of 8 — Generate and download consolidated CSV marks sheets alongside Excel and PDF reports."
      actions={
        <>
          <button type="button" onClick={handleExportCsv} className="btn-primary text-xs">
            <FileSpreadsheet className="h-3.5 w-3.5" /> Generate & Export CSV
          </button>
          <button
            type="button"
            onClick={() =>
              triggerDownload(
                'CS401_Results_Workbook.csv',
                'Student,EnrollmentNumber,Roll,SubjectCode,FinalTotal,Percentage,Grade\n' +
                  computedRows
                    .map(
                      (r) =>
                        `"${r.studentName}",${r.enrollmentNumber},${r.rollNumber},${r.subjectCode},${r.finalTotal},${r.pct}%,${r.grade}`
                    )
                    .join('\n'),
                'Excel Workbook Ready'
              )
            }
            className="btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5 text-blue-600" /> Excel Workbook
          </button>
          <button
            type="button"
            onClick={() =>
              pushToast({
                type: 'success',
                title: 'Consolidated PDF Report Generated',
                description: 'All approved student scores compiled for print/archive.',
              })
            }
            className="btn-secondary text-xs"
          >
            <FileText className="h-3.5 w-3.5" /> Consolidated PDF
          </button>
        </>
      }
    >
      <SequencePipeline activeStep={8} />
      {/* Search & Filter */}
      <div className="saas-card p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, 10-digit enrollment no, roll no, or subject code..."
            className="input-field pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => {
              setSubjectFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto py-1.5 text-xs font-mono"
          >
            {subjectCodes.map((code) => (
              <option key={code} value={code}>
                {code === 'ALL' ? 'All Subject Codes' : `Subject: ${code}`}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field w-auto py-1.5 text-xs"
          >
            <option value="ALL">All Evaluation Statuses</option>
            <option value="Approved">Approved</option>
            <option value="Pending Approval">Pending Approval</option>
            <option value="Further Review Requested">Further Review Requested</option>
          </select>
          <button type="button" onClick={handleExportAiComparison} className="btn-secondary py-1.5 px-3 text-xs">
            Export AI vs Teacher Marks
          </button>
        </div>
      </div>

      {/* Results Table */}
      <div className="saas-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 dark:bg-[#0D142B] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3.5 font-semibold">S.No</th>
                <th className="p-3.5 font-semibold">Student Name</th>
                <th className="p-3.5 font-semibold">Enrollment No (10-Digit)</th>
                <th className="p-3.5 font-semibold">Roll No</th>
                <th className="p-3.5 font-semibold">Subject Code</th>
                <th className="p-3.5 font-semibold">Q1</th>
                <th className="p-3.5 font-semibold">Q2</th>
                <th className="p-3.5 font-semibold">Q3</th>
                <th className="p-3.5 font-semibold">
                  <button
                    type="button"
                    onClick={() => setSortAsc((s) => !s)}
                    className="inline-flex items-center gap-1 font-semibold hover:text-blue-600 dark:hover:text-blue-400"
                  >
                    Total Marks <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>
                <th className="p-3.5 font-semibold">%</th>
                <th className="p-3.5 font-semibold">Grade</th>
                <th className="p-3.5 font-semibold">Status</th>
                <th className="p-3.5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {pagedRows.map((row, idx) => (
                <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-[#162040]/50">
                  <td className="p-3.5 text-slate-500 dark:text-slate-400">{(page - 1) * pageSize + idx + 1}</td>
                  <td className="p-3.5 font-bold text-slate-900 dark:text-white">{row.studentName}</td>
                  <td className="p-3.5 font-mono text-xs font-semibold text-blue-700 dark:text-blue-300">
                    {row.enrollmentNumber}
                  </td>
                  <td className="p-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">{row.rollNumber}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-[#162040] font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {row.subjectCode}
                    </span>
                  </td>
                  <td className="p-3.5">{row.questionMarks.Q1?.final ?? 0}</td>
                  <td className="p-3.5">{row.questionMarks.Q2?.final ?? 0}</td>
                  <td className="p-3.5">{row.questionMarks.Q3?.final ?? 0}</td>
                  <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                    {row.finalTotal.toFixed(1)} / {row.maxTotal}
                    {row.finalTotal !== row.aiTotal && (
                      <span className="ml-1 text-[10px] text-blue-600 dark:text-blue-400 font-normal">(AI: {row.aiTotal})</span>
                    )}
                  </td>
                  <td className="p-3.5">{row.pct}%</td>
                  <td className="p-3.5 font-bold text-indigo-600 dark:text-indigo-400">{row.grade}</td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        row.teacherEvaluationStatus === 'Approved'
                          ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      {row.teacherEvaluationStatus}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-1.5 whitespace-nowrap">
                    <Link to={`/results/${row.id}`} className="btn-secondary py-1 px-2.5 text-xs">
                      <Eye className="h-3.5 w-3.5" /> Report
                    </Link>
                    <Link to={`/evaluation/${row.examId}/${row.id}`} className="btn-secondary py-1 px-2.5 text-xs">
                      <ScanSearch className="h-3.5 w-3.5" /> Script
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, computedRows.length)} of {computedRows.length} students
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="btn-secondary py-1 px-2 text-xs"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 font-semibold">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary py-1 px-2 text-xs"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
};
