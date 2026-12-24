import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Edit3,
  XCircle,
  AlertTriangle,
  MapPin,
  ArrowLeft,
  MessageSquare,
  FileCheck2,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { SequencePipeline } from '../../components/SequencePipeline';
import { useAppState } from '../../context/AppStateContext';
import type { DeductionItem, HighlightColor } from '../../types/domain';

const COLOR_STYLES: Record<HighlightColor, { box: string; pill: string; label: string }> = {
  red: {
    box: 'border-red-600 bg-red-500/15 hover:bg-red-500/25',
    pill: 'bg-red-600 text-white',
    label: 'Factual Error',
  },
  yellow: {
    box: 'border-amber-500 bg-amber-300/25 hover:bg-amber-300/35',
    pill: 'bg-amber-500 text-white',
    label: 'Incomplete / Missing',
  },
  orange: {
    box: 'border-orange-500 bg-orange-400/20 hover:bg-orange-400/30',
    pill: 'bg-orange-500 text-white',
    label: 'Calculation Error',
  },
  green: {
    box: 'border-emerald-600 bg-emerald-400/15 hover:bg-emerald-400/25',
    pill: 'bg-emerald-600 text-white',
    label: 'Correct Concept',
  },
};

export const VisualEvaluationPage: React.FC = () => {
  const { examId, studentId } = useParams();
  const { examinations, scripts, updateScript, verifyScriptSubject, pushToast } = useAppState();

  const script = scripts.find((s) => s.id === studentId) || scripts[0];
  const exam = examinations.find((e) => e.id === (examId || script.examId)) || examinations[0];

  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedDeductionId, setSelectedDeductionId] = useState<string>(
    script.deductions[1]?.id || script.deductions[0]?.id || ''
  );
  const [questionFilter, setQuestionFilter] = useState<string>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  const pageData = script.pages.find((p) => p.pageNumber === currentPage) || script.pages[0];
  const pageAnnotations = script.annotations.filter((a) => a.page === currentPage);

  const visibleDeductions = useMemo(
    () =>
      script.deductions.filter((d) =>
        questionFilter === 'ALL' ? true : d.questionNumber === questionFilter
      ),
    [script.deductions, questionFilter]
  );

  const totals = useMemo(() => {
    const entries = Object.values(script.questionMarks);
    return {
      max: entries.reduce((a, b) => a + b.max, 0),
      ai: entries.reduce((a, b) => a + b.ai, 0),
      final: entries.reduce((a, b) => a + b.final, 0),
    };
  }, [script.questionMarks]);

  const handleSelectAnnotation = (annotationId: string) => {
    const match = script.deductions.find((d) => d.annotationId === annotationId);
    if (match) {
      setQuestionFilter('ALL');
      setSelectedDeductionId(match.id);
      const el = document.getElementById(`deduction-${match.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleSelectDeductionCard = (ded: DeductionItem) => {
    setSelectedDeductionId(ded.id);
    if (ded.pageReference && ded.pageReference !== currentPage) {
      setCurrentPage(ded.pageReference);
    }
  };

  const applyDeductionAction = (
    dedId: string,
    action: 'accepted' | 'rejected' | 'edited',
    newMark?: number
  ) => {
    updateScript(script.id, (prev) => {
      const nextDeductions = prev.deductions.map((d) => {
        if (d.id !== dedId) return d;
        if (action === 'accepted') {
          return { ...d, teacherAction: 'accepted' as const };
        }
        if (action === 'rejected') {
          const restored = d.maxMarks;
          return {
            ...d,
            teacherAction: 'rejected' as const,
            teacherApprovedMarks: restored,
            marksDeducted: 0,
            modifiedHistory: `AI proposed ${d.aiProposedMarks} -> Teacher rejected deduction (${restored})`,
          };
        }
        const bounded = Math.min(d.maxMarks, Math.max(0, newMark ?? d.teacherApprovedMarks));
        return {
          ...d,
          teacherAction: 'edited' as const,
          teacherApprovedMarks: bounded,
          marksDeducted: Number((d.maxMarks - bounded).toFixed(1)),
          modifiedHistory: `AI proposed ${d.aiProposedMarks} -> Teacher updated to ${bounded}`,
        };
      });

      // Recalculate question final marks cleanly
      const updatedQuestionMarks = { ...prev.questionMarks };
      const changed = nextDeductions.find((d) => d.id === dedId);
      if (changed && updatedQuestionMarks[changed.questionNumber]) {
        updatedQuestionMarks[changed.questionNumber] = {
          ...updatedQuestionMarks[changed.questionNumber],
          final: changed.teacherApprovedMarks,
        };
      }

      return {
        ...prev,
        deductions: nextDeductions,
        questionMarks: updatedQuestionMarks,
      };
    });

    setEditingId(null);
    pushToast({
      type: 'success',
      title:
        action === 'accepted'
          ? 'Deduction accepted'
          : action === 'rejected'
          ? 'Deduction rejected — marks restored'
          : 'Marks updated & recorded',
    });
  };

  const handleCommentChange = (dedId: string, comment: string) => {
    updateScript(script.id, (prev) => ({
      ...prev,
      deductions: prev.deductions.map((d) => (d.id === dedId ? { ...d, teacherComment: comment } : d)),
    }));
  };

  const handleApproveEvaluation = () => {
    updateScript(script.id, (prev) => ({
      ...prev,
      processingStatus: 'Approved',
      teacherEvaluationStatus: 'Approved',
    }));
    pushToast({
      type: 'success',
      title: 'Evaluation Approved',
      description: `${script.studentName} (Roll ${script.rollNumber}) final total: ${totals.final} / ${totals.max}`,
    });
  };

  const handleRequestFurtherReview = () => {
    updateScript(script.id, (prev) => ({
      ...prev,
      processingStatus: 'Verification Required',
      teacherEvaluationStatus: 'Further Review Requested',
    }));
    pushToast({
      type: 'warning',
      title: 'Flagged for Further Review',
      description: 'Added to your Review Pending queue.',
    });
  };

  const selectedCard = script.deductions.find((d) => d.id === selectedDeductionId);

  return (
    <WorkspaceLayout
      title="Step 7: Ans Copy Evaluation"
      subtitle={`${exam.name} • ${exam.subject} • Checking Mode: ${exam.mode}`}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/evaluation-centre" className="btn-secondary text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> 6. Answer Copy OCR
          </Link>
          <button type="button" onClick={handleRequestFurtherReview} className="btn-secondary text-xs text-amber-700">
            <RotateCcw className="h-3.5 w-3.5" /> Request Further Review
          </button>
          <button type="button" onClick={handleApproveEvaluation} className="btn-primary text-xs">
            <FileCheck2 className="h-3.5 w-3.5" /> Approve Evaluation
          </button>
          <Link to="/results" className="btn-secondary text-xs">
            8. CSV Generation →
          </Link>
        </div>
      }
    >
      <SequencePipeline activeStep={7} />
      {/* Student & Score Summary Header Strip */}
      <div className="saas-card p-4 mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Student: </span>
            <strong className="text-slate-900 dark:text-white text-sm">{script.studentName}</strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Enrollment No: </span>
            <strong className="font-mono text-blue-700 dark:text-blue-300">{script.enrollmentNumber}</strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Roll Number: </span>
            <strong className="font-mono text-slate-900 dark:text-white">{script.rollNumber}</strong>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Subject Code: </span>
            <span className="px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono font-semibold">
              {script.subjectCode}
            </span>
          </div>
          <div>
            {script.subjectVerified ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
                <ShieldCheck className="h-3 w-3" /> Subject Verified
              </span>
            ) : (
              <button
                type="button"
                onClick={() => void verifyScriptSubject(script.id)}
                className="px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 font-semibold hover:bg-amber-100"
              >
                Verify Subject ({script.subjectCode})
              </button>
            )}
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Mode: </span>
            <span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold">{exam.mode}</span>
          </div>
          <div>
            <span className="text-slate-500 dark:text-slate-400">Status: </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-semibold ${
                script.teacherEvaluationStatus === 'Approved'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : script.teacherEvaluationStatus === 'Further Review Requested'
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                  : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
              }`}
            >
              {script.teacherEvaluationStatus}
            </span>
          </div>
        </div>

        {/* Distinct AI-Proposed vs Teacher-Approved Marks */}
        <div className="flex items-center gap-4 text-xs">
          <div className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-[#0D142B] text-slate-700 dark:text-slate-300">
            AI-Proposed Marks: <strong>{totals.ai.toFixed(1)} / {totals.max}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
            Teacher Final Marks: <strong>{totals.final.toFixed(1)} / {totals.max}</strong>
          </div>
        </div>
      </div>

      {/* Main Synchronized Two-Panel Workspace */}
      <div className={`grid grid-cols-1 ${isFullscreen ? 'lg:grid-cols-12' : 'lg:grid-cols-12'} gap-5 items-start`}>
        {/* LEFT PANEL: ORIGINAL ANSWER SCRIPT VIEWER */}
        <div className={`${isFullscreen ? 'lg:col-span-8' : 'lg:col-span-7'} saas-card overflow-hidden`}>
          {/* Viewer Toolbar */}
          <div className="px-4 py-3 bg-[#0B132B] text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold">Original Answer Script</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-300">{script.uploadedFile}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
                title="Previous Page"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs font-mono">
                Page {currentPage} / {script.pages.length}
              </span>
              <button
                type="button"
                disabled={currentPage >= script.pages.length}
                onClick={() => setCurrentPage((p) => Math.min(script.pages.length, p + 1))}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
                title="Next Page"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>

              <span className="mx-1 text-slate-600">|</span>

              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(75, z - 10))}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700"
                title="Zoom Out"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-1.5 text-xs font-mono">{zoom}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(130, z + 10))}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700"
                title="Zoom In"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom(100)}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px]"
              >
                Fit
              </button>
              <button
                type="button"
                onClick={() => setIsFullscreen((f) => !f)}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700"
                title="Toggle Fullscreen Width"
              >
                {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Highlight Colour Legend */}
          <div className="px-4 py-2 bg-slate-50 dark:bg-[#0D142B] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-red-600" /> Red: Incorrect / Factual Error</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Yellow: Incomplete / Missing</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-orange-500" /> Orange: Calculation Error</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Green: Correctly Evaluated</span>
          </div>

          {/* Scanned Sheet Canvas + Page Thumbnails */}
          <div className="p-4 bg-slate-100 dark:bg-[#090F20] flex gap-4 overflow-x-auto">
            {/* Thumbnails Rail */}
            <div className="hidden sm:flex flex-col gap-2 w-20 shrink-0">
              {script.pages.map((pg) => (
                <button
                  key={pg.pageNumber}
                  type="button"
                  onClick={() => setCurrentPage(pg.pageNumber)}
                  className={`rounded-lg border-2 p-2 bg-white text-left transition-all ${
                    currentPage === pg.pageNumber ? 'border-blue-600 shadow-sm' : 'border-slate-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="h-14 bg-[#FFFEF8] border border-slate-200 rounded mb-1 p-1 space-y-1">
                    <div className="h-1 bg-slate-300 rounded w-3/4" />
                    <div className="h-1 bg-slate-300 rounded w-full" />
                    <div className="h-1 bg-red-300 rounded w-2/3" />
                  </div>
                  <div className="text-[10px] font-semibold text-center text-slate-700">Page {pg.pageNumber}</div>
                </button>
              ))}
            </div>

            {/* Simulated Original Handwritten Sheet */}
            <div className="flex-1 flex justify-center overflow-auto">
              <div
                className="paper-sheet relative w-full max-w-[650px] min-h-[560px] bg-[#FFFEF8] border border-slate-300 shadow-md rounded-sm p-6 sm:p-8 origin-top transition-transform"
                style={{
                  transform: `scale(${zoom / 100})`,
                  backgroundImage: 'repeating-linear-gradient(transparent, transparent 31px, #E2E8F0 32px)',
                }}
              >
                {/* Vertical Red Notebook Margin */}
                <div className="absolute top-0 bottom-0 left-12 w-px bg-rose-300/80 pointer-events-none" />

                {/* Header Note */}
                <div className="pl-8 pb-3 mb-4 border-b border-slate-300 flex items-center justify-between text-xs text-slate-500 font-medium">
                  <span>{pageData.headerNote}</span>
                  <span>Page {pageData.pageNumber}</span>
                </div>

                {/* Handwritten Answer Blocks */}
                <div className="pl-8 space-y-7 relative z-0">
                  {pageData.handwrittenBlocks.map((blk) => (
                    <div key={blk.id} className="space-y-1.5">
                      <div className="font-handwriting text-xl font-bold text-slate-900 underline decoration-slate-300">
                        {blk.questionLabel}
                      </div>
                      {blk.lines.map((line, i) => (
                        <p key={i} className="font-handwriting text-[22px] text-[#1E293B] leading-[32px]">
                          {line}
                        </p>
                      ))}
                      {blk.hasDiagram && (
                        <div className="mt-2 rounded border border-slate-400/70 bg-white/70 p-3 max-w-sm">
                          <svg viewBox="0 0 240 80" className="w-full h-16 text-slate-700" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <rect x="85" y="4" width="70" height="18" rx="3" />
                            <text x="92" y="16" fontSize="9" fill="currentColor" stroke="none">[38, 27, 43, 3]</text>
                            <line x1="110" y1="22" x2="65" y2="42" />
                            <line x1="130" y1="22" x2="175" y2="42" />
                            <rect x="30" y="42" width="60" height="18" rx="3" />
                            <text x="40" y="54" fontSize="9" fill="currentColor" stroke="none">[38, 27]</text>
                            <rect x="150" y="42" width="60" height="18" rx="3" />
                            <text x="163" y="54" fontSize="9" fill="currentColor" stroke="none">[43, 3]</text>
                          </svg>
                          <div className="text-[11px] font-sans text-slate-500 mt-1">{blk.diagramCaption}</div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Interactive Highlighted Overlays */}
                {pageAnnotations.map((ann) => {
                  const style = COLOR_STYLES[ann.color];
                  const isFocused = selectedCard?.annotationId === ann.id;
                  return (
                    <button
                      key={ann.id}
                      type="button"
                      onClick={() => handleSelectAnnotation(ann.id)}
                      style={{
                        top: `${ann.box.top}%`,
                        left: `${ann.box.left}%`,
                        width: `${ann.box.width}%`,
                        height: `${ann.box.height}%`,
                      }}
                      className={`absolute rounded-md border-2 transition-all text-left group ${style.box} ${
                        isFocused ? 'ring-4 ring-blue-500/35 z-20' : 'z-10'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-br-md rounded-tl-sm text-[10px] font-bold shadow-sm ${style.pill}`}
                      >
                        {ann.questionNumber} • {style.label}
                        {ann.locationPrecision === 'approximate' && ' (Approximate Location)'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL: AI EVALUATION DETAILS */}
        <div className={`${isFullscreen ? 'lg:col-span-4' : 'lg:col-span-5'} space-y-4`}>
          {/* Question Marks & Filter Tabs */}
          <div className="saas-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Question-Wise Marks Breakdown</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">Click card to focus scan</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setQuestionFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                  questionFilter === 'ALL' ? 'bg-[#0B132B] dark:bg-blue-600 text-white' : 'bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-200'
                }`}
              >
                All ({script.deductions.length})
              </button>
              {Object.entries(script.questionMarks).map(([qNum, qm]) => (
                <button
                  key={qNum}
                  type="button"
                  onClick={() => setQuestionFilter(qNum)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    questionFilter === qNum ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-[#162040] text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {qNum}: {qm.final}/{qm.max}
                </button>
              ))}
            </div>
          </div>

          {/* Deduction Cards */}
          {visibleDeductions.length === 0 ? (
            <div className="saas-card p-8 text-center text-sm text-slate-500">
              No deductions recorded for this filter. All answers satisfied the marking scheme.
            </div>
          ) : (
            visibleDeductions.map((ded) => {
              const isSelected = selectedDeductionId === ded.id;
              const style = COLOR_STYLES[ded.highlightColor];

              return (
                <div
                  id={`deduction-${ded.id}`}
                  key={ded.id}
                  onClick={() => handleSelectDeductionCard(ded)}
                  className={`saas-card p-4 space-y-3 cursor-pointer transition-all ${
                    isSelected ? 'ring-2 ring-blue-600 border-blue-600' : 'hover:border-slate-300'
                  }`}
                >
                  {/* Card Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-xs font-bold">
                        {ded.questionNumber}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${style.pill}`}>
                        {ded.status}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {ded.confidenceLabel}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {ded.marksDeducted > 0 ? (
                        <span className="text-red-600 dark:text-red-400">-{ded.marksDeducted} mark(s)</span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">Full Marks</span>
                      )}
                    </div>
                  </div>

                  {/* Title & Marks Comparison */}
                  <div className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800 pb-2">
                    <span className="font-bold text-slate-900 dark:text-white">{ded.questionTitle}</span>
                    <span className="text-slate-600 dark:text-slate-400">
                      AI: <strong>{ded.aiProposedMarks}</strong> | Final:{' '}
                      <strong className="text-blue-600 dark:text-blue-400">{ded.teacherApprovedMarks}/{ded.maxMarks}</strong>
                    </span>
                  </div>

                  {/* Unlocated Warning or Approximate Badge */}
                  {ded.locationPrecision === 'unlocated' && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 flex items-center gap-2 text-xs text-amber-800">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>Review Required: Exact visual location could not be pinpointed on scan.</span>
                    </div>
                  )}
                  {ded.locationPrecision === 'approximate' && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 flex items-center gap-2 text-[11px] text-amber-800">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>Highlighted region on Page {ded.pageReference} is marked as Approximate.</span>
                    </div>
                  )}

                  {/* 8 Required Deduction Details */}
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">1. Error Identification: </span>
                      <span className="text-slate-700 dark:text-slate-300">{ded.errorIdentification}</span>
                    </div>
                    <div className="rounded-lg bg-slate-50 dark:bg-[#0D142B] border border-slate-200 dark:border-slate-800 p-2.5 font-mono text-[11px] text-slate-800 dark:text-slate-200">
                      <span className="font-sans font-semibold text-slate-500 dark:text-slate-400 block mb-0.5">
                        Student’s Answer Statement:
                      </span>
                      "{ded.studentStatement}"
                    </div>
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">AI Explanation: </span>
                      <span className="text-slate-700 dark:text-slate-300 leading-relaxed">{ded.aiExplanation}</span>
                    </div>
                    <div className="text-emerald-700 dark:text-emerald-400">
                      <span className="font-semibold">Expected Correction: </span>
                      {ded.expectedCorrection}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Criterion: </span>
                      {ded.markingCriterion} • <strong>Location:</strong> Page {ded.pageReference}, {ded.questionNumber}
                    </div>
                  </div>

                  {ded.modifiedHistory && (
                    <div className="text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded px-2.5 py-1">
                      Teacher Modification Log: {ded.modifiedHistory}
                    </div>
                  )}

                  {/* Teacher Actions */}
                  <div
                    className="pt-2 border-t border-slate-100 space-y-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => applyDeductionAction(ded.id, 'accepted')}
                        className={`px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 ${
                          ded.teacherAction === 'accepted'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(ded.id);
                          setEditValue(String(ded.teacherApprovedMarks));
                        }}
                        className={`px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 ${
                          ded.teacherAction === 'edited'
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit Marks
                      </button>
                      <button
                        type="button"
                        onClick={() => applyDeductionAction(ded.id, 'rejected')}
                        className={`px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1 ${
                          ded.teacherAction === 'rejected'
                            ? 'bg-red-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>

                    {editingId === ded.id && (
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs text-slate-600">New Marks (Max {ded.maxMarks}):</span>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          max={ded.maxMarks}
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="w-20 input-field py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => applyDeductionAction(ded.id, 'edited', Number(editValue))}
                          className="btn-primary py-1 px-2.5 text-xs"
                        >
                          Save
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <MessageSquare className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <input
                        value={ded.teacherComment}
                        onChange={(e) => handleCommentChange(ded.id, e.target.value)}
                        placeholder="Add teacher comment for student or internal audit..."
                        className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D142B] px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-[#162040] focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};
