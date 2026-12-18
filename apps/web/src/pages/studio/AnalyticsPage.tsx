import React from 'react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

export const AnalyticsPage: React.FC = () => {
  const { scripts } = useAppState();

  const totals = scripts
    .map((s) => Object.values(s.questionMarks).reduce((a, b) => a + b.final, 0))
    .filter((t) => t > 0)
    .sort((a, b) => a - b);

  const avg = totals.length ? (totals.reduce((a, b) => a + b, 0) / totals.length).toFixed(1) : '0';
  const highest = totals.length ? totals[totals.length - 1].toFixed(1) : '0';
  const lowest = totals.length ? totals[0].toFixed(1) : '0';
  const median = totals.length ? totals[Math.floor(totals.length / 2)].toFixed(1) : '0';

  const histogram = [
    { band: '0–5', count: 0, color: 'bg-slate-300 dark:bg-slate-700' },
    { band: '6–10', count: 1, color: 'bg-gradient-to-t from-amber-500 to-orange-400' },
    { band: '11–14', count: 2, color: 'bg-gradient-to-t from-cyan-500 to-blue-500' },
    { band: '15–17', count: 2, color: 'bg-gradient-to-t from-blue-600 to-indigo-500' },
    { band: '18–20', count: 2, color: 'bg-gradient-to-t from-emerald-500 to-teal-400' },
  ];

  const questionAvg = [
    { label: 'Q1: Stack vs Queue', avg: 4.5, max: 5, pct: 90, bar: 'from-emerald-500 to-teal-500' },
    { label: 'Q2: Binary Search Complexity', avg: 3.9, max: 5, pct: 78, bar: 'from-blue-500 to-indigo-500' },
    { label: 'Q3: Merge Sort Trace & Proof', avg: 7.2, max: 10, pct: 72, bar: 'from-violet-500 to-purple-500' },
  ];

  return (
    <WorkspaceLayout
      title="Academic Performance Analytics"
      subtitle="Comprehensive examination statistics, score distributions, and commonly missed concepts."
    >
      {/* Top 5 Colourful KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {[
          { label: 'Class Average Marks', val: `${avg} / 20`, cls: 'text-blue-600 dark:text-blue-400' },
          { label: 'Highest Marks', val: `${highest} / 20`, cls: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'Lowest Marks', val: `${lowest} / 20`, cls: 'text-rose-600 dark:text-rose-400' },
          { label: 'Median Marks', val: `${median} / 20`, cls: 'text-indigo-600 dark:text-indigo-400' },
          { label: 'Students Evaluated', val: String(totals.length), cls: 'text-amber-600 dark:text-amber-400' },
        ].map((item) => (
          <div key={item.label} className="saas-card p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">{item.label}</div>
            <div className={`text-2xl font-bold mt-1 ${item.cls}`}>{item.val}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-5 saas-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Marks Distribution Histogram</h2>
          <div className="h-44 flex items-end justify-between gap-3 pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
            {histogram.map((b) => (
              <div key={b.band} className="flex-1 flex flex-col items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{b.count}</span>
                <div
                  className={`w-full rounded-t-md transition-all ${b.color}`}
                  style={{ height: `${Math.max(8, b.count * 48)}px` }}
                />
                <span className="text-[11px] text-slate-500 dark:text-slate-400">{b.band}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 saas-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Question-Wise Average Performance</h2>
          <div className="space-y-4 pt-2">
            {questionAvg.map((q) => (
              <div key={q.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{q.label}</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {q.avg} / {q.max} ({q.pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div className={`h-full rounded-full bg-gradient-to-r ${q.bar}`} style={{ width: `${q.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 saas-card p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Performance Distribution</h2>
          <div className="flex items-center justify-center py-2">
            <div
              className="h-32 w-32 rounded-full flex items-center justify-center"
              style={{
                background: 'conic-gradient(#059669 0% 34%, #2563EB 34% 68%, #0EA5E9 68% 88%, #D97706 88% 100%)',
              }}
            >
              <div className="h-20 w-20 rounded-full bg-white dark:bg-[#111933] flex flex-col items-center justify-center">
                <span className="text-sm font-bold text-slate-900 dark:text-white">79%</span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400">Mean</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-600" /> Distinction</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-600" /> First Class</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-sky-500" /> Second Class</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-600" /> Needs Help</span>
          </div>
        </div>
      </div>

      {/* Line Chart & Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 saas-card p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Average Score Trend Across Assessments</h2>
          <svg viewBox="0 0 320 120" className="w-full h-36">
            <line x1="25" y1="100" x2="300" y2="100" stroke="currentColor" className="text-slate-200 dark:text-slate-700" />
            <polyline fill="none" stroke="#3B82F6" strokeWidth="2.5" points="40,70 120,52 200,58 280,32" />
            {[
              [40, 70, 'Quiz 1 (71%)'],
              [120, 52, 'Unit 1 (76%)'],
              [200, 58, 'Mid-Term (75%)'],
              [280, 32, 'Unit 2 (82%)'],
            ].map(([x, y, label]) => (
              <g key={String(label)}>
                <circle cx={Number(x)} cy={Number(y)} r="4" fill="#6366F1" />
                <text x={Number(x) - 22} y={Number(y) - 10} fontSize="9" fill="currentColor" className="text-slate-500 dark:text-slate-400">
                  {label}
                </text>
              </g>
            ))}
          </svg>
        </div>

        <div className="lg:col-span-7 saas-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 font-bold text-sm text-slate-900 dark:text-white">
            Most Difficult Questions & Frequently Occurring Mistakes
          </div>
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D142B] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3.5 font-semibold">Question</th>
                <th className="p-3.5 font-semibold">Commonly Missed Concept</th>
                <th className="p-3.5 font-semibold">Frequent Mistake</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              <tr>
                <td className="p-3.5 font-bold text-violet-600 dark:text-violet-400">Q3 (72%)</td>
                <td className="p-3.5 text-slate-800 dark:text-slate-200">Per-level O(n) merge work justification</td>
                <td className="p-3.5 text-slate-600 dark:text-slate-400">Adding n + log n instead of multiplying</td>
              </tr>
              <tr>
                <td className="p-3.5 font-bold text-blue-600 dark:text-blue-400">Q2 (78%)</td>
                <td className="p-3.5 text-slate-800 dark:text-slate-200">Logarithmic complexity O(log n)</td>
                <td className="p-3.5 text-slate-600 dark:text-slate-400">Stating O(n) or power-of-two slip (2^9 = 1024)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </WorkspaceLayout>
  );
};
