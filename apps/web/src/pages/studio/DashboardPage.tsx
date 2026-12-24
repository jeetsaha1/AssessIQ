import React from 'react';
import { Link } from 'react-router-dom';
import {
  FilePlus2,
  FolderKanban,
  Users,
  CheckCircle2,
  Clock,
  AlertCircle,
  ArrowRight,
  Activity,
  ShieldCheck,
} from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

export const DashboardPage: React.FC = () => {
  const { examinations, scripts } = useAppState();

  const totalExams = examinations.length;
  const totalStudentsEvaluated = examinations.reduce((sum, e) => sum + e.totalStudents, 0);
  const completedEvaluations = scripts.filter(
    (s) => s.processingStatus === 'Approved' || s.processingStatus === 'Ready for Review'
  ).length;
  const pendingEvaluations = scripts.filter(
    (s) =>
      s.processingStatus === 'Evaluating' ||
      s.processingStatus === 'Text Extracted' ||
      s.processingStatus === 'Processing' ||
      s.processingStatus === 'Uploaded'
  ).length;
  const awaitingTeacherReview = scripts.filter(
    (s) => s.processingStatus === 'Ready for Review' || s.processingStatus === 'Verification Required'
  ).length;

  const overviewCards = [
    {
      label: 'Total Examinations',
      value: totalExams,
      icon: FolderKanban,
      tone: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60',
      border: 'border-t-2 border-t-blue-500',
    },
    {
      label: 'Total Students Evaluated',
      value: totalStudentsEvaluated,
      icon: Users,
      tone: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
      border: 'border-t-2 border-t-indigo-500',
    },
    {
      label: 'Evaluations Completed',
      value: completedEvaluations,
      icon: CheckCircle2,
      tone: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
      border: 'border-t-2 border-t-emerald-500',
    },
    {
      label: 'Evaluations Pending',
      value: pendingEvaluations,
      icon: Clock,
      tone: 'text-cyan-600 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60',
      border: 'border-t-2 border-t-cyan-500',
    },
    {
      label: 'Awaiting Teacher Review',
      value: awaitingTeacherReview,
      icon: AlertCircle,
      tone: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
      border: 'border-t-2 border-t-amber-500',
    },
  ];

  const distribution = [
    { range: '90–100%', count: 2, pct: 28, color: 'bg-gradient-to-r from-emerald-500 to-teal-500' },
    { range: '75–89%', count: 2, pct: 28, color: 'bg-gradient-to-r from-blue-500 to-indigo-500' },
    { range: '60–74%', count: 2, pct: 28, color: 'bg-gradient-to-r from-cyan-500 to-sky-500' },
    { range: 'Below 60%', count: 1, pct: 16, color: 'bg-gradient-to-r from-amber-500 to-orange-500' },
  ];

  return (
    <WorkspaceLayout
      title="Teacher Dashboard"
      subtitle="Overview of active examinations, evaluation status, pending teacher approvals, and student performance."
      actions={
        <Link to="/examinations/create?step=1" className="btn-primary">
          <FilePlus2 className="h-4 w-4" /> 1. Exam Details
        </Link>
      }
    >
      {/* 5 Colourful Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {overviewCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`saas-card p-4 flex items-start justify-between ${c.border}`}>
              <div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</div>
                <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">{c.value}</div>
              </div>
              <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${c.tone}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Sequential 8-Step Workflow Quick Actions */}
      <div className="saas-card p-4 mb-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Evaluation Sequence (Steps 1 → 8)
          </div>
          <Link to="/security" className="text-xs font-medium text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 hover:underline">
            <ShieldCheck className="h-3.5 w-3.5" /> Security Center
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          <Link to="/examinations/create?step=1" className="btn-primary text-xs justify-start">1. Exam Details</Link>
          <Link to="/examinations/create?step=2" className="btn-secondary text-xs justify-start">2. Upload Option</Link>
          <Link to="/examinations/create?step=3" className="btn-secondary text-xs justify-start">3. Question Analysis</Link>
          <Link to="/examinations/create?step=4" className="btn-secondary text-xs justify-start">4. Rubric</Link>
          <Link to="/answer-scripts" className="btn-secondary text-xs justify-start">5. Answer Copy</Link>
          <Link to="/evaluation-centre" className="btn-secondary text-xs justify-start">6. Answer Copy OCR</Link>
          <Link to="/evaluation/exam-cs-2026/stu-arjun" className="btn-secondary text-xs justify-start">7. Ans Copy Evaluation</Link>
          <Link to="/results" className="btn-secondary text-xs justify-start">8. CSV Generation</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 space-y-6">
          <div className="saas-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Examinations & Evaluation Status
              </h2>
              <Link to="/examinations" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {examinations.map((exam) => {
                const pct =
                  exam.totalStudents > 0 ? Math.round((exam.completedCount / exam.totalStudents) * 100) : 0;
                return (
                  <div
                    key={exam.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 p-4 space-y-3 hover:border-blue-400 dark:hover:border-blue-500 transition-colors"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-semibold text-blue-600 dark:text-blue-400">{exam.subject}</span> •{' '}
                          {exam.classSemester} • {exam.date}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">{exam.name}</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300">
                          {exam.mode}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            exam.status === 'Published'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : exam.status === 'Awaiting Review'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                              : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                          }`}
                        >
                          {exam.status}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400 mb-1">
                        <span>
                          {exam.completedCount} of {exam.totalStudents} scripts processed ({exam.pendingReviewCount}{' '}
                          awaiting review)
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link to="/evaluation-centre" className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline">
                        Evaluation Centre
                      </Link>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <Link to="/review-pending" className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline">
                        Review Queue
                      </Link>
                      <span className="text-slate-300 dark:text-slate-700">•</span>
                      <Link to="/results" className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline">
                        Results
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="saas-card p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Student Performance Overview</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">CS401 Class Average</span>
                  <span className="font-bold text-slate-900 dark:text-white">15.8 / 20 (79%)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Highest Score</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">19.5 / 20 (Diya Sharma)</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-slate-600 dark:text-slate-400">Most Missed Concept</span>
                  <span className="font-semibold text-rose-600 dark:text-rose-400">O(log n) vs O(n)</span>
                </div>
                <Link to="/analytics" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 pt-1">
                  Open Full Analytics <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            <div className="saas-card p-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Marks Distribution (Sample Batch)</h2>
              <div className="space-y-3">
                {distribution.map((d) => (
                  <div key={d.range} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-slate-700 dark:text-slate-300">{d.range}</span>
                      <span className="text-slate-500 dark:text-slate-400">{d.count} students</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${d.color}`} style={{ width: `${d.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 Columns */}
        <div className="lg:col-span-4 space-y-6">
          <div className="saas-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Pending Teacher Approvals</h2>
              <Link to="/review-pending" className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                View queue
              </Link>
            </div>
            <div className="space-y-2.5">
              {scripts
                .filter((s) => s.processingStatus === 'Ready for Review' || s.processingStatus === 'Verification Required')
                .map((s) => (
                  <Link
                    key={s.id}
                    to={`/evaluation/${s.examId}/${s.id}`}
                    className="block rounded-lg border border-slate-200 dark:border-slate-800 p-3 hover:border-blue-400 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {s.studentName} (Roll {s.rollNumber})
                      </span>
                      <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded">
                        {s.reviewPriority || 'Medium'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{s.reviewReason}</div>
                  </Link>
                ))}
            </div>
          </div>

          <div className="saas-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Recent Activities</h2>
            </div>
            <div className="space-y-3 text-xs">
              {[
                { text: 'Teacher approved Diya Sharma (Roll 102) marks: 19.5 / 20', time: '12 mins ago' },
                { text: 'Flagged Roll 103 (Rohan Verma) for faint handwriting review', time: '25 mins ago' },
                { text: 'CS401 Moderate Check marking scheme approved', time: '2 hours ago' },
                { text: 'Linear Algebra Unit II results exported safely', time: 'Yesterday' },
              ].map((act, idx) => (
                <div key={idx} className="pb-2.5 border-b border-slate-100 dark:border-slate-800 last:border-none last:pb-0">
                  <div className="text-slate-800 dark:text-slate-200 font-medium">{act.text}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{act.time}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
};
