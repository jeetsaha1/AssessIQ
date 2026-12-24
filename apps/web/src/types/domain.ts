export type CheckingMode = 'Easy Check' | 'Moderate Check' | 'Hard Check';

export type ScriptProcessingStatus =
  | 'Uploaded'
  | 'Processing'
  | 'Text Extracted'
  | 'Evaluating'
  | 'Verification Required'
  | 'Ready for Review'
  | 'Approved'
  | 'Failed';

export type HighlightColor = 'red' | 'yellow' | 'orange' | 'green';

export type ReviewReason =
  | 'Unreadable handwriting'
  | 'Ambiguous answer'
  | 'Uncertain deduction'
  | 'Mathematical calculation issue'
  | 'Unclear visual error location'
  | 'Inconsistent evaluation';

export interface QuestionSchemeItem {
  id: string;
  number: string;
  statement: string;
  subQuestions?: string[];
  maxMarks: number;
  type: 'Descriptive' | 'Numerical' | 'Short Answer' | 'Conceptual';
  modelAnswer: string;
  importantConcepts: string[];
  expectedExplanation: string;
  marksDistribution: string;
  acceptableAlternatives: string;
  commonMistakes: string;
}

export interface Examination {
  id: string;
  name: string;
  subject: string;
  subjectCode: string;
  isMultiSubject?: boolean;
  subjectCodes?: string[];
  classSemester: string;
  academicYear: string;
  date: string;
  maxMarks: number;
  totalQuestions: number;
  mode: CheckingMode;
  markingSchemeApproved: boolean;
  questionPaperName: string;
  questionPaperPages: number;
  status: 'Active Evaluation' | 'Awaiting Review' | 'Completed' | 'Published' | 'Draft';
  totalStudents: number;
  completedCount: number;
  pendingReviewCount: number;
  averageMarks: number;
  questions: QuestionSchemeItem[];
}

export interface VisualAnnotation {
  id: string;
  page: number;
  questionNumber: string;
  color: HighlightColor;
  /** Percentage box coordinates on the answer sheet page */
  box: { top: number; left: number; width: number; height: number };
  locationPrecision: 'exact' | 'approximate' | 'unlocated';
  label: string;
}

export interface DeductionItem {
  id: string;
  questionNumber: string;
  questionTitle: string;
  maxMarks: number;
  aiProposedMarks: number;
  teacherApprovedMarks: number;
  status: 'Correct' | 'Deduction' | 'Review Required';
  highlightColor: HighlightColor;
  annotationId: string;
  pageReference: number;
  locationPrecision: 'exact' | 'approximate' | 'unlocated';
  errorIdentification: string;
  studentStatement: string;
  aiExplanation: string;
  expectedCorrection: string;
  marksDeducted: number;
  markingCriterion: string;
  confidenceLabel: 'High Confidence' | 'Needs Verification' | 'Low Confidence';
  teacherAction: 'pending' | 'accepted' | 'edited' | 'rejected';
  teacherComment: string;
  modifiedHistory?: string;
}

export interface AnswerSheetPage {
  pageNumber: number;
  headerNote: string;
  handwrittenBlocks: {
    id: string;
    questionLabel: string;
    lines: string[];
    hasDiagram?: boolean;
    diagramCaption?: string;
  }[];
}

export interface StudentScriptEvaluation {
  id: string;
  dbId?: string;
  examId: string;
  studentName: string;
  rollNumber: string;
  enrollmentNumber: string;
  subjectCode: string;
  subjectName?: string;
  assignedTeacherEmail?: string;
  assignedTeacherName?: string;
  subjectVerified?: boolean;
  verifiedByEmail?: string;
  uploadedFile: string;
  processingStatus: ScriptProcessingStatus;
  progress: number;
  failureReason?: string;
  reviewReason?: ReviewReason;
  reviewPriority?: 'High' | 'Medium' | 'Low';
  confidenceScore: number;
  teacherEvaluationStatus: 'Pending Approval' | 'Approved' | 'Further Review Requested';
  questionMarks: Record<string, { max: number; ai: number; final: number }>;
  pages: AnswerSheetPage[];
  annotations: VisualAnnotation[];
  deductions: DeductionItem[];
}

export interface AppNotification {
  id: string;
  type:
    | 'Question paper analyzed'
    | 'Marking scheme awaiting approval'
    | 'Answer-script upload completed'
    | 'Evaluation started'
    | 'Evaluation completed'
    | 'Scripts requiring review'
    | 'Evaluation failure'
    | 'Results ready for publication';
  title: string;
  message: string;
  time: string;
  read: boolean;
  link: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  title: string;
  description?: string;
}

export interface SecurityEvent {
  id: string;
  timestamp: string;
  event: string;
  channel: 'Email' | 'Mobile SMS' | 'Google OAuth' | 'Yahoo OAuth' | 'Microsoft OAuth' | 'Web Firewall' | 'Workspace';
  status: 'Verified' | 'Blocked' | 'Alert';
  detail: string;
}

export interface ActiveSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  mobile: string;
  password?: string;
  institution: string;
  department: string;
  subjectName?: string;
  subjectCode?: string;
  role: 'Administrator' | 'Teacher';
  isPrimaryAdmin?: boolean;
  status: 'Active' | 'Suspended';
  addedBy: string;
  createdAt: string;
  lastLogin?: string;
  authProvider: string;
}

export interface AdminActivityLog {
  id: string;
  actor: string;
  actorName?: string;
  role: 'Administrator' | 'Teacher' | 'Unknown';
  action:
    | 'LOGIN_SUCCESS'
    | 'LOGIN_FAILED_PASSWORD'
    | 'USER_REGISTERED'
    | 'ADMIN_CREATED_USER'
    | 'ADMIN_CHANGED_ROLE'
    | 'ADMIN_CHANGED_STATUS';
  detail: string;
  ip?: string;
  at: string;
}


