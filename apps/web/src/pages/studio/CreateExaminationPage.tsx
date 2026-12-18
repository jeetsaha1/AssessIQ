import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { useAppState } from '../../context/AppStateContext';
import type { CheckingMode, Examination, QuestionSchemeItem } from '../../types/domain';

const STEP_LABELS = [
  '1. Examination Details',
  '2. Evaluation Preferences',
  '3. Question Paper Upload',
  '4. Question Paper Analysis',
  '5. Marking Scheme',
  '6. Examination Ready',
];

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
  const { addExamination, pushToast } = useAppState();

  const [step, setStep] = useState(0);

  // Step 1
  const [name, setName] = useState('Object-Oriented Systems — Unit Test 1');
  const [subject, setSubject] = useState('Computer Science');
  const [classSemester, setClassSemester] = useState('B.Tech Semester III — Section A');
  const [academicYear, setAcademicYear] = useState('2026–2027');
  const [date, setDate] = useState('2026-12-20');
  const [maxMarks, setMaxMarks] = useState(10);
  const [totalQuestions, setTotalQuestions] = useState(2);
  const [rosterFile, setRosterFile] = useState<string>('CS_Sem3_Roster.csv (Optional)');

  // Step 2
  const [mode, setMode] = useState<CheckingMode>('Moderate Check');

  // Step 3
  const [paperFile, setPaperFile] = useState<{ name: string; pages: number; size: string } | null>({
    name: 'OOP_UnitTest1_QuestionPaper.pdf',
    pages: 2,
    size: '1.4 MB',
  });
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzed, setAnalyzed] = useState(true);

  // Step 4 & 5
  const [questions, setQuestions] = useState<QuestionSchemeItem[]>(INITIAL_EXTRACTED);
  const [schemeApproved, setSchemeApproved] = useState(false);

  const handleAnalyzePaper = () => {
    if (!paperFile) return;
    setAnalyzing(true);
    setTimeout(() => {
      setAnalyzing(false);
      setAnalyzed(true);
      pushToast({ type: 'success', title: 'Question paper analyzed', description: `Extracted ${questions.length} questions.` });
      setStep(3);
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
      title: 'Marking Scheme Approved',
      description: 'You can now finalize the examination and upload student answer scripts.',
    });
  };

  const handleProceedToScripts = () => {
    const newExam: Examination = {
      id: `exam-${Date.now()}`,
      name,
      subject,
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

  return (
    <WorkspaceLayout
      title="Create New Examination"
      subtitle="Guided 6-step setup from examination details and strictness preferences to approved marking scheme."
      actions={
        <span className="px-3 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
          Selected Mode: {mode}
        </span>
      }
    >
      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mb-6">
        {STEP_LABELS.map((label, idx) => {
          const disabled = idx === 5 && !schemeApproved;
          return (
            <button
              key={label}
              type="button"
              disabled={disabled}
              onClick={() => setStep(idx)}
              className={`p-3 rounded-lg border text-left text-xs font-semibold transition-all ${
                step === idx
                  ? 'bg-[#0B132B] text-white border-[#0B132B]'
                  : idx < step || (idx === 4 && schemeApproved)
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 disabled:opacity-50'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span>{label}</span>
                {idx < step && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      <div className="saas-card p-6 sm:p-8 space-y-6">
        {/* STEP 1 */}
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Step 1: Examination Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Examination Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject</label>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Class / Semester</label>
                <input value={classSemester} onChange={(e) => setClassSemester(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Academic Year</label>
                <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Examination Date</label>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Maximum Marks</label>
                  <input type="number" value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} className="input-field" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Total Questions</label>
                  <input type="number" value={totalQuestions} onChange={(e) => setTotalQuestions(Number(e.target.value))} className="input-field" />
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Optional Student Roster</label>
              <div className="flex items-center justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs">
                <span className="text-slate-700 font-medium">{rosterFile}</span>
                <label className="cursor-pointer font-semibold text-blue-600 hover:underline">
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
          </div>
        )}

        {/* STEP 2 */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Step 2: Evaluation Preferences</h2>
              <p className="text-sm text-slate-600 mt-1">
                Choose the evaluation strictness for this examination. This setting remains visible throughout grading.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                {
                  key: 'Easy Check' as CheckingMode,
                  badge: 'Lenient & Supportive',
                  color: 'border-emerald-500 bg-emerald-50/40',
                  pill: 'bg-emerald-100 text-emerald-800',
                  desc: 'A relatively lenient assessment that recognizes substantially correct concepts and provides appropriate partial credit.',
                  strictness: 'Generous partial credit, accepts informal wording, minor unit/notation slips tolerated.',
                },
                {
                  key: 'Moderate Check' as CheckingMode,
                  badge: 'Balanced Standard',
                  color: 'border-blue-600 bg-blue-50/40',
                  pill: 'bg-blue-100 text-blue-800',
                  desc: 'A balanced assessment that considers conceptual correctness, explanation quality, completeness and technical accuracy.',
                  strictness: 'Core terminology expected, structured partial credit, moderate penalty on calculation slips.',
                },
                {
                  key: 'Hard Check' as CheckingMode,
                  badge: 'Strict Academic Rigour',
                  color: 'border-slate-900 bg-slate-100/70',
                  pill: 'bg-slate-200 text-slate-900',
                  desc: 'A stricter assessment emphasizing technical correctness, essential concepts, proper reasoning and completeness.',
                  strictness: 'Exact technical terminology required, minimal partial credit, method-only marks for calculation errors.',
                },
              ].map((opt) => {
                const selected = mode === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setMode(opt.key)}
                    className={`text-left rounded-xl p-5 border-2 transition-all space-y-3 ${
                      selected ? `${opt.color} shadow-sm` : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${opt.pill}`}>
                        {opt.badge}
                      </span>
                      {selected && <CheckCircle2 className="h-4.5 w-4.5 text-blue-600" />}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{opt.key}</h3>
                    <p className="text-xs text-slate-700 leading-relaxed">{opt.desc}</p>
                    <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-600">
                      <strong>Strictness:</strong> {opt.strictness}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-slate-900">Step 3: Question Paper Upload</h2>

            <label className="block rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 p-8 text-center cursor-pointer transition-colors">
              <UploadCloud className="h-9 w-9 text-blue-600 mx-auto mb-2" />
              <div className="text-sm font-semibold text-slate-900">Drag and drop your question paper here, or click to browse</div>
              <div className="text-xs text-slate-500 mt-1">Accepted formats: PDF, JPG, JPEG, PNG</div>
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
              <div className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
                <div className="flex items-start gap-3">
                  <div className="h-12 w-10 rounded bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{paperFile.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {paperFile.pages} pages • {paperFile.size} • Status:{' '}
                      <span className="text-emerald-700 font-semibold">Uploaded & Ready</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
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
                    {analyzing ? 'Analyzing...' : 'Analyze Question Paper'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4 */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Step 4: Question Paper Analysis</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Verify and edit extracted question statements, maximum marks, and question types.
                </p>
              </div>
              {analyzed && (
                <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {questions.length} Questions Extracted
                </span>
              )}
            </div>

            <div className="space-y-4">
              {questions.map((q) => (
                <div key={q.id} className="rounded-xl border border-slate-200 p-4 space-y-3 bg-slate-50/50">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded bg-[#0B132B] text-white text-xs font-bold">{q.number}</span>
                      <select
                        value={q.type}
                        onChange={(e) => updateQuestion(q.id, { type: e.target.value as QuestionSchemeItem['type'] })}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium"
                      >
                        <option>Descriptive</option>
                        <option>Numerical</option>
                        <option>Conceptual</option>
                        <option>Short Answer</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-600 font-medium">Max Marks:</span>
                      <input
                        type="number"
                        value={q.maxMarks}
                        onChange={(e) => updateQuestion(q.id, { maxMarks: Number(e.target.value) })}
                        className="w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-center"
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
                    <div className="text-xs text-slate-600">
                      <strong>Sub-questions:</strong> {q.subQuestions.join(' • ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Step 5: Suggested Answers & Marking Scheme</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Review and refine the suggested answers and grading criteria. Approval is required before answer scripts can be evaluated.
                </p>
              </div>
              <button
                type="button"
                onClick={handleApproveScheme}
                className={schemeApproved ? 'btn-navy text-xs' : 'btn-primary text-xs'}
              >
                <ShieldCheck className="h-4 w-4" />
                {schemeApproved ? 'Marking Scheme Approved' : 'Approve Marking Scheme'}
              </button>
            </div>

            {!schemeApproved && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-800 font-medium">
                This examination cannot proceed to answer-script evaluation until you click <strong>Approve Marking Scheme</strong>.
              </div>
            )}

            <div className="space-y-4">
              {questions.map((q) => (
                <div key={q.id} className="rounded-xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-bold text-slate-900">
                      {q.number}: {q.statement}
                    </div>
                    <span className="text-xs font-bold text-blue-600 shrink-0">{q.maxMarks} Marks</span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Suggested Model Answer</label>
                    <textarea
                      rows={2}
                      value={q.modelAnswer}
                      onChange={(e) => updateQuestion(q.id, { modelAnswer: e.target.value })}
                      className="input-field text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Important Concepts</label>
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
                      <label className="block font-semibold text-slate-700 mb-1">Marks Distribution</label>
                      <input
                        value={q.marksDistribution}
                        onChange={(e) => updateQuestion(q.id, { marksDistribution: e.target.value })}
                        className="input-field text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Acceptable Alternative Answers</label>
                      <input
                        value={q.acceptableAlternatives}
                        onChange={(e) => updateQuestion(q.id, { acceptableAlternatives: e.target.value })}
                        className="input-field text-xs"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Common Mistakes to Watch For</label>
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

        {/* STEP 6 */}
        {step === 5 && (
          <div className="space-y-5">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-5 flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0" />
              <div>
                <h2 className="text-base font-bold text-emerald-900">Examination Ready for Answer Scripts</h2>
                <p className="text-xs text-emerald-800 mt-1">
                  All examination details, strictness preferences, and marking criteria are approved.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              {[
                ['Examination Name', name],
                ['Subject & Class', `${subject} • ${classSemester}`],
                ['Question Paper', `${paperFile?.name || 'Uploaded'} (${paperFile?.pages || 1} pages)`],
                ['Evaluation Mode', mode],
                ['Total Marks', `${maxMarks} Marks`],
                ['Approved Marking Scheme', `${questions.length} Questions Locked`],
              ].map(([k, v]) => (
                <div key={k} className="rounded-lg border border-slate-200 p-4 bg-slate-50">
                  <div className="text-xs text-slate-500">{k}</div>
                  <div className="font-bold text-slate-900 mt-1">{v}</div>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={handleProceedToScripts} className="btn-primary">
                Proceed to Upload Student Answer Scripts <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Bottom Step Controls */}
        <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="btn-secondary text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>
          <span className="text-xs text-slate-500">
            Step {step + 1} of {STEP_LABELS.length}
          </span>
          {step < 5 && (
            <button
              type="button"
              disabled={step === 4 && !schemeApproved}
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="btn-primary text-xs"
            >
              Continue <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};
