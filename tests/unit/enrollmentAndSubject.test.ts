import { describe, expect, it } from 'vitest';
import {
  EnrollmentNumberSchema,
  ScriptBatchUploadSchema,
  SubjectCodeSchema,
} from '../../packages/shared/src/schemas.js';

describe('Teacher Subject Code & 10-Digit Student Enrollment Schemas', () => {
  it('accepts valid 10-digit numeric enrollment numbers and rejects invalid ones', () => {
    expect(EnrollmentNumberSchema.parse('2026041001')).toBe('2026041001');
    expect(() => EnrollmentNumberSchema.parse('202604100')).toThrow();
    expect(() => EnrollmentNumberSchema.parse('20260410012')).toThrow();
    expect(() => EnrollmentNumberSchema.parse('202604ABCD')).toThrow();
  });

  it('normalizes unique teacher subject codes to uppercase', () => {
    expect(SubjectCodeSchema.parse('cs401')).toBe('CS401');
    expect(SubjectCodeSchema.parse('ma-302')).toBe('MA-302');
    expect(() => SubjectCodeSchema.parse('a')).toThrow();
  });

  it('validates multi-subject batch upload payloads cleanly', () => {
    const parsed = ScriptBatchUploadSchema.parse({
      scripts: [
        {
          examKey: 'exam-cs-2026',
          examName: 'Mid-Term Multi-Subject Exam',
          studentName: 'Arjun Mehta',
          rollNumber: '101',
          enrollmentNumber: '2026041001',
          subjectCode: 'cs401',
          subjectName: 'Data Structures',
          fileName: 'CS401_2026041001.pdf',
        },
        {
          examKey: 'exam-cs-2026',
          examName: 'Mid-Term Multi-Subject Exam',
          studentName: 'Arjun Mehta',
          rollNumber: '101',
          enrollmentNumber: '2026041001',
          subjectCode: 'ma302',
          subjectName: 'Mathematics',
          fileName: 'MA302_2026041001.pdf',
        },
      ],
    });
    expect(parsed.scripts[0].subjectCode).toBe('CS401');
    expect(parsed.scripts[1].subjectCode).toBe('MA302');
  });
});
