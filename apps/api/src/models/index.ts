import mongoose, { Schema } from 'mongoose';
import { EXAM_STATUSES, SCRIPT_STATES, USER_ROLES } from '@aims/shared';

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    mobile: { type: String, default: '', trim: true },
    institution: { type: String, required: true, trim: true },
    department: { type: String, default: 'General Faculty', trim: true },
    subjectName: { type: String, default: '', trim: true },
    subjectCode: { type: String, trim: true, uppercase: true, sparse: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: USER_ROLES, default: 'teacher', required: true },
    isPrimaryAdmin: { type: Boolean, default: false },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    addedBy: { type: String, default: 'self' },
    lastLogin: { type: Date },
  },
  { timestamps: true }
);

const otpChallengeSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  channel: { type: String, enum: ['email', 'mobile'], required: true },
  target: { type: String, required: true },
  otpHash: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  consumed: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

const refreshTokenSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  revoked: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

const examSchema = new Schema(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true },
    subject: { type: String, required: true },
    subjectCode: { type: String, default: '', trim: true, uppercase: true },
    isMultiSubject: { type: Boolean, default: false },
    subjectCodes: { type: [String], default: [] },
    className: { type: String, required: true },
    date: { type: String, required: true },
    totalMarks: { type: Number, required: true },
    mode: { type: String, enum: ['easy', 'moderate', 'hard'], required: true },
    modePolicySnapshot: { type: Schema.Types.Mixed, required: true },
    rubricVersionId: { type: Schema.Types.ObjectId, ref: 'RubricVersion' },
    status: { type: String, enum: EXAM_STATUSES, default: 'DRAFT' },
    rosterId: { type: String },
    modelConfig: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const questionPaperSchema = new Schema({
  examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  fileKey: { type: String, required: true },
  pageCount: { type: Number, default: 1 },
  parsedAt: { type: Date },
});

const questionSchema = new Schema({
  examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  number: { type: String, required: true },
  parentId: { type: String, default: null },
  text: { type: String, required: true },
  maxMarks: { type: Number, required: true },
  type: { type: String, enum: ['mcq', 'one_word', 'numerical', 'descriptive'], required: true },
  choiceGroup: { type: Schema.Types.Mixed, default: null },
});

const rubricVersionSchema = new Schema({
  examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  version: { type: Number, required: true },
  items: { type: [Schema.Types.Mixed], default: [] },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date },
});

const scriptSchema = new Schema(
  {
    examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true },
    rollNo: { type: String, required: true },
    enrollmentNumber: { type: String, trim: true, match: /^\d{10}$/, index: true },
    subjectCode: { type: String, default: 'GENERAL', trim: true, uppercase: true, index: true },
    studentName: { type: String },
    fileKeys: { type: [String], default: [] },
    pages: { type: [Schema.Types.Mixed], default: [] },
    status: { type: String, enum: SCRIPT_STATES, default: 'UPLOADED' },
    errorInfo: { type: String },
    confidence: { type: Number, default: 0 },
  },
  { timestamps: true }
);
scriptSchema.index({ examId: 1, status: 1 });
scriptSchema.index({ examId: 1, rollNo: 1, subjectCode: 1 }, { unique: true });

const studentScriptRecordSchema = new Schema(
  {
    examKey: { type: String, required: true, trim: true, index: true },
    examName: { type: String, required: true, trim: true },
    studentName: { type: String, required: true, trim: true },
    rollNumber: { type: String, required: true, trim: true },
    enrollmentNumber: { type: String, required: true, trim: true, match: /^\d{10}$/, index: true },
    subjectCode: { type: String, required: true, trim: true, uppercase: true, index: true },
    subjectName: { type: String, default: '', trim: true },
    fileName: { type: String, required: true, trim: true },
    uploadedByEmail: { type: String, default: '', lowercase: true, trim: true },
    assignedTeacherEmail: { type: String, default: '', lowercase: true, trim: true, index: true },
    assignedTeacherName: { type: String, default: '', trim: true },
    subjectVerified: { type: Boolean, default: false },
    verifiedByEmail: { type: String, default: '', lowercase: true, trim: true },
    verifiedAt: { type: Date },
    processingStatus: { type: String, default: 'Uploaded' },
    progress: { type: Number, default: 25 },
  },
  { timestamps: true }
);
studentScriptRecordSchema.index(
  { examKey: 1, enrollmentNumber: 1, subjectCode: 1 },
  { unique: true }
);

