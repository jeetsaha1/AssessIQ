import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { GeminiClient, GeminiValidationError } from '../../apps/worker/src/gemini/geminiClient.js';

const SampleSchema = z.object({
  verdict: z.enum(['correct', 'incorrect']),
  marks: z.number().min(0).max(5),
});

describe('GeminiClient Schema Validation & Retry Wrapper', () => {
  it('returns validated JSON on first valid response', async () => {
    const client = new GeminiClient(
      async () => ({
        text: JSON.stringify({ verdict: 'correct', marks: 5 }),
        tokensIn: 120,
        tokensOut: 25,
      }),
      { fast: 'gemini-fast-test', strong: 'gemini-strong-test' }
    );

    const res = await client.generateStructured(
      { tier: 'strong', systemPrompt: 'Judge', parts: [{ text: 'Q1' }] },
      SampleSchema
    );

    expect(res.data).toEqual({ verdict: 'correct', marks: 5 });
    expect(res.modelUsed).toBe('gemini-strong-test');
    expect(res.attempts).toBe(1);
    expect(res.tokensIn).toBe(120);
  });

  it('retries once feeding validation error back when first output fails schema', async () => {
    let callCount = 0;
    let sawErrorFeedback = false;

    const client = new GeminiClient(async ({ parts }) => {
      callCount += 1;
      if (callCount === 1) {
        return { text: '{"verdict": "invalid_enum", "marks": 99}', tokensIn: 100, tokensOut: 20 };
      }
      sawErrorFeedback = parts.some((p) => p.text?.includes('failed schema validation'));
      return { text: '```json\n{"verdict": "incorrect", "marks": 2}\n```', tokensIn: 130, tokensOut: 22 };
    });

    const res = await client.generateStructured(
      { tier: 'fast', systemPrompt: 'Judge', parts: [{ text: 'Q2' }] },
      SampleSchema
    );

    expect(callCount).toBe(2);
    expect(sawErrorFeedback).toBe(true);
    expect(res.attempts).toBe(2);
    expect(res.data).toEqual({ verdict: 'incorrect', marks: 2 });
    expect(res.tokensIn).toBe(230);
  });

  it('throws GeminiValidationError if both attempts fail schema validation', async () => {
    const client = new GeminiClient(async () => ({
      text: 'not valid json at all',
      tokensIn: 50,
      tokensOut: 10,
    }));

    await expect(
      client.generateStructured(
        { tier: 'strong', systemPrompt: 'Judge', parts: [{ text: 'Q3' }] },
        SampleSchema
      )
    ).rejects.toThrow(GeminiValidationError);
  });
});
