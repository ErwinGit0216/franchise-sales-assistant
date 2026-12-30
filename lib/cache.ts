import { Redis } from '@upstash/redis';
import { createHash } from 'node:crypto';
import type { ChartSpec } from './chart';
import type { MondayOrder } from './summaries';
import type { PublicStep } from './types';

/** Exact-match response cache for first questions in a chat.
 *  Key = data version + setup (model, prompt, guide) + normalized question.
 *  Re-importing data or changing a prompt therefore never returns an old answer. TTL 7 days. */
export type CachedAnswer = { text: string; chart?: ChartSpec; order?: MondayOrder; steps: PublicStep[] };

const TTL_SECONDS = 60 * 60 * 24 * 7;
let redis: Redis | null | undefined;

function client(): Redis | null {
  if (redis === undefined) {
    redis =
      process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? Redis.fromEnv() : null;
  }
  return redis;
}

const hash = (s: string) => createHash('sha256').update(s).digest('hex');

export function cacheKey(dataVersion: string, setup: string, question: string) {
  const normalized = question.toLowerCase().replace(/\s+/g, ' ').replace(/[?.!]+$/, '').trim();
  return `fsa:v${dataVersion}:${hash(setup).slice(0, 12)}:${hash(normalized).slice(0, 32)}`;
}

export async function cacheGet(key: string): Promise<CachedAnswer | null> {
  const r = client();
  if (!r) return null;
  try {
    return (await r.get<CachedAnswer>(key)) ?? null;
  } catch {
    return null; // a cache failure must never break the answer
  }
}

export async function cacheSet(key: string, value: CachedAnswer): Promise<void> {
  const r = client();
  if (!r) return;
  try {
    await r.set(key, value, { ex: TTL_SECONDS });
  } catch {
    /* ignore */
  }
}
