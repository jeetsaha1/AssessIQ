import type { ZodSchema } from 'zod';
import { workerEnv } from '../config/env.js';

export type GeminiModelTier = 'fast' | 'strong';

export interface GeminiPart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string; // base64
  };
}

export interface GeminiCallRequest {
  tier: GeminiModelTier;
  systemPrompt: string;
  parts: GeminiPart[];
  temperature?: number;
}

export interface GeminiRawResponse {
  text: string;
  tokensIn: number;
  tokensOut: number;
}

export type GeminiTransport = (params: {
  model: string;
  systemPrompt: string;
  parts: GeminiPart[];
  temperature: number;
}) => Promise<GeminiRawResponse>;

export class GeminiValidationError extends Error {
  constructor(message: string, public readonly attempts: number) {
    super(message);
    this.name = 'GeminiValidationError';
  }
}

export function createHttpGeminiTransport(apiKey: string = workerEnv.GEMINI_API_KEY): GeminiTransport {
  return async ({ model, systemPrompt, parts, temperature }) => {
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured in .env');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: 'user',
          parts: parts.map((p) =>
            p.inlineData
              ? { inlineData: p.inlineData }
              : { text: p.text ?? '' }
          ),
        },
      ],
      generationConfig: {
        temperature,
        responseMimeType: 'application/json',
      },
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API error (${response.status}): ${errText}`);
    }

    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };

    const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return {
      text,
      tokensIn: json.usageMetadata?.promptTokenCount ?? 0,
      tokensOut: json.usageMetadata?.candidatesTokenCount ?? 0,
    };
  };
}

export class GeminiClient {
  constructor(
    private readonly transport: GeminiTransport = createHttpGeminiTransport(),
    private readonly models: { fast: string; strong: string } = {
      fast: workerEnv.GEMINI_MODEL_FAST,
      strong: workerEnv.GEMINI_MODEL_STRONG,
    }
  ) {}

  resolveModel(tier: GeminiModelTier): string {
    return tier === 'strong' ? this.models.strong : this.models.fast;
  }

  /**
   * Calls Gemini requesting JSON output, validates with Zod, and retries ONCE
   * with the exact validation error fed back before failing (Plan Section 4).
   */
  async generateStructured<T>(
    request: GeminiCallRequest,
    schema: ZodSchema<T>
  ): Promise<{
    data: T;
    modelUsed: string;
    attempts: number;
    tokensIn: number;
    tokensOut: number;
  }> {
    const model = this.resolveModel(request.tier);
    const temperature = request.temperature ?? 0.1;

    let totalTokensIn = 0;
    let totalTokensOut = 0;
    let lastError = 'Unknown schema validation error';

    for (let attempt = 1; attempt <= 2; attempt++) {
      const parts: GeminiPart[] =
        attempt === 1
          ? request.parts
          : [
              ...request.parts,
              {
                text: `\nYour previous JSON response failed schema validation with error:\n${lastError}\nReturn ONLY valid JSON matching the required schema.`,
              },
            ];

      const raw = await this.transport({
        model,
        systemPrompt: request.systemPrompt,
        parts,
        temperature,
      });

      totalTokensIn += raw.tokensIn;
      totalTokensOut += raw.tokensOut;

      try {
        const cleaned = raw.text
          .trim()
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/\s*```$/i, '');
        const parsedJson = JSON.parse(cleaned);
        const validated = schema.safeParse(parsedJson);

        if (validated.success) {
          return {
            data: validated.data,
            modelUsed: model,
            attempts: attempt,
            tokensIn: totalTokensIn,
            tokensOut: totalTokensOut,
          };
        }

        lastError = JSON.stringify(validated.error.flatten().fieldErrors);
      } catch (err) {
        lastError = (err as Error).message;
      }
    }

    throw new GeminiValidationError(
      `Gemini output failed schema validation after 2 attempts: ${lastError}`,
      2
    );
  }
}
