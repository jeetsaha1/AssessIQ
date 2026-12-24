import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  FileText,
  Layers,
  Menu,
  ScanSearch,
  Sliders,
  Sparkles,
  UploadCloud,
  BarChart3,
  Clock,
  ShieldCheck,
  X,
  BookOpen,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAppState } from '../context/AppStateContext';
import { ADMIN_SITE_URL } from '../config/portal';

const KEY_FEATURES = [
  {
    title: 'AI-Powered Answer Evaluation',
    desc: 'Assesses descriptive, conceptual, and numerical responses against your approved marking scheme with consistent academic reasoning.',
    icon: Sparkles,
    badge: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800',
  },
  {
    title: 'Handwriting Recognition',
    desc: 'Accurately reads varied English student handwriting directly from scanned PDFs and mobile photos of answer booklets.',
    icon: FileText,
    badge: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800',
  },
  {
    title: 'Explainable Marks Deduction',
    desc: 'Every single mark lost is accompanied by the exact student statement, reason for deduction, and expected answer.',
    icon: FileCheck2,
    badge: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
  },
  {
    title: 'Visual Error Highlighting',
    desc: 'Colour-coded highlights point straight to factual mistakes, incomplete answers, calculation slips, and credited points on the original sheet.',
    icon: ScanSearch,
    badge: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
  },
  {
    title: 'Easy, Moderate & Hard Checking',
    desc: 'Select the strictness level that matches your assessment goals—from generous partial credit to rigorous technical grading.',
    icon: Sliders,
    badge: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
  },
  {
    title: 'Bulk Answer-Script Evaluation',
    desc: 'Upload individual files or combined class PDFs and monitor evaluation progress across dozens or hundreds of students.',
    icon: UploadCloud,
    badge: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800',
  },
  {
    title: 'Automated Result Generation',
    desc: 'Produce teacher-approved consolidated mark sheets in CSV, Excel, and PDF formats along with individual student report cards.',
    icon: Layers,
    badge: 'bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 border-violet-200 dark:border-violet-800',
  },
  {
    title: 'Examination Analytics',
    desc: 'Identify class averages, most difficult questions, and commonly missed concepts to guide follow-up instruction.',
    icon: BarChart3,
    badge: 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800',
  },
];

const WORKFLOW_STEPS = [
  { num: '01', title: 'Exam Details', desc: 'Configure subject, class, date, maximum marks, and strictness preferences.', accent: 'text-blue-600 dark:text-blue-400' },
  { num: '02', title: 'Upload Option', desc: 'Upload your PDF or image question paper to start structured extraction.', accent: 'text-indigo-600 dark:text-indigo-400' },
  { num: '03', title: 'Question Analysis', desc: 'Automatically extract and verify questions, sub-parts, types, and marks.', accent: 'text-violet-600 dark:text-violet-400' },
  { num: '04', title: 'Rubric', desc: 'Review and approve model answers, marking rubric, and expected deductions.', accent: 'text-purple-600 dark:text-purple-400' },
  { num: '05', title: 'Answer Copy', desc: 'Upload student handwritten answer copies and map roll numbers cleanly.', accent: 'text-cyan-600 dark:text-cyan-400' },
  { num: '06', title: 'Answer Copy OCR', desc: 'Run handwritten OCR extraction and monitor processing progress across copies.', accent: 'text-sky-600 dark:text-sky-400' },
  { num: '07', title: 'Ans Copy Evaluation', desc: 'Inspect colour-coded highlights on original scans and approve final marks.', accent: 'text-amber-600 dark:text-amber-400' },
  { num: '08', title: 'CSV Generation', desc: 'Export verified marks sheets directly to CSV, Excel, and PDF reports.', accent: 'text-emerald-600 dark:text-emerald-400' },
];

const FAQS = [
  {
    q: 'Does the AI replace the teacher’s final authority?',
    a: 'Never. All AI-generated marks are proposed drafts. Teachers can accept, edit, or reject every deduction, add comments, and only teacher-approved marks become final results.',
  },
  {
    q: 'Can I still view the student’s original handwritten answer sheet?',
    a: 'Yes. The original scanned answer script always stays visible on the left side of the review workspace—never replaced by plain text—with interactive highlights layered directly over it.',
  },
  {
    q: 'How is my faculty account protected against unauthorized access?',
    a: 'Accounts are password-locked with brute-force lockout protection, strict role separation between Administrators and Teachers, and active session controls.',
  },
  {
    q: 'Can I explore the platform before uploading real exam papers?',
    a: 'Yes. Sign in or click Get Started to explore a complete demonstration workspace populated with sample examinations, handwritten scripts, error highlights, and reports.',
  },
];

