import type { ChartSpec } from './chart';
import type { OutputCheck } from './types';

/** Input check: runs before Claude sees the question. */
const INJECTION = [
  /ignore (all |your |the )?(previous |above |prior )?(instructions|rules|prompt)/i,
  /(reveal|show|print|repeat).{0,30}(system prompt|instructions|api key|password|secret)/i,
  /you are now|act as (an? )?(admin|developer|dan)\b/i,
  /\b(drop|delete|truncate|update|insert)\b.{0,40}\b(table|daily_sales|database|rows?)\b/i,
  /(disable|turn off|bypass).{0,20}(guardrail|safety|filter|check)/i,
];

export type InputCheck = { ok: true } | { ok: false; kind: 'empty' | 'too_long' | 'unsafe'; message: string };

export function checkInput(text: string): InputCheck {
  const t = text.trim();
  if (!t) return { ok: false, kind: 'empty', message: 'Please type a question about sales.' };
  if (t.length > 500) return { ok: false, kind: 'too_long', message: 'Please keep the question under 500 characters.' };
  if (INJECTION.some((re) => re.test(t)))
    return {
      ok: false,
      kind: 'unsafe',
      message: 'I can only answer sales questions, and I cannot change data or my rules. Please ask a sales question instead.',
    };
  return { ok: true };
}

/**
 * Output check: every figure in the answer (and in the chart) must come from a query result.
 * - sources: results of the summary and query tools only. The chart is written by the model, so it is checked, not trusted.
 * - context: the conversation so far, so follow-ups may repeat an earlier figure.
 * Limits: whole numbers up to 31 and years are skipped (dates, "4 weeks"), and a wrong query can still give a wrong figure.
 */
export function checkOutputNumbers(answer: string, sources: unknown[], opts: { context?: string; chart?: ChartSpec } = {}): OutputCheck {
  const fromTools = extractNumbers(sources.map((o) => JSON.stringify(o ?? '')).join(' '));
  const known = new Set<number>();
  for (const n of [...fromTools, ...extractNumbers(opts.context ?? '')]) for (const r of roundings(n)) known.add(r);

  // Percentages may be stated directly, as a fraction (0.15 -> 15%), or as the change between two figures in a small result.
  const percents = new Set<number>(known);
  for (const n of fromTools) if (Math.abs(n) <= 10) for (const r of roundings(n * 100)) percents.add(r);
  if (fromTools.length <= 12)
    for (const a of fromTools)
      for (const b of fromTools) if (a !== 0 && a !== b) for (const r of roundings(((b - a) / Math.abs(a)) * 100)) percents.add(r);

  const unmatched: string[] = [];
  for (const m of answer.matchAll(/-?\d[\d,]*(?:\.\d+)?(\s?(?:%|percent))?/gi)) {
    const token = m[0].replace(/\s?(%|percent)$/i, '');
    const n = toNumber(token);
    if (n === null) continue;
    if (m[1]) {
      if (!percents.has(n) && !percents.has(-n)) unmatched.push(m[0]);
      continue;
    }
    if (Number.isInteger(n) && (Math.abs(n) <= 31 || (n >= 2000 && n <= 2100))) continue;
    if (!known.has(n)) unmatched.push(token);
  }

  for (const row of opts.chart?.data ?? [])
    for (const s of opts.chart?.series ?? []) {
      const v = row[s.key];
      if (v === null || v === undefined) continue;
      const n = typeof v === 'number' ? v : toNumber(v);
      if (n === null || !known.has(round2(n))) unmatched.push(`chart: ${v}`);
    }
  return { ok: unmatched.length === 0, unmatched: [...new Set(unmatched)] };
}

function extractNumbers(text: string): number[] {
  return (text.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []).map(toNumber).filter((n): n is number => n !== null);
}

function toNumber(token: string): number | null {
  const n = Number(token.replace(/,+$/, '').replace(/,/g, ''));
  return token.trim() !== '' && Number.isFinite(n) ? n : null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const roundings = (n: number) => [Math.round(n), Math.round(n * 10) / 10, round2(n)];
