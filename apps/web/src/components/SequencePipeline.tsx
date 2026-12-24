import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';

export interface SequenceStepDef {
  step: number;
  label: string;
  to: string;
}

export const WORKFLOW_SEQUENCE: SequenceStepDef[] = [
  { step: 1, label: 'Exam Details', to: '/examinations/create?step=1' },
  { step: 2, label: 'Upload Option', to: '/examinations/create?step=2' },
  { step: 3, label: 'Question Analysis', to: '/examinations/create?step=3' },
  { step: 4, label: 'Rubric', to: '/examinations/create?step=4' },
  { step: 5, label: 'Answer Copy', to: '/answer-scripts' },
  { step: 6, label: 'Answer Copy OCR', to: '/evaluation-centre' },
  { step: 7, label: 'Ans Copy Evaluation', to: '/evaluation/exam-cs-2026/stu-arjun' },
  { step: 8, label: 'CSV Generation', to: '/results' },
];

interface SequencePipelineProps {
  activeStep: number;
  onSelectSetupStep?: (stepNumber: number) => void;
}

export const SequencePipeline: React.FC<SequencePipelineProps> = ({
  activeStep,
  onSelectSetupStep,
}) => {
  return (
    <div className="mb-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {WORKFLOW_SEQUENCE.map((item) => {
          const isActive = item.step === activeStep;
          const isDone = item.step < activeStep;
          const cardClass = `p-2.5 rounded-lg border text-left text-xs font-semibold transition-all flex items-center justify-between gap-1.5 ${
            isActive
              ? 'bg-[#0B132B] text-white border-blue-500 shadow-sm'
              : isDone
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60'
              : 'bg-white dark:bg-[#111933] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-500'
          }`;

          if (onSelectSetupStep && item.step <= 4) {
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => onSelectSetupStep(item.step)}
                className={cardClass}
              >
                <span className="truncate">
                  {item.step}. {item.label}
                </span>
                {isDone && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
              </button>
            );
          }

          return (
            <Link key={item.step} to={item.to} className={cardClass}>
              <span className="truncate">
                {item.step}. {item.label}
              </span>
              {isDone && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
            </Link>
          );
        })}
      </div>
    </div>
  );
};
