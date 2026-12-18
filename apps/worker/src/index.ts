import { Redis } from 'ioredis';
import { workerEnv } from './config/env.js';
import { GeminiClient } from './gemini/geminiClient.js';

export async function startWorker(): Promise<void> {
  const gemini = new GeminiClient();
  console.info(
    `[AssessIQ Worker] Initialized (FAST=${gemini.resolveModel('fast')}, STRONG=${gemini.resolveModel('strong')})`
  );

  const redis = new Redis(workerEnv.REDIS_URL, {
    maxRetriesPerRequest: null,
    lazyConnect: true,
  });

  try {
    await redis.connect();
    await redis.ping();
    console.info(`[AssessIQ Worker] Connected to Redis at ${workerEnv.REDIS_URL}`);
  } catch (err) {
    console.warn(
      `[AssessIQ Worker] Redis not reachable at ${workerEnv.REDIS_URL} (${(err as Error).message}). Start Redis via docker compose up -d.`
    );
  }
}

if (process.argv[1]?.endsWith('index.ts') || process.argv[1]?.endsWith('index.js')) {
  startWorker().catch((err) => {
    console.error('[AssessIQ Worker] Fatal error:', err);
    process.exit(1);
  });
}