const transcriptionSchema = new Schema({
  scriptId: { type: Schema.Types.ObjectId, ref: 'Script', required: true, unique: true },
  lines: { type: [Schema.Types.Mixed], default: [] },
  mapping: { type: [Schema.Types.Mixed], default: [] },
  modelUsed: { type: String },
  promptVersion: { type: String },
  processedImageExpiresAt: { type: Date, index: { expires: 0 } },
});

const evaluationSchema = new Schema({
  scriptId: { type: Schema.Types.ObjectId, ref: 'Script', required: true, unique: true },
  rubricVersion: { type: Number, required: true },
  modelUsed: { type: String },
  promptVersion: { type: String },
  items: { type: [Schema.Types.Mixed], default: [] },
  aiTotal: { type: Number, required: true },
  finalTotal: { type: Number, required: true },
  status: { type: String, default: 'EVALUATED' },
});

const reviewActionSchema = new Schema({
  evaluationId: { type: Schema.Types.ObjectId, ref: 'Evaluation', required: true, index: true },
  itemRef: { type: String, required: true },
  action: { type: String, required: true },
  oldValue: { type: Schema.Types.Mixed },
  newValue: { type: Schema.Types.Mixed },
  reason: { type: String },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  at: { type: Date, default: Date.now },
});

const jobSchema = new Schema({
  examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  scriptId: { type: Schema.Types.ObjectId, ref: 'Script', required: true, index: true },
  stage: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  tokensIn: { type: Number, default: 0 },
  tokensOut: { type: Number, default: 0 },
  cost: { type: Number, default: 0 },
  error: { type: String },
  startedAt: { type: Date },
  finishedAt: { type: Date },
});

const resultSchema = new Schema({
  examId: { type: Schema.Types.ObjectId, ref: 'Exam', required: true, index: true },
  scriptId: { type: Schema.Types.ObjectId, ref: 'Script', required: true, unique: true },
  rollNo: { type: String, required: true },
  perQuestionMarks: { type: Schema.Types.Mixed, default: {} },
  total: { type: Number, required: true },
  percentage: { type: Number, required: true },
  grade: { type: String, required: true },
  publishedAt: { type: Date, default: Date.now },
});

const auditLogSchema = new Schema({
  actor: { type: String, required: true },
  action: { type: String, required: true },
  entity: { type: String, required: true },
  before: { type: Schema.Types.Mixed },
  after: { type: Schema.Types.Mixed },
  ip: { type: String },
  at: { type: Date, default: Date.now, immutable: true },
});

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
export const OtpChallengeModel = mongoose.models.OtpChallenge || mongoose.model('OtpChallenge', otpChallengeSchema);
export const RefreshTokenModel = mongoose.models.RefreshToken || mongoose.model('RefreshToken', refreshTokenSchema);
export const ExamModel = mongoose.models.Exam || mongoose.model('Exam', examSchema);
export const QuestionPaperModel = mongoose.models.QuestionPaper || mongoose.model('QuestionPaper', questionPaperSchema);
export const QuestionModel = mongoose.models.Question || mongoose.model('Question', questionSchema);
export const RubricVersionModel = mongoose.models.RubricVersion || mongoose.model('RubricVersion', rubricVersionSchema);
export const ScriptModel = mongoose.models.Script || mongoose.model('Script', scriptSchema);
export const StudentScriptRecordModel =
  mongoose.models.StudentScriptRecord ||
  mongoose.model('StudentScriptRecord', studentScriptRecordSchema);
export const TranscriptionModel = mongoose.models.Transcription || mongoose.model('Transcription', transcriptionSchema);
export const EvaluationModel = mongoose.models.Evaluation || mongoose.model('Evaluation', evaluationSchema);
export const ReviewActionModel = mongoose.models.ReviewAction || mongoose.model('ReviewAction', reviewActionSchema);
export const JobModel = mongoose.models.Job || mongoose.model('Job', jobSchema);
export const ResultModel = mongoose.models.Result || mongoose.model('Result', resultSchema);
export const AuditLogModel = mongoose.models.AuditLog || mongoose.model('AuditLog', auditLogSchema);
