export const USER_ROLES = ['teacher', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const EXAM_STATUSES = [
  'DRAFT',
  'RUBRIC_PENDING',
  'READY',
  'GRADING',
  'REVIEW',
  'PUBLISHED',
] as const;
export type ExamStatus = (typeof EXAM_STATUSES)[number];

export const SCRIPT_STATES = [
  'UPLOADED',
  'PREPROCESSED',
  'TRANSCRIBED',
  'MAPPED',
  'EVALUATED',
  'VERIFIED',
  'READY_FOR_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'FAILED',
  'NEEDS_ATTENTION',
  'STALE',
] as const;
export type ScriptState = (typeof SCRIPT_STATES)[number];

export const CHECKING_MODES = ['easy', 'moderate', 'hard'] as const;
export type CheckingMode = (typeof CHECKING_MODES)[number];

export interface ModePolicySnapshot {
  mode: CheckingMode;
  label: string;
  conceptMatch: string;
  partialCreditMaxRatio: number;
  partialCreditRule: string;
  alternativeMethods: string;
  calculationSlips: string;
  missingUnitsNotation: string;
  extraIncorrectStatements: string;
  markGranularity: 0.5 | 0.25;
  borderlineHandling: 'student_favour' | 'nearest' | 'round_down_flag';
  dualPassTolerance: number;
}

export const MODE_POLICIES: Record<CheckingMode, ModePolicySnapshot> = {
  easy: {
    mode: 'easy',
    label: 'Easy Check',
    conceptMatch: 'Accept any wording showing the idea',
    partialCreditMaxRatio: 0.75,
    partialCreditRule: 'Generous: up to 75% of criterion for a partly correct statement',
    alternativeMethods: 'Accepted',
    calculationSlips: 'Follow-through marks; small penalty',
    missingUnitsNotation: 'No penalty',
    extraIncorrectStatements: 'Ignored unless contradicting',
    markGranularity: 0.5,
    borderlineHandling: 'student_favour',
    dualPassTolerance: 1.0,
  },
  moderate: {
    mode: 'moderate',
    label: 'Moderate Check',
    conceptMatch: 'Accept synonyms; core terms expected',
    partialCreditMaxRatio: 0.5,
    partialCreditRule: 'Up to 50% for a partly correct statement',
    alternativeMethods: 'Accepted if valid',
    calculationSlips: 'Follow-through marks; moderate penalty',
    missingUnitsNotation: 'Minor penalty if rubric lists it',
    extraIncorrectStatements: 'Penalised if contradicting',
    markGranularity: 0.5,
    borderlineHandling: 'nearest',
    dualPassTolerance: 0.5,
  },
  hard: {
    mode: 'hard',
    label: 'Hard Check',
    conceptMatch: 'Require correct technical terms',
    partialCreditMaxRatio: 0.25,
    partialCreditRule: 'Only for clearly correct sub-points, up to 25%',
    alternativeMethods: 'Accepted only if fully justified',
    calculationSlips: 'Method marks only; answer marks lost',
    missingUnitsNotation: 'Penalised as rubric states',
    extraIncorrectStatements: 'Penalised',
    markGranularity: 0.25,
    borderlineHandling: 'round_down_flag',
    dualPassTolerance: 0.25,
  },
};
