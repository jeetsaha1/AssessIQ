import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  UploadCloud,
  FileText,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Trash2,
  RefreshCw,
  ShieldCheck,
  Loader2,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { SequencePipeline } from '../../components/SequencePipeline';
import { useAppState } from '../../context/AppStateContext';
import type { CheckingMode, Examination, QuestionSchemeItem } from '../../types/domain';

const INITIAL_EXTRACTED: QuestionSchemeItem[] = [
  {
    id: 'new-q1',
    number: 'Q1',
    statement: 'Define Polymorphism in Object-Oriented Programming and distinguish compile-time vs runtime polymorphism.',
    subQuestions: ['(a) Definition', '(b) Compile-time vs Runtime comparison'],
    maxMarks: 5,
    type: 'Descriptive',
    modelAnswer:
      'Polymorphism allows the same interface or method name to take multiple forms. Compile-time polymorphism uses method overloading (resolved at compile time), while runtime polymorphism uses method overriding via dynamic dispatch.',
    importantConcepts: ['Single interface multiple forms', 'Method overloading', 'Method overriding & dynamic dispatch'],
    expectedExplanation: 'Clear contrast with one code or conceptual example.',
    marksDistribution: '2 marks definition, 3 marks comparison with example.',
    acceptableAlternatives: 'Operator overloading in C++ accepted for compile-time example.',
    commonMistakes: 'Confusing overloading with overriding.',
  },
  {
    id: 'new-q2',
    number: 'Q2',
    statement: 'Trace Breadth-First Search (BFS) starting at node A for the given 5-node graph and state its time complexity.',
    maxMarks: 5,
    type: 'Numerical',
    modelAnswer: 'BFS visits level by level using a Queue: A -> B -> C -> D -> E. Time complexity is O(V + E).',
    importantConcepts: ['Queue FIFO usage', 'Level-order traversal order', 'O(V + E) complexity'],
    expectedExplanation: 'Show queue order or traversal sequence and complexity.',
    marksDistribution: '3 marks traversal order, 2 marks complexity.',
    acceptableAlternatives: 'Alphabetical or reverse neighbor tie-breaking accepted if consistent.',
    commonMistakes: 'Using DFS stack order instead of BFS queue order.',
  },
];

