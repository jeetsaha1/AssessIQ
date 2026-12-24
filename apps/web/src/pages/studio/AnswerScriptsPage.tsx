import React, { useState } from 'react';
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
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { SequencePipeline } from '../../components/SequencePipeline';
import { useAppState } from '../../context/AppStateContext';
import { sanitizeTextInput, validateUploadedFile } from '../../utils/security';

interface StagedScriptRow {
  id: string;
  studentName: string;
  rollNumber: string;
  fileName: string;
  status: 'Ready' | 'Duplicate Warning' | 'Needs Roll Number';
  previewNote: string;
}

const INITIAL_STAGED: StagedScriptRow[] = [
  { id: 'st-1', studentName: 'Aarav Deshmukh', rollNumber: '109', fileName: 'CS401_109_Aarav.pdf', status: 'Ready', previewNote: '3 pages • Clear scan' },
  { id: 'st-2', studentName: 'Nisha Kapoor', rollNumber: '110', fileName: 'CS401_110_Nisha.pdf', status: 'Ready', previewNote: '4 pages • Clear scan' },
  { id: 'st-3', studentName: 'Karan Malhotra', rollNumber: '111', fileName: 'CS401_110_Nisha.pdf', status: 'Duplicate Warning', previewNote: 'Duplicate file detected — verify or replace' },
];

