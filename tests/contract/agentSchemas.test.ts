import { describe, expect, it } from 'vitest';
import {
  AnswerMapperOutputSchema,
  EvaluationAgentOutputSchema,
  MODE_POLICIES,
  QuestionAgentOutputSchema,
  TranscriptionAgentOutputSchema,
  VerificationAgentOutputSchema,
} from '../../packages/shared/src/index.js';
import { buildEvaluationUserPrompt } from '../../packages/prompts/src/index.js';

describe('Agent Input/Output Contract Schemas', () => {
  it('validates Question Agent fixture', () => {
    const parsed = QuestionAgentOutputSchema.parse({
      questions: [
        { number: 'Q1', text: 'Define binary search.', maxMarks: 3, type: 'descriptive', choiceGroup: null },
      ],
      rubricItems: [
        {
          questionNumber: 'Q1',
          modelAnswer: 'Binary search halves a sorted array.',
          criteria: [
            { id: 'C1', description: 'Sorted array prerequisite', marks: 1, alternatives: [], commonMistakes: [] },
            { id: 'C2', description: 'O(log n) complexity', marks: 2, alternatives: [], commonMistakes: [] },
          ],
        },
      ],
    });
    expect(parsed.questions[0].maxMarks).toBe(3);
  });

  it('validates Transcription & Answer Mapper fixtures', () => {
    const t = TranscriptionAgentOutputSchema.parse({
      coverPage: { rollNo: '101', studentName: 'Arjun Mehta' },
      lines: [
        {
          lineId: 'S12-P3-L07',
          page: 3,
          text: 'time complexity is O(n)',
          box: [540, 80, 600, 760],
          confidence: 0.92,
          flags: [],
        },
      ],
    });
    expect(t.lines[0].lineId).toBe('S12-P3-L07');

    const m = AnswerMapperOutputSchema.parse({
      mappings: [{ questionId: 'Q1', lineIds: ['S12-P3-L07'] }],
      unassignedLineIds: [],
    });
    expect(m.mappings[0].lineIds).toHaveLength(1);
  });

  it('validates Evaluation & Verification fixtures and prompt data isolation', () => {
    const prompt = buildEvaluationUserPrompt({
      modePolicy: MODE_POLICIES.moderate,
      question: { id: 'Q4a', text: 'Explain binary search', maxMarks: 3 },
      criteria: [{ id: 'C2', description: 'Complexity O(log n)', marks: 2, alternatives: [], commonMistakes: [] }],
      studentLines: [{ lineId: 'S12-P3-L07', text: 'time complexity is O(n)' }],
    });
    expect(prompt).toContain('<mode_policy>');
    expect(prompt).toContain('<student_answer>');
    expect(prompt).toContain('[S12-P3-L07]');

    const evalOut = EvaluationAgentOutputSchema.parse({
      questionId: 'Q4a',
      items: [
        {
          criterionId: 'C2',
          verdict: 'incorrect',
          marksAwarded: 0,
          evidence: { lineIds: ['S12-P3-L07'], quote: 'time complexity is O(n)' },
          explanation: 'Binary search halves the range each step, giving O(log n).',
          expected: 'O(log n)',
          confidence: 0.91,
        },
      ],
      overallConfidence: 0.91,
      needsReview: false,
      reviewReason: null,
    });
    expect(evalOut.items[0].verdict).toBe('incorrect');

    const verOut = VerificationAgentOutputSchema.parse({
      verified: true,
      flags: [],
      adjustedConfidence: 0.91,
    });
    expect(verOut.verified).toBe(true);
  });
});