export const CreateExaminationPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { teacher, users, addExamination, pushToast } = useAppState();

  const rawStep = Number(searchParams.get('step') || '1');
  const activeSetupStep = Number.isInteger(rawStep) && rawStep >= 1 && rawStep <= 4 ? rawStep : 1;
  const step = activeSetupStep - 1;

  const goToStep = (zeroIdx: number) => {
    const clamped = Math.max(0, Math.min(3, zeroIdx));
    setSearchParams({ step: String(clamped + 1) });
  };

  // Step 1: Exam details + strictness mode
  const [name, setName] = useState('Object-Oriented Systems — Unit Test 1');
  const [subject, setSubject] = useState('Computer Science');
  const [classSemester, setClassSemester] = useState('B.Tech Semester III — Section A');
  const [academicYear, setAcademicYear] = useState('2026–2027');
  const [date, setDate] = useState('2026-12-20');
  const [maxMarks, setMaxMarks] = useState(10);
  const [totalQuestions, setTotalQuestions] = useState(2);
  const [subjectCode, setSubjectCode] = useState(teacher.subjectCode || 'CS401');
  const [isMultiSubject, setIsMultiSubject] = useState(false);
  const [multiSubjectCodesInput, setMultiSubjectCodesInput] = useState('CS401, MA302, PH201');
  const [rosterFile, setRosterFile] = useState<string>('CS_Sem3_Roster.csv (Optional)');
  const [mode, setMode] = useState<CheckingMode>('Moderate Check');

  // Step 2: Upload option
  const [paperFile, setPaperFile] = useState<{ name: string; pages: number; size: string } | null>({
    name: 'OOP_UnitTest1_QuestionPaper.pdf',
    pages: 2,
    size: '1.4 MB',
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState(true);

  // Step 3 & 4: Question Analysis & Rubric
  const [questions, setQuestions] = useState<QuestionSchemeItem[]>(INITIAL_EXTRACTED);
  const [schemeApproved, setSchemeApproved] = useState(false);

  const handleAnalyzePaper = () => {
    if (!paperFile) return;
    setAnalyzing(true);
    setTimeout(() => {
      setAnalyzing(false);
      setAnalyzed(true);
      pushToast({ type: 'success', title: 'Question Analysis Complete', description: `Extracted ${questions.length} questions.` });
      goToStep(2);
    }, 900);
  };

  const updateQuestion = (id: string, patch: Partial<QuestionSchemeItem>) => {
    setSchemeApproved(false);
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const handleApproveScheme = () => {
    setSchemeApproved(true);
    pushToast({
      type: 'success',
      title: 'Rubric Approved',
      description: 'Rubric is locked. Proceed to Step 5: Answer Copy.',
    });
  };

  const handleProceedToScripts = () => {
    const parsedCodes = isMultiSubject
      ? Array.from(
          new Set(
            multiSubjectCodesInput
              .split(',')
              .map((c) => c.trim().toUpperCase())
              .filter(Boolean)
          )
        )
      : [subjectCode.trim().toUpperCase() || 'CS401'];
    const newExam: Examination = {
      id: `exam-${Date.now()}`,
      name,
      subject,
      subjectCode: subjectCode.trim().toUpperCase() || 'CS401',
      isMultiSubject,
      subjectCodes: parsedCodes,
      classSemester,
      academicYear,
      date,
      maxMarks,
      totalQuestions: questions.length,
      mode,
      markingSchemeApproved: true,
      questionPaperName: paperFile?.name || 'QuestionPaper.pdf',
      questionPaperPages: paperFile?.pages || 1,
      status: 'Active Evaluation',
      totalStudents: 0,
      completedCount: 0,
      pendingReviewCount: 0,
      averageMarks: 0,
      questions,
    };
    addExamination(newExam);
    navigate('/answer-scripts');
  };

  const stepTitles = [
    'Exam Details',
    'Upload Option',
    'Question Analysis',
    'Rubric',
  ];

  return (
    <WorkspaceLayout
      title={`Step ${activeSetupStep}: ${stepTitles[step]}`}
      subtitle="Follow the guided sequence: Exam Details → Upload Option → Question Analysis → Rubric → Answer Copy → Answer Copy OCR → Ans Copy Evaluation → CSV Generation."
      actions={
        <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          Mode: {mode}
        </span>
      }
    >
      <SequencePipeline activeStep={activeSetupStep} onSelectSetupStep={(n) => goToStep(n - 1)} />

      <div className="saas-card p-6 sm:p-8 space-y-6">
        {/* STEP 1: EXAM DETAILS */}
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Step 1: Exam Details</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Configure examination metadata, maximum marks, optional student roster, and strictness level.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Examination Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Subject</label>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Primary Subject Code
                </label>
                <input
                  value={subjectCode}
                  onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                  placeholder="CS401"
                  className="input-field font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Class / Semester</label>
                <input value={classSemester} onChange={(e) => setClassSemester(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Academic Year</label>
                <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Examination Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Maximum Marks</label>
                  <input type="number" value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} className="input-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Total Questions</label>
                  <input type="number" value={totalQuestions} onChange={(e) => setTotalQuestions(Number(e.target.value))} className="input-field" />
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#0D142B] p-4 space-y-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isMultiSubject}
                  onChange={(e) => setIsMultiSubject(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600"
                />
                Multi-Subject Combined Exam (auto-separate answer copies by each teacher&apos;s unique Subject Code)
              </label>
              {isMultiSubject && (
                <div className="space-y-2">
                  <input
                    value={multiSubjectCodesInput}
                    onChange={(e) => setMultiSubjectCodesInput(e.target.value.toUpperCase())}
                    placeholder="CS401, MA302, PH201"
                    className="input-field font-mono text-xs uppercase"
                  />
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {multiSubjectCodesInput
                      .split(',')
                      .map((c) => c.trim().toUpperCase())
                      .filter(Boolean)
                      .map((code) => {
                        const owner = users.find((u) => (u.subjectCode || '').toUpperCase() === code);
                        return (
                          <span
                            key={code}
                            className="px-2 py-1 rounded-md bg-white dark:bg-[#111933] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                          >
                            <strong className="font-mono text-blue-600 dark:text-blue-400">{code}</strong> →{' '}
                            {owner ? owner.name : 'Unassigned'}
                          </span>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Optional Student Roster</label>
              <div className="flex items-center justify-between rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0D142B] px-4 py-3 text-xs">
                <span className="text-slate-700 dark:text-slate-300 font-medium">{rosterFile}</span>
                <label className="cursor-pointer font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                  Choose CSV
                  <input
                    type="file"
                    accept=".csv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setRosterFile(`${f.name} (Loaded)`);
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Evaluation Checking Mode integrated in Exam Details */}
            <div className="pt-2 space-y-3">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Checking Strictness Preference</div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    key: 'Easy Check' as CheckingMode,
                    badge: 'Lenient & Supportive',
                    color: 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30',
                    pill: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200',
                    desc: 'Recognizes substantially correct concepts with generous partial credit.',
                  },
                  {
                    key: 'Moderate Check' as CheckingMode,
                    badge: 'Balanced Standard',
                    color: 'border-blue-600 bg-blue-50/40 dark:bg-blue-950/30',
                    pill: 'bg-blue-100 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200',
                    desc: 'Balanced evaluation of conceptual accuracy, completeness, and structure.',
                  },
                  {
                    key: 'Hard Check' as CheckingMode,
                    badge: 'Strict Academic Rigour',
                    color: 'border-slate-900 dark:border-indigo-400 bg-slate-100/70 dark:bg-indigo-950/30',
                    pill: 'bg-slate-200 text-slate-900 dark:bg-indigo-900/60 dark:text-indigo-200',
                    desc: 'Strict terminology, full reasoning, and minimal partial credit.',
                  },
                ].map((opt) => {
                  const selected = mode === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setMode(opt.key)}
                      className={`text-left rounded-xl p-4 border-2 transition-all space-y-2 ${
                        selected
                          ? `${opt.color} shadow-sm`
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D142B] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${opt.pill}`}>
                          {opt.badge}
                        </span>
                        {selected && <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{opt.key}</h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: UPLOAD OPTION */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Step 2: Upload Option (Question Paper)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Upload the examination question paper to extract questions for Question Analysis.
              </p>
            </div>

            <label className="block rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 bg-slate-50 dark:bg-[#0D142B] p-8 text-center cursor-pointer transition-colors">
              <UploadCloud className="h-9 w-9 text-blue-600 dark:text-blue-400 mx-auto mb-2" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">Drag and drop your question paper here, or click to browse</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">Accepted formats: PDF, JPG, JPEG, PNG</div>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    setPaperFile({ name: f.name, pages: 2, size: `${Math.max(0.2, f.size / 1024 / 1024).toFixed(1)} MB` });
                    setAnalyzed(false);
                  }
                }}
              />
            </label>

            {paperFile && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#0D142B]">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-10 rounded bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{paperFile.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {paperFile.pages} pages • {paperFile.size} • Status:{' '}
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Uploaded & Ready</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="btn-secondary text-xs cursor-pointer">
                    <RefreshCw className="h-3.5 w-3.5" /> Replace
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setPaperFile({ name: f.name, pages: 2, size: '1.1 MB' });
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setPaperFile(null)}
                    className="btn-secondary text-xs text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                  <button
                    type="button"
                    onClick={handleAnalyzePaper}
                    disabled={analyzing}
                    className="btn-primary text-xs"
                  >
                    {analyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {analyzing ? 'Analyzing...' : 'Run Question Analysis'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 3: QUESTION ANALYSIS */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Step 3: Question Analysis</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Verify and edit extracted question statements, maximum marks, and question types before generating the Rubric.
                </p>
              </div>
              {analyzed && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {questions.length} Questions Extracted
                </span>
              )}
            </div>

            <div className="space-y-4">
              {questions.map((q) => (
                <div key={q.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 bg-slate-50/50 dark:bg-[#0D142B]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded bg-[#0B132B] text-white text-xs font-bold border border-slate-700">{q.number}</span>
                      <select
                        value={q.type}
                        onChange={(e) => updateQuestion(q.id, { type: e.target.value as QuestionSchemeItem['type'] })}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111933] px-2.5 py-1 text-xs font-medium"
                      >
                        <option>Descriptive</option>
                        <option>Numerical</option>
                        <option>Conceptual</option>
                        <option>Short Answer</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Max Marks:</span>
                      <input
                        type="number"
                        value={q.maxMarks}
                        onChange={(e) => updateQuestion(q.id, { maxMarks: Number(e.target.value) })}
                        className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111933] px-2 py-1 text-xs font-bold text-center"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={q.statement}
                    onChange={(e) => updateQuestion(q.id, { statement: e.target.value })}
                    className="input-field text-sm"
                  />
                  {q.subQuestions && (
                    <div className="text-xs text-slate-600 dark:text-slate-400">
                      <strong>Sub-questions:</strong> {q.subQuestions.join(' • ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 4: RUBRIC */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">Step 4: Rubric & Marking Scheme</h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Review and approve the suggested model answers and rubric criteria before uploading Answer Copies.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleApproveScheme}
                  className={schemeApproved ? 'btn-navy text-xs' : 'btn-primary text-xs'}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {schemeApproved ? 'Rubric Approved' : 'Approve Rubric'}
                </button>
                <button
                  type="button"
                  disabled={!schemeApproved}
                  onClick={handleProceedToScripts}
                  className="btn-primary text-xs"
                >
                  Save & Proceed to 5. Answer Copy <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {!schemeApproved && (
              <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 font-medium">
                Click <strong>Approve Rubric</strong> to lock your marking rubric before proceeding to Step 5 (Answer Copy).
              </div>
            )}

            <div className="space-y-4">
              {questions.map((q) => (
                <div key={q.id} className="rounded-xl border border-slate-200 dark:border-slate-700 p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {q.number}: {q.statement}
                    </div>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 shrink-0">{q.maxMarks} Marks</span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Suggested Model Answer</label>
                    <textarea
                      rows={2}
                      value={q.modelAnswer}
                      onChange={(e) => updateQuestion(q.id, { modelAnswer: e.target.value })}
                      className="input-field text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Important Concepts</label>
                      <input
                        value={q.importantConcepts.join(', ')}
                        onChange={(e) =>
                          updateQuestion(q.id, {
                            importantConcepts: e.target.value.split(',').map((s) => s.trim()),
                          })
                        }
                        className="input-field text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Marks Distribution</label>
                      <input
                        value={q.marksDistribution}
                        onChange={(e) => updateQuestion(q.id, { marksDistribution: e.target.value })}
                        className="input-field text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Acceptable Alternative Answers</label>
                      <input
                        value={q.acceptableAlternatives}
                        onChange={(e) => updateQuestion(q.id, { acceptableAlternatives: e.target.value })}
                        className="input-field text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Common Mistakes to Watch For</label>
                      <input
                        value={q.commonMistakes}
                        onChange={(e) => updateQuestion(q.id, { commonMistakes: e.target.value })}
                        className="input-field text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom Step Controls */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => goToStep(step - 1)}
            className="btn-secondary text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Step {activeSetupStep} of 8 ({stepTitles[step]})
          </span>
          {step < 3 ? (
            <button
              type="button"
              onClick={() => goToStep(step + 1)}
              className="btn-primary text-xs"
            >
              Next: {stepTitles[step + 1]} <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!schemeApproved}
              onClick={handleProceedToScripts}
              className="btn-primary text-xs"
            >
              Next: 5. Answer Copy <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};