export const AnswerScriptsPage: React.FC = () => {
  const navigate = useNavigate();
  const { examinations, addScripts, pushToast, logSecurityEvent } = useAppState();
  const [selectedExamId, setSelectedExamId] = useState(examinations[0].id);
  const [uploadMode, setUploadMode] = useState<'individual' | 'combined' | 'images'>('individual');
  const [rows, setRows] = useState<StagedScriptRow[]>(INITIAL_STAGED);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [previewRow, setPreviewRow] = useState<StagedScriptRow | null>(null);

  const selectedExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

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

    setUploadProgress(20);
    setTimeout(() => setUploadProgress(75), 250);
    setTimeout(() => {
      setUploadProgress(null);
      const added: StagedScriptRow[] = validFiles.map((file, i) => {
        const cleanName = sanitizeTextInput(file.name);
        const duplicate = rows.some((r) => r.fileName === cleanName);
        const nextRoll = String(112 + rows.length + i);
        return {
          id: `st-${Date.now()}-${i}`,
          studentName: `Student ${rows.length + i + 1}`,
          rollNumber: nextRoll,
          fileName: cleanName,
          status: duplicate ? 'Duplicate Warning' : 'Ready',
          previewNote: `${(file.size / 1024).toFixed(0)} KB • Validated cleanly`,
        };
      });
      setRows((prev) => [...prev, ...added]);
      pushToast({ type: 'success', title: `${validFiles.length} file(s) staged`, description: 'Verify student mapping below before evaluation.' });
    }, 550);
  };

  const updateRow = (id: string, patch: Partial<StagedScriptRow>) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const next = { ...r, ...patch };
        if (next.rollNumber.trim() === '') next.status = 'Needs Roll Number';
        else if (next.status === 'Needs Roll Number') next.status = 'Ready';
        return next;
      })
    );
  };

  const handleStartEvaluation = () => {
    const readyRows = rows.filter((r) => r.rollNumber.trim() !== '');
    addScripts(
      readyRows.map((r) => ({
        id: `stu-${r.id}`,
        examId: selectedExam.id,
        studentName: r.studentName,
        rollNumber: r.rollNumber,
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
            headerNote: `${selectedExam.subject} • Roll No: ${r.rollNumber} • ${r.studentName}`,
            handwrittenBlocks: [
              { id: 'b1', questionLabel: 'Ans 1)', lines: ['Handwritten response uploaded and currently being evaluated.'] },
            ],
          },
        ],
        annotations: [],
        deductions: [],
      }))
    );
    pushToast({
      type: 'success',
      title: 'Batch Evaluation Started',
      description: `${readyRows.length} answer scripts queued under ${selectedExam.mode}.`,
    });
    navigate('/evaluation-centre');
  };

  const duplicateCount = rows.filter((r) => r.status === 'Duplicate Warning').length;

  return (
    <WorkspaceLayout
      title="Step 5: Answer Copy"
      subtitle="Step 5 of 8 — Upload individual PDFs, image sheets, or combined class PDFs and map each answer copy to a student."
    >
      <SequencePipeline activeStep={5} />
      <div className="space-y-6">
        {/* Exam & Upload Mode Controls */}
        <div className="saas-card p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
          <div className="lg:col-span-5">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Examination</label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="input-field"
            >
              {examinations.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.mode})
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-7">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Upload Format</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'individual' as const, label: 'Individual / Multiple PDFs' },
                { key: 'images' as const, label: 'Image Answer Sheets' },
                { key: 'combined' as const, label: 'Combined Multi-Student PDF' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setUploadMode(m.key)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                    uploadMode === m.key
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Drag and Drop Area */}
        <label className="block saas-card border-2 border-dashed border-slate-300 hover:border-blue-500 p-8 text-center cursor-pointer transition-colors">
          <UploadCloud className="h-9 w-9 text-blue-600 mx-auto mb-2" />
          <div className="text-sm font-bold text-slate-900">
            {uploadMode === 'combined'
              ? 'Drop a combined multi-student PDF (auto-splits by cover page)'
              : uploadMode === 'images'
              ? 'Drop JPG / PNG handwritten answer sheet images'
              : 'Drop one or multiple student PDF answer scripts'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automatic roll-number detection, file validation, and duplicate detection included
          </p>
          <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={handleFileAdd} />
        </label>

        {uploadProgress !== null && (
          <div className="saas-card p-4 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <span>Uploading & validating files...</span>
              <span>{uploadProgress}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-blue-600 transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        {duplicateCount > 0 && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-center gap-3 text-xs text-amber-800">
            <AlertTriangle className="h-4.5 w-4.5 text-amber-600 shrink-0" />
            <span>
              <strong>Duplicate File Warning:</strong> {duplicateCount} row(s) share an identical filename. Replace or remove duplicate entries before starting evaluation.
            </span>
          </div>
        )}

        {/* Student Mapping Table */}
        <div className="saas-card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">Student Mapping Table ({rows.length} Scripts)</h2>
            <span className="text-xs text-slate-500">Edit names or roll numbers inline</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-3.5 font-semibold">Student Name</th>
                  <th className="p-3.5 font-semibold">Roll Number</th>
                  <th className="p-3.5 font-semibold">Uploaded File</th>
                  <th className="p-3.5 font-semibold">Status</th>
                  <th className="p-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="p-3">
                      <input
                        value={row.studentName}
                        onChange={(e) => updateRow(row.id, { studentName: e.target.value })}
                        className="input-field py-1.5 text-xs"
                      />
                    </td>
                    <td className="p-3 w-32">
                      <input
                        value={row.rollNumber}
                        onChange={(e) => updateRow(row.id, { rollNumber: e.target.value })}
                        className="input-field py-1.5 text-xs font-mono"
                      />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
                        <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                        <span>{row.fileName}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          row.status === 'Ready'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {row.status === 'Ready' ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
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
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Batch Summary & Start Evaluation */}
        <div className="saas-card p-6 bg-slate-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs flex-1">
            <div>
              <div className="text-slate-400">Selected Examination</div>
              <div className="font-semibold text-white mt-0.5 truncate">{selectedExam.name}</div>
            </div>
            <div>
              <div className="text-slate-400">Checking Mode</div>
              <div className="font-semibold text-blue-300 mt-0.5">{selectedExam.mode}</div>
            </div>
            <div>
              <div className="text-slate-400">Students Mapped</div>
              <div className="font-semibold text-white mt-0.5">{rows.length} Answer Scripts</div>
            </div>
            <div>
              <div className="text-slate-400">Marking Scheme</div>
              <div className="font-semibold text-emerald-400 mt-0.5">
                {selectedExam.markingSchemeApproved ? 'Approved' : 'Pending Approval'}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={rows.length === 0 || !selectedExam.markingSchemeApproved}
            onClick={handleStartEvaluation}
            className="btn-primary px-6 py-3 shrink-0"
          >
            <Play className="h-4 w-4" /> Proceed to 6. Answer Copy OCR
          </button>
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewRow && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-elevated max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Script Preview — {previewRow.fileName}</h3>
              <button type="button" onClick={() => setPreviewRow(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#FFFEF8] p-5 space-y-2">
              <div className="text-xs text-slate-500">
                Student: <strong>{previewRow.studentName}</strong> • Roll No: <strong>{previewRow.rollNumber}</strong>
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