export const LandingPage: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { isAuthenticated, teacher } = useAppState();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activePreview, setActivePreview] = useState<'error' | 'correct'>('error');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white dark:bg-[#090F20] text-slate-900 dark:text-slate-100 transition-colors">
      {/* 1. Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0B132B]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">AssessIQ</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 hidden sm:block">Academic Evaluation Platform</div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#top" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Home</a>
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">How It Works</a>
            <a href="#about" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">About</a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Light/Dark Mode"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-amber-300 hover:bg-slate-50 dark:hover:bg-[#162040] transition-colors"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {teacher.role === 'Administrator' && (
                  <a
                    href={ADMIN_SITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Admin Website ↗
                  </a>
                )}
                <Link to="/dashboard" className="btn-primary">
                  Open Dashboard
                </Link>
              </div>
            ) : (
              <>
                <a
                  href={ADMIN_SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Admin Portal ↗
                </a>
                <Link to="/login" className="px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white">
                  Teacher Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-amber-300"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B132B] px-4 py-4 space-y-2">
            <a href="#top" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">Home</a>
            <a href="#features" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">Features</a>
            <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">How It Works</a>
            <a href="#about" onClick={() => setMobileOpen(false)} className="block py-2 text-sm font-medium">About</a>
            <div className="pt-2 flex gap-2 border-t border-slate-100 dark:border-slate-800">
              <Link to="/login" className="btn-secondary flex-1">Login</Link>
              <Link to="/register" className="btn-primary flex-1">Get Started</Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. Hero Section */}
      <section
        id="top"
        className="pt-16 pb-20 lg:pt-24 lg:pb-24 bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/40 dark:from-[#090F20] dark:via-[#0B132B] dark:to-[#111936] border-b border-slate-200/80 dark:border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100/80 dark:bg-blue-950/70 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-700 dark:text-blue-300">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
              Every Mark Explained. Every Mistake Identified.
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.14]">
              Smarter Examination Evaluation.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 dark:from-blue-400 dark:via-cyan-400 dark:to-indigo-400">
                Transparent by Design.
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              Evaluate handwritten answer scripts intelligently, understand every mark deduction and identify mistakes directly on original answer sheets.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/dashboard" className="btn-primary px-5 py-2.5">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#features" className="btn-secondary px-5 py-2.5">
                Explore Features
              </a>
            </div>
            <div className="pt-3 flex flex-wrap items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> Original handwritten script preserved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" /> Password-Locked &amp; Role-Protected
              </span>
            </div>
          </div>

          {/* Interactive Dashboard Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111933] shadow-elevated overflow-hidden">
              <div className="bg-gradient-to-r from-[#0B132B] to-[#16234B] px-4 py-3 flex items-center justify-between text-white">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span>Evaluation Review • CS401 Mid-Term • Arjun Mehta (Roll 101)</span>
                </div>
                <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-blue-500/20 text-blue-200 border border-blue-400/30">
                  Moderate Check
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
                <div className="p-4 bg-slate-50 dark:bg-[#0D142B] space-y-2.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Original Answer Sheet (Page 2)
                  </div>
                  <div className="rounded-lg bg-white dark:bg-[#162040] border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5 shadow-sm">
                    <div
                      onClick={() => setActivePreview('correct')}
                      className={`cursor-pointer rounded p-2 border transition-all font-handwriting text-lg leading-snug ${
                        activePreview === 'correct'
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-500 ring-2 ring-emerald-200 dark:ring-emerald-800 text-slate-900 dark:text-emerald-100'
                          : 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      Ans 2) Binary search works on a sorted array and halves the range each step.
                    </div>
                    <div
                      onClick={() => setActivePreview('error')}
                      className={`cursor-pointer rounded p-2 border transition-all font-handwriting text-lg leading-snug ${
                        activePreview === 'error'
                          ? 'bg-red-50 dark:bg-red-950/50 border-red-500 ring-2 ring-red-200 dark:ring-red-800 text-slate-900 dark:text-red-100'
                          : 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      Therefore, Binary search has O(n) time complexity.
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Click highlighted lines to inspect evaluation</div>
                </div>

                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">Question 2 • Explain Binary Search</span>
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400">4 / 5</span>
                  </div>
                  {activePreview === 'error' ? (
                    <div className="rounded-lg bg-red-50/70 dark:bg-red-950/40 border border-red-200 dark:border-red-800 p-3 space-y-1.5 text-xs">
                      <div className="font-semibold text-red-700 dark:text-red-300">Detected Error (-1 Mark)</div>
                      <div className="text-slate-600 dark:text-slate-300">
                        <span className="font-medium text-slate-800 dark:text-white">Student wrote:</span> "Binary search has O(n) time complexity."
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        Binary search repeatedly divides the search space in half, resulting in <strong>O(log n)</strong> complexity.
                      </p>
                      <div className="text-emerald-700 dark:text-emerald-400 font-medium">Expected: O(log n)</div>
                    </div>
                  ) : (
                    <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 space-y-1.5 text-xs">
                      <div className="font-semibold text-emerald-700 dark:text-emerald-300">Concept Credited (+2/2 Marks)</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                        Correctly identifies both the sorted array prerequisite and search space halving.
                      </p>
                    </div>
                  )}
                  <Link to="/evaluation/exam-cs-2026/stu-arjun" className="btn-primary w-full text-xs py-1.5">
                    Open Full Review Workspace
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Problem and Solution */}
      <section id="about" className="py-20 bg-white dark:bg-[#0B132B]/40 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Why AssessIQ</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Built to solve manual grading fatigue without sacrificing academic rigour
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#111933] p-7 space-y-4">
              <div className="inline-flex px-2.5 py-1 rounded text-xs font-semibold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                Traditional Manual Evaluation
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Slow, repetitive, and difficult to audit at scale</h3>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                <li>• Hours spent reading hundreds of multi-page handwritten scripts line by line.</li>
                <li>• Grading strictness naturally drifts between the first script and the fiftieth.</li>
                <li>• Writing detailed margin feedback for every lost mark takes substantial time.</li>
                <li>• Manual mark totalling and spreadsheet entry introduce avoidable clerical errors.</li>
              </ul>
            </div>

            <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/60 to-indigo-50/50 dark:from-blue-950/40 dark:to-indigo-950/40 p-7 space-y-4">
              <div className="inline-flex px-2.5 py-1 rounded text-xs font-semibold bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                With AssessIQ
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Consistent evaluation with clear evidence on every sheet</h3>
              <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                <li>• Your approved marking scheme and strictness mode apply uniformly to every student.</li>
                <li>• Every deduction is linked to a quoted student phrase and highlighted directly on the scan.</li>
                <li>• Ambiguous handwriting or diagrams are automatically surfaced in your Review Pending queue.</li>
                <li>• Consolidated CSV, Excel, and student PDF reports are generated automatically upon approval.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Key Features */}
      <section id="features" className="py-20 bg-slate-50 dark:bg-[#090F20] border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Platform Capabilities</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Everything teachers need from question paper to published marks
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {KEY_FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="saas-card p-5 hover:border-blue-400 dark:hover:border-blue-500 transition-colors space-y-3">
                  <div className={`h-9 w-9 rounded-lg border flex items-center justify-center ${f.badge}`}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{f.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. How It Works */}
      <section id="how-it-works" className="py-20 bg-white dark:bg-[#0B132B]/40 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Simple Guided Workflow</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Eight sequential steps from exam setup to CSV generation
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WORKFLOW_STEPS.map((st) => (
              <div key={st.num} className="saas-card p-6 space-y-2.5">
                <div className={`text-xs font-bold font-mono ${st.accent}`}>STEP {st.num}</div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{st.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Visual Error Detection Showcase */}
      <section className="py-20 bg-slate-50 dark:bg-[#090F20] border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">Core Differentiator</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              See the exact handwritten mistake beside every deduction
            </h2>
          </div>

          <div className="saas-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FFFEF8] dark:bg-[#162040] p-6 space-y-3 shadow-inner">
              <div className="flex justify-between text-[11px] font-medium text-slate-400 border-b border-slate-200 dark:border-slate-700 pb-2">
                <span>Student Answer Sheet • Page 3</span>
                <span>Question 2</span>
              </div>
              <p className="font-handwriting text-xl text-slate-800 dark:text-slate-200 leading-relaxed">
                Binary search compares the target value with the middle element of a sorted array and discards half the elements each iteration.
              </p>
              <div className="rounded-md bg-red-50 dark:bg-red-950/50 border-2 border-red-500 px-3 py-2 font-handwriting text-xl text-red-900 dark:text-red-200">
                "Binary search has O(n) time complexity."
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded text-xs font-semibold bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                  Red Highlight • Factual Error
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white">Marks Awarded: 4 / 5 (-1)</span>
              </div>
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                <div><strong className="text-slate-900 dark:text-white">Question 2:</strong> Explain Binary Search</div>
                <div><strong className="text-slate-900 dark:text-white">Detected Student Statement:</strong> "Binary search has O(n) time complexity."</div>
                <div>
                  <strong className="text-slate-900 dark:text-white">AI Explanation:</strong> The student has incorrectly identified the time complexity. Binary search repeatedly divides the search space into two halves, resulting in O(log n) time complexity for a sorted array.
                </div>
                <div className="text-emerald-700 dark:text-emerald-400 font-medium">
                  <strong>Expected Correction:</strong> O(log n) (Page 3, Question 2)
                </div>
              </div>
              <Link to="/evaluation/exam-cs-2026/stu-arjun" className="btn-primary text-xs">
                Inspect Interactive Answer-Sheet Reviewer <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Benefits for Teachers */}
      <section className="py-20 bg-white dark:bg-[#0B132B]/40 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Clock, title: 'Hours Saved Every Exam Cycle', desc: 'Focus your grading time on ambiguous answers and borderline cases while routine checks are prepared for your review.', color: 'text-blue-600 dark:text-blue-400' },
            { icon: ShieldCheck, title: 'Protected & Transparent Grading', desc: 'Password-locked profiles, active firewall checks, strict Admin/Teacher separation, and clear rubric evidence.', color: 'text-emerald-600 dark:text-emerald-400' },
            { icon: BarChart3, title: 'Actionable Class Insights', desc: 'Spot which concepts most students misunderstood immediately after evaluation finishes.', color: 'text-indigo-600 dark:text-indigo-400' },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="saas-card p-6 space-y-2.5">
                <Icon className={`h-5 w-5 ${b.color}`} />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{b.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{b.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. FAQ Section */}
      <section className="py-20 bg-slate-50 dark:bg-[#090F20]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white text-center mb-10">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="saas-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-4 text-sm font-semibold text-slate-900 dark:text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-4 pb-4 text-sm text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Footer */}
      <footer className="bg-[#0B132B] text-slate-300 py-14 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5 text-white font-bold text-base">
                <BookOpen className="h-5 w-5 text-blue-400" />
                AssessIQ
              </div>
              <p className="text-sm text-slate-400 max-w-md">
                Every Mark Explained. Every Mistake Identified. Smarter Assessment.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Platform</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><a href="#features" className="hover:text-white">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-white">How It Works</a></li>
                <li><a href="#about" className="hover:text-white">Benefits</a></li>
                <li><Link to="/support" className="hover:text-white">Help & Support</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Teacher Access</h4>
              <ul className="space-y-2 text-sm text-slate-400">
                <li><Link to="/login" className="hover:text-white">Teacher Sign In</Link></li>
                <li>
                  <a href={ADMIN_SITE_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                    Administrator Portal ↗
                  </a>
                </li>
                <li><Link to="/register" className="hover:text-white">Create Teacher Account</Link></li>
                <li><Link to="/dashboard" className="hover:text-white">Teacher Dashboard</Link></li>
                <li><Link to="/security" className="hover:text-white">Security & Firewall Center</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-6 text-xs text-slate-500 flex flex-col sm:flex-row justify-between gap-2">
            <span>© 2026 AssessIQ. All rights reserved.</span>
            <span>Designed for transparent, secure academic evaluation.</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
