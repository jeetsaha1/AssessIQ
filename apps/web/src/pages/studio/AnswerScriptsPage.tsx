import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  AlertTriangle,
  Eye,
  Trash2,
  Play,
  CheckCircle2,
  X,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { SequencePipeline } from '../../components/SequencePipeline';
import { useAppState } from '../../context/AppStateContext';
import { sanitizeTextInput, validateUploadedFile } from '../../utils/security';

interface StagedScriptRow {
  id: string;
  studentName: string;
  enrollmentNumber: string;
  rollNumber: string;
  subjectCode: string;
  fileName: string;
  status: 'Ready' | 'Duplicate Warning' | 'Needs Enrollment No (10 digits)' | 'Needs Roll Number';
  previewNote: string;
}

const isValidEnrollment = (val: string) => /^\d{10}$/.test(val.trim());

const INITIAL_STAGED: StagedScriptRow[] = [
  {
    id: 'st-1',
    studentName: 'Aarav Deshmukh',
    enrollmentNumber: '2026041009',
    rollNumber: '109',
    subjectCode: 'CS401',
    fileName: 'CS401_2026041009_Aarav.pdf',
    status: 'Ready',
    previewNote: '3 pages • Clear scan',
  },
  {
    id: 'st-2',
    studentName: 'Nisha Kapoor',
    enrollmentNumber: '2026041010',
    rollNumber: '110',
    subjectCode: 'MA302',
    fileName: 'MA302_2026041010_Nisha.pdf',
    status: 'Ready',
    previewNote: '4 pages • Clear scan',
  },
  {
    id: 'st-3',
    studentName: 'Karan Malhotra',
    enrollmentNumber: '2026041011',
    rollNumber: '111',
    subjectCode: 'PH201',
    fileName: 'PH201_2026041011_Karan.pdf',
    status: 'Ready',
    previewNote: '2 pages • Clear scan',
  },
];

