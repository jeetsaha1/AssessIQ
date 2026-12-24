import { z } from 'zod';
import { CHECKING_MODES, USER_ROLES } from './constants.js';

export const SubjectCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,20}$/, 'Subject code must be 3–20 alphanumeric or hyphen characters');

export const EnrollmentNumberSchema = z
  .string()
  .trim()
  .regex(/^\d{10}$/, 'Student enrollment number must be exactly 10 digits');

export const RegisterSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  mobile: z.string().trim().max(20).optional().default(''),
  institution: z.string().trim().min(2).max(150),
  department: z.string().trim().max(150).optional().default('General Faculty'),
  subjectName: z.string().trim().max(120).optional().default(''),
  subjectCode: z.union([SubjectCodeSchema, z.literal('')]).optional().default(''),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/, 'Password must include an uppercase letter')
    .regex(/[0-9]/, 'Password must include a number'),
});

export const LoginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
  portal: z.enum(['teacher', 'admin']).optional().default('teacher'),
});

export const AdminCreateUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().toLowerCase(),
  mobile: z.string().trim().max(20).optional().default(''),
  department: z.string().trim().min(2).max(150),
  subjectName: z.string().trim().max(120).optional().default(''),
  subjectCode: z.union([SubjectCodeSchema, z.literal('')]).optional().default(''),
  role: z.enum(USER_ROLES),
  temporaryPassword: z.string().min(8).max(128).optional(),
});

export const ScriptBatchUploadItemSchema = z.object({
  examKey: z.string().trim().min(1).max(120),
  examName: z.string().trim().min(1).max(200),
  studentName: z.string().trim().min(1).max(120),
  rollNumber: z.string().trim().min(1).max(40),
  enrollmentNumber: EnrollmentNumberSchema,
  subjectCode: SubjectCodeSchema,
  subjectName: z.string().trim().max(120).optional().default(''),
  fileName: z.string().trim().min(1).max(240),
});

export const ScriptBatchUploadSchema = z.object({
  scripts: z.array(ScriptBatchUploadItemSchema).min(1).max(200),
});

export const CreateExamSchema = z.object({
  name: z.string().trim().min(3).max(200),
  subject: z.string().trim().min(2).max(120),
  className: z.string().trim().min(1).max(120),
  date: z.string().min(4).max(30),
  totalMarks: z.number().positive().max(1000),
  mode: z.enum(CHECKING_MODES),
});

export const QuestionTypeSchema = z.enum(['mcq', 'one_word', 'numerical', 'descriptive']);

export const ParsedQuestionSchema = z.object({
  number: z.string().min(1),
  parentId: z.string().nullable().optional(),
  text: z.string().min(1),
  maxMarks: z.number().positive(),
  type: QuestionTypeSchema,
  choiceGroup: z
    .object({
      groupId: z.string(),
      attemptRequired: z.number().int().positive(),
      totalInGroup: z.number().int().positive(),
      strategy: z.enum(['best_n', 'first_n']).default('best_n'),
    })
    .nullable()
    .optional(),
});

export const QuestionAgentOutputSchema = z.object({
  questions: z.array(ParsedQuestionSchema).min(1),
  rubricItems: z
    .array(
      z.object({
        questionNumber: z.string().min(1),
        modelAnswer: z.string().min(1),
        criteria: z
          .array(
            z.object({
              id: z.string().min(1),
              description: z.string().min(1),
              marks: z.number().nonnegative(),
              alternatives: z.array(z.string()).default([]),
              commonMistakes: z.array(z.string()).default([]),
            })
          )
          .min(1),
      })
    )
    .min(1),
});

export const BoundingBoxSchema = z.tuple([
  z.number().min(0).max(1000), // ymin
  z.number().min(0).max(1000), // xmin
  z.number().min(0).max(1000), // ymax
  z.number().min(0).max(1000), // xmax
]);

export const TranscriptionLineSchema = z.object({
  lineId: z.string().min(3),
  page: z.number().int().positive(),
  text: z.string(),
  box: BoundingBoxSchema,
  confidence: z.number().min(0).max(1),
  flags: z.array(z.enum(['DIAGRAM', 'ILLEGIBLE', 'LOW_CONFIDENCE', 'INJECTION_PHRASE'])).default([]),
});

export const TranscriptionAgentOutputSchema = z.object({
  coverPage: z
    .object({
      rollNo: z.string().nullable().optional(),
      studentName: z.string().nullable().optional(),
    })
    .optional(),
  lines: z.array(TranscriptionLineSchema),
});

export const AnswerMapperOutputSchema = z.object({
  mappings: z.array(
    z.object({
      questionId: z.string().min(1),
      lineIds: z.array(z.string()),
    })
  ),
  unassignedLineIds: z.array(z.string()).default([]),
});

export const VerdictSchema = z.enum(['correct', 'partial', 'incorrect', 'missing']);

export const DeductionCardSchema = z.object({
  questionId: z.string().min(1),
  criterionId: z.string().min(1),
  marksAvailable: z.number().nonnegative(),
  marksAwarded: z.number().nonnegative(),
  verdict: VerdictSchema,
  evidence: z.object({
    lineIds: z.array(z.string()),
    quote: z.string(),
  }),
  explanation: z.string().min(1),
  expected: z.string().min(1),
  confidence: z.number().min(0).max(1),
  needsReview: z.boolean().default(false),
});

export const EvaluationAgentOutputSchema = z.object({
  questionId: z.string().min(1),
  items: z.array(
    z.object({
      criterionId: z.string().min(1),
      verdict: VerdictSchema,
      marksAwarded: z.number().nonnegative(),
      evidence: z.object({
        lineIds: z.array(z.string()),
        quote: z.string(),
      }),
      explanation: z.string().min(1),
      expected: z.string().min(1),
      confidence: z.number().min(0).max(1),
    })
  ),
  overallConfidence: z.number().min(0).max(1),
  needsReview: z.boolean(),
  reviewReason: z.string().nullable().optional(),
});

export const VerificationAgentOutputSchema = z.object({
  verified: z.boolean(),
  flags: z.array(z.string()),
  adjustedConfidence: z.number().min(0).max(1),
});

/** Principle P1 & Stage S4: Criteria marks must sum exactly to question maxMarks. */
export function validateCriteriaMarksSum(
  questionMaxMarks: number,
  criteria: Array<{ marks: number }>
): { valid: boolean; sum: number } {
  const sum = Number(criteria.reduce((acc, c) => acc + c.marks, 0).toFixed(4));
  const valid = Math.abs(sum - questionMaxMarks) < 0.001;
  return { valid, sum };
}
