import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, ScanSearch, CheckCircle2, AlertCircle } from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

const computeGrade = (pct: number) => {
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B+';
  if (pct >= 60) return 'B';
  if (pct >= 50) return 'C';
  return 'D';
};

export const StudentResultPage: React.FC = () => {
  const { studentId } = useParams();
  const { examinations, scripts, pushToast } = useAppState();

  const script = scripts.find((s) => s.id === studentId) || scripts[0];
  const exam = examinations.find((e) => e.id === script.examId) || examinations[0];

  const rows = Object.entries(script.questionMarks);
  const totalObtained = rows.reduce((a, [, v]) => a + v.final, 0);
  const totalMax = rows.reduce((a, [, v]) => a + v.max, 0);
  const pct = totalMax > 0 ? Math.round((totalObtained / totalMax) * 1000) / 10 : 0;
  const grade = computeGrade(pct);

  const handleDownloadPdf = () => {
    const content = `ASSESSIQ — INDIVIDUAL STUDENT REPORT\nStudent: ${script.studentName} | Enrollment No: ${script.enrollmentNumber} | Roll: ${script.rollNumber}\nSubject Code: ${script.subjectCode} • Examination: ${exam.name} (${exam.subject})\nTotal: ${totalObtained} / ${totalMax} (${pct}%) | Grade: ${grade}\nStatus: ${script.teacherEvaluationStatus}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${script.rollNumber}_${script.studentName.replace(/\s+/g, '_')}_Report.txt`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ type: 'success', title: 'Student Report Downloaded', description: `Saved report for ${script.studentName}.` });
  };

  return (
    <WorkspaceLayout
      title={`Student Report — ${script.studentName}`}
      subtitle={`Enrollment No: ${script.enrollmentNumber} • Roll: ${script.rollNumber} • Subject Code: ${script.subjectCode} • ${exam.name}`}
      actions={
        <>
          <Link to="/results" className="btn-secondary text-xs">
            <ArrowLeft className="h-3.5 w-3.5" /> All Results
          </Link>
          <Link to={`/evaluation/${exam.id}/${script.id}`} className="btn-secondary text-xs">
            <ScanSearch className="h-3.5 w-3.5" /> View Original Answer Script
          </Link>
          <button type="button" onClick={handleDownloadPdf} className="btn-primary text-xs">
            <Download className="h-3.5 w-3.5" /> Download PDF Report
          </button>
        </>
      }
    >
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {[
          ['Total Marks Obtained', `${totalObtained.toFixed(1)} / ${totalMax}`],
          ['Percentage', `${pct}%`],
          ['Grade', grade],
          ['Evaluation Status', script.teacherEvaluationStatus],
          ['Checking Mode', exam.mode],
        ].map(([k, v]) => (
          <div key={k} className="saas-card p-4">
            <div className="text-xs text-slate-500">{k}</div>
            <div className="text-lg font-bold text-slate-900 mt-1">{v}</div>
          </div>
        ))}
      </div>

      {/* Question-wise Breakdown Table */}
      <div className="saas-card overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Question-Wise Marks Breakdown</h2>
          <Link to={`/evaluation/${exam.id}/${script.id}`} className="text-xs font-semibold text-blue-600 hover:underline">
            View Full Evaluation
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="p-4 font-semibold">Question</th>
                <th className="p-4 font-semibold">Maximum Marks</th>
                <th className="p-4 font-semibold">Obtained Marks</th>
                <th className="p-4 font-semibold">Deducted Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {rows.map(([qNum, m]) => (
                <tr key={qNum}>
                  <td className="p-4 font-bold text-slate-900">{qNum}</td>
                  <td className="p-4">{m.max}</td>
                  <td className="p-4 font-semibold text-emerald-700">{m.final}</td>
                  <td className="p-4 text-red-600 font-medium">{(m.max - m.final).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Evaluation Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="saas-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-emerald-700">
            <CheckCircle2 className="h-4.5 w-4.5" /> Correctly Answered Concepts
          </div>
          <ul className="space-y-2 text-xs text-slate-700">
            {script.deductions.filter((d) => d.marksDeducted === 0).length > 0 ? (
              script.deductions
                .filter((d) => d.marksDeducted === 0)
                .map((d) => (
                  <li key={d.id} className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3">
                    <strong>{d.questionNumber}:</strong> {d.aiExplanation}
                  </li>
                ))
            ) : (
              <li className="text-slate-500">Core concepts demonstrated across Stack/Queue and Binary Search logic.</li>
            )}
          </ul>
        </div>

        <div className="saas-card p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-red-700">
            <AlertCircle className="h-4.5 w-4.5" /> Identified Mistakes & Suggested Improvements
          </div>
          <div className="space-y-2.5 text-xs">
            {script.deductions.filter((d) => d.marksDeducted > 0).length > 0 ? (
              script.deductions
                .filter((d) => d.marksDeducted > 0)
                .map((d) => (
                  <div key={d.id} className="rounded-lg bg-red-50/60 border border-red-200 p-3 space-y-1">
                    <div className="font-bold text-slate-900">
                      {d.questionNumber}: {d.errorIdentification} (-{d.marksDeducted} marks)
                    </div>
                    <p className="text-slate-700">{d.aiExplanation}</p>
                    <div className="text-emerald-700 font-medium">
                      <strong>Improvement:</strong> {d.expectedCorrection}
                    </div>
                  </div>
                ))
            ) : (
              <p className="text-slate-500">No major mistakes identified.</p>
            )}
          </div>
        </div>
      </div>
    </WorkspaceLayout>
  );
};