export const AnswerScriptsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    teacher,
    users,
    examinations,
    addScripts,
    saveScriptsBatchToDb,
    pushToast,
    logSecurityEvent,
  } = useAppState();
  const [selectedExamId, setSelectedExamId] = useState(examinations[0].id);
  const [uploadMode, setUploadMode] = useState<'individual' | 'combined' | 'images'>('individual');
  const [rows, setRows] = useState<StagedScriptRow[]>(INITIAL_STAGED);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewRow, setPreviewRow] = useState<StagedScriptRow | null>(null);
  const [savingBatch, setSavingBatch] = useState(false);

  const selectedExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  const teacherSubjectDirectory = useMemo(
    () =>
      users
        .filter((u) => Boolean(u.subjectCode))
        .map((u) => ({
          code: String(u.subjectCode).toUpperCase(),
          subjectName: u.subjectName || u.department,
          teacherName: u.name,
          teacherEmail: u.email,
        })),
    [users]
  );

  const detectSubjectCodeFromFilename = (fileName: string): string => {
    const upper = fileName.toUpperCase();
    for (const entry of teacherSubjectDirectory) {
      if (upper.includes(entry.code)) return entry.code;
    }
    const tokenMatch = upper.match(/\b([A-Z]{2,5}\d{2,4})\b/);
    if (tokenMatch) return tokenMatch[1];
    return selectedExam.subjectCode || teacher.subjectCode || 'CS401';
  };

  const detectEnrollmentFromFilename = (fileName: string, fallbackIndex: number): string => {
    const match = fileName.match(/\b(\d{10})\b/);
    if (match) return match[1];
    return String(2026041012 + fallbackIndex);
  };

  const resolveRowStatus = (
    row: Pick<StagedScriptRow, 'enrollmentNumber' | 'rollNumber' | 'fileName'>,
    allRows: StagedScriptRow[],
    ignoreId?: string
  ): StagedScriptRow['status'] => {
    if (!isValidEnrollment(row.enrollmentNumber)) return 'Needs Enrollment No (10 digits)';
    if (row.rollNumber.trim() === '') return 'Needs Roll Number';
    const hasDup = allRows.some((r) => r.id !== ignoreId && r.fileName === row.fileName);
    return hasDup ? 'Duplicate Warning' : 'Ready';
  };

  const handleFileAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((file) => {
      const check = validateUploadedFile(file);
      if (!check.valid) {
        logSecurityEvent({
          event: 'Blocked invalid file upload',
          channel: 'Web Firewall',
          status: 'Blocked',
          detail: check.error || file.name,
        });
        pushToast({ type: 'error', title: 'Upload Blocked by Security Guard', description: check.error });
        return false;
      }
      return true;
    });

    if (validFiles.length === 0) return;

    setUploadProgress(25);
    setTimeout(() => setUploadProgress(80), 250);
    setTimeout(() => {
      setUploadProgress(null);
      const added: StagedScriptRow[] = validFiles.map((file, i) => {
        const cleanName = sanitizeTextInput(file.name);
        const enrollmentNumber = detectEnrollmentFromFilename(cleanName, rows.length + i);
        const subjectCode = detectSubjectCodeFromFilename(cleanName);
        const nextRoll = String(112 + rows.length + i);
        const duplicate = rows.some((r) => r.fileName === cleanName);
        return {
          id: `st-${Date.now()}-${i}`,
          studentName: `Student ${rows.length + i + 1}`,
          enrollmentNumber,
          rollNumber: nextRoll,
          subjectCode,
          fileName: cleanName,
          status: duplicate ? 'Duplicate Warning' : isValidEnrollment(enrollmentNumber) ? 'Ready' : 'Needs Enrollment No (10 digits)',
          previewNote: `${(file.size / 1024).toFixed(0)} KB • Separated to ${subjectCode}`,
        };
      });
      setRows((prev) => [...prev, ...added]);
      pushToast({
        type: 'success',
        title: `${validFiles.length} answer copy file(s) staged`,
        description: 'Auto-separated by Subject Code. Verify 10-digit enrollment numbers before OCR.',
      });
    }, 550);
  };

  const updateRow = (id: string, patch: Partial<StagedScriptRow>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        next.status = resolveRowStatus(next, prev, r.id);
        return next;
      })
    );
  };

  const invalidEnrollmentCount = rows.filter((r) => !isValidEnrollment(r.enrollmentNumber)).length;
  const duplicateCount = rows.filter((r) => r.status === 'Duplicate Warning').length;

  // Group staged answer copies by Subject Code -> Assigned Teacher
  const separatedBySubject = useMemo(() => {
    const groups = new Map<
      string,
      { code: string; subjectName: string; teacherName: string; teacherEmail: string; count: number }
    >();
    for (const row of rows) {
      const code = (row.subjectCode || 'GENERAL').trim().toUpperCase();
      const owner = teacherSubjectDirectory.find((t) => t.code === code);
      const existing = groups.get(code);
      if (existing) {
        existing.count += 1;
      } else {
        groups.set(code, {
          code,
          subjectName: owner?.subjectName || selectedExam.subject,
          teacherName: owner?.teacherName || 'Unassigned Subject Teacher',
          teacherEmail: owner?.teacherEmail || '',
          count: 1,
        });
      }
    }
    return Array.from(groups.values());
  }, [rows, teacherSubjectDirectory, selectedExam.subject]);

  const handleStartEvaluation = async () => {
    if (invalidEnrollmentCount > 0) {
      pushToast({
        type: 'error',
        title: '10-Digit Enrollment Number Required',
        description: `${invalidEnrollmentCount} student row(s) do not have a valid 10-digit enrollment number.`,
      });
      return;
    }

    const readyRows = rows.filter((r) => r.rollNumber.trim() !== '' && isValidEnrollment(r.enrollmentNumber));
    setSavingBatch(true);

    const dbSave = await saveScriptsBatchToDb(
      readyRows.map((r) => {
        const owner = teacherSubjectDirectory.find((t) => t.code === r.subjectCode.toUpperCase());
        return {
          examKey: selectedExam.id,
          examName: selectedExam.name,
          studentName: r.studentName,
          rollNumber: r.rollNumber,
          enrollmentNumber: r.enrollmentNumber.trim(),
          subjectCode: r.subjectCode.trim().toUpperCase(),
          subjectName: owner?.subjectName || selectedExam.subject,
          fileName: r.fileName,
        };
      })
    );

    setSavingBatch(false);
    if (!dbSave.ok) {
      pushToast({
        type: 'error',
        title: 'Could Not Save Student Copies',
        description: dbSave.error || 'Please verify all 10-digit enrollment numbers and subject codes.',
      });
      return;
    }

    addScripts(
      readyRows.map((r) => {
        const code = r.subjectCode.trim().toUpperCase();
        const owner =
          dbSave.assignedByCode?.[code] ||
          teacherSubjectDirectory.find((t) => t.code === code);
        return {
          id: `stu-${r.id}`,
          examId: selectedExam.id,
          studentName: r.studentName,
          rollNumber: r.rollNumber,
          enrollmentNumber: r.enrollmentNumber.trim(),
          subjectCode: code,
          subjectName:
            teacherSubjectDirectory.find((t) => t.code === code)?.subjectName || selectedExam.subject,
          assignedTeacherEmail: owner && 'email' in owner ? owner.email : owner?.teacherEmail || '',
          assignedTeacherName: owner && 'name' in owner ? owner.name : owner?.teacherName || '',
          subjectVerified: false,
          uploadedFile: r.fileName,
          processingStatus: 'Processing',
          progress: 25,
          confidenceScore: 89,
          teacherEvaluationStatus: 'Pending Approval',
          questionMarks: {
            Q1: { max: 5, ai: 0, final: 0 },
            Q2: { max: 5, ai: 0, final: 0 },
            Q3: { max: 10, ai: 0, final: 0 },
          },
          pages: [
            {
              pageNumber: 1,
              headerNote: `${code} • Enrollment: ${r.enrollmentNumber} • Roll No: ${r.rollNumber} • ${r.studentName}`,
              handwrittenBlocks: [
                {
                  id: 'b1',
                  questionLabel: 'Ans 1)',
                  lines: ['Handwritten response uploaded and currently being processed via Answer Copy OCR.'],
                },
              ],
            },
          ],
          annotations: [],
          deductions: [],
        };
      })
    );

    pushToast({
      type: 'success',
      title: 'Saved to Database & Queued for OCR',
      description: `${readyRows.length} answer copies separated across ${separatedBySubject.length} subject code(s) with 10-digit enrollment IDs stored.`,
    });
    navigate('/evaluation-centre');
  };

  return (
    <WorkspaceLayout
      title="Step 5: Answer Copy"
      subtitle="Step 5 of 8 — Upload student answer copies, enter 10-digit student enrollment numbers, and separate multi-subject exams by unique Teacher Subject Code."
    >
      <SequencePipeline activeStep={5} />
      <div className="space-y-6">
        {/* Exam & Upload Mode Controls */}
        <div className="saas-card p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Target Examination</label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="input-field"
            >
              {examinations.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.subjectCode} • {ex.mode})
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-7">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Upload Format</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'individual' as const, label: 'Individual / Multiple PDFs' },
                { key: 'images' as const, label: 'Image Answer Sheets' },
                { key: 'combined' as const, label: 'Combined Multi-Subject PDF' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setUploadMode(m.key)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                    uploadMode === m.key
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111933] text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Drag and Drop Area */}
        <label className="block saas-card border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 p-8 text-center cursor-pointer transition-colors">
          <UploadCloud className="h-9 w-9 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            {uploadMode === 'combined'
              ? 'Drop a multi-subject exam batch PDF (auto-separated by Subject Code)'
              : uploadMode === 'images'
              ? 'Drop JPG / PNG handwritten answer copy images'
              : 'Drop one or multiple student PDF answer copies'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Auto-detects 10-digit enrollment numbers &amp; teacher subject codes from filenames (e.g. CS401_2026041009.pdf)
          </p>
          <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleFileAdd} />
        </label>

        {uploadProgress !== null && (
          <div className="saas-card p-4 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span>Uploading &amp; separating by Subject Code...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {(duplicateCount > 0 || invalidEnrollmentCount > 0) && (
          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-4 flex items-center gap-3 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle className="h-4.5 w-4.5 text-amber-600 shrink-0" />
            <span>
              {invalidEnrollmentCount > 0
                ? `${invalidEnrollmentCount} row(s) require a valid 10-digit student Enrollment Number before storing in the database.`
                : `Duplicate File Warning: ${duplicateCount} row(s) share an identical filename.`}
            </span>
          </div>
        )}

        {/* Automatic Multi-Subject Separation by Teacher Subject Code */}
        <div className="saas-card p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              Separated by Teacher Unique Subject Code ({separatedBySubject.length} Subject Group(s))
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Each subject batch is routed only to the faculty owning that unique subject code
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {separatedBySubject.map((grp) => (
              <div
                key={grp.code}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D142B] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono text-[11px] font-bold">
                      {grp.code}
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {grp.subjectName}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                    Assigned Teacher: <strong className="text-slate-700 dark:text-slate-200">{grp.teacherName}</strong>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold shrink-0">
                  {grp.count} {grp.count === 1 ? 'Copy' : 'Copies'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Student Mapping Table with 10-Digit Enrollment Number + Subject Code */}
        <div className="saas-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Student Identity &amp; Subject Mapping ({rows.length} Answer Copies)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              10-digit Enrollment No stored in MongoDB as primary student identity
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 dark:bg-[#0D142B] text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5 font-semibold">Student Name</th>
                  <th className="p-3.5 font-semibold">Enrollment No (10 Digits)</th>
                  <th className="p-3.5 font-semibold">Roll No</th>
                  <th className="p-3.5 font-semibold">Subject Code</th>
                  <th className="p-3.5 font-semibold">Uploaded Copy</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rows.map((row) => {
                  const enrollValid = isValidEnrollment(row.enrollmentNumber);
                  const owner = teacherSubjectDirectory.find(
                    (t) => t.code === row.subjectCode.trim().toUpperCase()
                  );
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-[#162040]/40">
                      <td className="p-3 min-w-[160px]">
                        <input
                          value={row.studentName}
                          onChange={(e) => updateRow(row.id, { studentName: e.target.value })}
                          className="input-field py-1.5 text-xs"
                        />
                      </td>
                      <td className="p-3 min-w-[155px]">
                        <input
                          value={row.enrollmentNumber}
                          inputMode="numeric"
                          maxLength={10}
                          placeholder="10-digit ID"
                          onChange={(e) =>
                            updateRow(row.id, { enrollmentNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })
                          }
                          className={`input-field py-1.5 text-xs font-mono ${
                            !enrollValid ? 'border-red-500 focus:border-red-500' : ''
                          }`}
                        />
                        <div className={`text-[10px] mt-0.5 ${enrollValid ? 'text-emerald-600' : 'text-red-500'}`}>
                          {row.enrollmentNumber.length}/10 digits
                        </div>
                      </td>
                      <td className="p-3 w-24">
                        <input
                          value={row.rollNumber}
                          onChange={(e) => updateRow(row.id, { rollNumber: e.target.value })}
                          className="input-field py-1.5 text-xs font-mono"
                        />
                      </td>
                      <td className="p-3 min-w-[150px]">
                        <input
                          list="teacher-subject-codes"
                          value={row.subjectCode}
                          onChange={(e) => updateRow(row.id, { subjectCode: e.target.value.toUpperCase() })}
                          className="input-field py-1.5 text-xs font-mono uppercase"
                        />
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {owner ? owner.teacherName : 'Assign teacher code'}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-200">
                          <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                          <span className="truncate max-w-[180px]">{row.fileName}</span>
                        </div>
                      </td>
                      <td className="p-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            row.status === 'Ready'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          }`}
                        >
                          {row.status === 'Ready' ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {row.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setPreviewRow(row)}
                          className="btn-secondary py-1 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                          className="btn-secondary py-1 px-2.5 text-xs text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <datalist id="teacher-subject-codes">
            {teacherSubjectDirectory.map((t) => (
              <option key={t.code} value={t.code}>
                {t.code} — {t.teacherName} ({t.subjectName})
              </option>
            ))}
          </datalist>
        </div>

        {/* Batch Summary & Proceed to Answer Copy OCR */}
        <div className="saas-card p-6 bg-slate-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs flex-1">
            <div>
              <div className="text-slate-400">Selected Examination</div>
              <div className="font-semibold text-white mt-0.5 truncate">{selectedExam.name}</div>
            </div>
            <div>
              <div className="text-slate-400">Subject Groups</div>
              <div className="font-semibold text-blue-300 mt-0.5">
                {separatedBySubject.map((g) => g.code).join(', ')}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Student Identities Valid</div>
              <div className="font-semibold text-white mt-0.5">
                {rows.length - invalidEnrollmentCount} / {rows.length} (10-digit ID)
              </div>
            </div>
            <div>
              <div className="text-slate-400">Rubric Status</div>
              <div className="font-semibold text-emerald-400 mt-0.5">
                {selectedExam.markingSchemeApproved ? 'Approved' : 'Pending Approval'}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={
              rows.length === 0 ||
              invalidEnrollmentCount > 0 ||
              !selectedExam.markingSchemeApproved ||
              savingBatch
            }
            onClick={handleStartEvaluation}
            className="btn-primary px-6 py-3 shrink-0"
          >
            {savingBatch ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {savingBatch ? 'Storing to Database...' : 'Proceed to 6. Answer Copy OCR'}
          </button>
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111933] rounded-xl border border-slate-200 dark:border-slate-700 shadow-elevated max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Answer Copy Preview — {previewRow.fileName}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewRow(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#FFFEF8] p-5 space-y-2 text-slate-900">
              <div className="text-xs text-slate-600">
                Student: <strong>{previewRow.studentName}</strong> • Enrollment No:{' '}
                <strong className="font-mono">{previewRow.enrollmentNumber}</strong> • Roll No:{' '}
                <strong>{previewRow.rollNumber}</strong> • Subject: <strong>{previewRow.subjectCode}</strong>
              </div>
              <p className="font-handwriting text-xl text-slate-800">
                Ans 1) Sample preview of handwritten answer sheet scan ({previewRow.previewNote}).
              </p>
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => setPreviewRow(null)} className="btn-primary text-xs">
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </WorkspaceLayout>
  );
};
