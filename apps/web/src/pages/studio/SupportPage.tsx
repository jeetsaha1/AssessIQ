import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Send, ArrowRight } from 'lucide-react';
import { WorkspaceLayout } from '../../components/WorkspaceLayout';
import { useAppState } from '../../context/AppStateContext';

const TEACHER_GUIDE_STEPS = [
  { step: '1. Register or Sign In', link: '/login', desc: 'Access your Teacher or Administrator workspace.' },
  { step: '2. Create an Examination', link: '/examinations/create', desc: 'Enter subject, class, date, and total marks.' },
  { step: '3. Select Checking Mode', link: '/examinations/create', desc: 'Choose Easy Check, Moderate Check, or Hard Check.' },
  { step: '4. Upload Question Paper', link: '/examinations/create', desc: 'Upload PDF/images and extract questions cleanly.' },
  { step: '5. Approve Marking Scheme', link: '/examinations/create', desc: 'Review model answers & mark distribution before grading.' },
  { step: '6. Upload Answer Scripts', link: '/answer-scripts', desc: 'Map student names and roll numbers to PDFs or scans.' },
  { step: '7. Monitor Evaluation Progress', link: '/evaluation-centre', desc: 'Watch each script progress and retry any scan issues.' },
  { step: '8. Inspect Marks & Visual Errors', link: '/evaluation/exam-cs-2026/stu-arjun', desc: 'Click colour highlights directly on the handwritten scan.' },
  { step: '9. Approve Final Marks', link: '/review-pending', desc: 'Accept, edit, or reject deductions with full visibility.' },
  { step: '10. Download Final Result Sheet', link: '/results', desc: 'Export consolidated CSV, Excel, or student PDF reports.' },
];

export const SupportPage: React.FC = () => {
  const { pushToast } = useAppState();
  const [sent, setSent] = useState(false);

  return (
    <WorkspaceLayout
      title="Help & Support"
      subtitle="Step-by-step teacher guide and direct faculty support."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 saas-card p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Quick-Start Guide for Teachers</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TEACHER_GUIDE_STEPS.map((g) => (
              <Link
                key={g.step}
                to={g.link}
                className="rounded-lg border border-slate-200 p-3.5 hover:border-blue-400 hover:bg-blue-50/30 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">{g.step}</div>
                  <p className="text-xs text-slate-600 mt-1">{g.desc}</p>
                </div>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600">
                  Go to screen <ArrowRight className="h-3 w-3" />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 saas-card p-6 h-fit space-y-4">
          <h2 className="text-base font-bold text-slate-900">Contact Academic Support</h2>
          {sent ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto" />
              <div className="text-sm font-bold text-slate-900">Support Request Received</div>
              <p className="text-xs text-slate-600">Our support team will respond to your institutional email shortly.</p>
              <button type="button" onClick={() => setSent(false)} className="btn-secondary text-xs">
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSent(true);
                pushToast({ type: 'success', title: 'Support ticket submitted' });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Topic</label>
                <select className="input-field text-xs">
                  <option>Question Paper Upload Help</option>
                  <option>Handwriting Scan Quality</option>
                  <option>Result Export & Formatting</option>
                  <option>Institution Account Setup</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
                <textarea required rows={4} placeholder="Describe how we can help..." className="input-field text-xs" />
              </div>
              <button type="submit" className="btn-primary w-full text-xs">
                <Send className="h-3.5 w-3.5" /> Submit Request
              </button>
            </form>
          )}
        </div>
      </div>
    </WorkspaceLayout>
  );
};
