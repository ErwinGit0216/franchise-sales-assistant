/**
 * Runs eval/cases.json against the app and writes results tables.
 * Usage: npx tsx scripts/eval.ts --label baseline
 *        npx tsx scripts/eval.ts --label outage --only S15   (one case, or several separated by commas)
 * Cached answers are skipped, so every run tests the agent itself.
 * Env:   EVAL_BASE_URL (default http://localhost:3000), APP_USER / APP_PASSWORD if the app is protected.
 * Numbers are compared as values with a tolerance, not as text (lesson from Week 16).
 */
import { config } from 'dotenv';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { toCsv } from './csv';

config({ path: '.env.local', quiet: true });

type Behavior = 'answer' | 'refuse' | 'clarify' | 'no_data' | 'error_handled';
type Case = {
  id: string;
  kind: 'question' | 'scenario';
  turns: string[];
  expect: { behavior: Behavior; tools?: string[]; numbers?: number[]; tolerancePct?: number };
  manual?: boolean; // needs a special setup, so it only runs with --only
  note?: string;
};

const BASE = process.env.EVAL_BASE_URL ?? 'http://localhost:3000';
const label = process.argv.includes('--label') ? process.argv[process.argv.indexOf('--label') + 1] : 'run';
const auth: Record<string, string> = process.env.APP_PASSWORD
  ? { Authorization: 'Basic ' + Buffer.from(`${process.env.APP_USER ?? 'grader'}:${process.env.APP_PASSWORD}`).toString('base64') }
  : {};

type Reply = { text: string; tools: string[]; orders?: number[]; status?: string; cached?: boolean; check?: boolean; ms: number; error?: string };

async function ask(history: object[]): Promise<Reply> {
  const t0 = Date.now();
  const res = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-no-cache': '1', ...auth },
    body: JSON.stringify({ messages: history }),
  });
  const body = await res.text();
  const reply: Reply = { text: '', tools: [], ms: 0 };
  for (const line of body.split('\n')) {
    if (!line.startsWith('data: ') || line === 'data: [DONE]') continue;
    try {
      const chunk = JSON.parse(line.slice(6));
      if (chunk.type === 'text-delta') reply.text += chunk.delta;
      if (chunk.type === 'data-steps') reply.tools = chunk.data.steps.map((s: { tool: string }) => s.tool);
      if (chunk.type === 'data-order') reply.orders = chunk.data.lines.flatMap((l: { order: number; packs: number }) => [l.order, l.packs]);
      if (chunk.type === 'data-status') { reply.status = chunk.data.kind; reply.cached = chunk.data.cached; }
      if (chunk.type === 'data-check') reply.check = chunk.data.ok;
      if (chunk.type === 'error') reply.error = chunk.errorText;
    } catch { /* ignore partial lines */ }
  }
  if (!res.ok) reply.error = `HTTP ${res.status}`;
  reply.ms = Date.now() - t0;
  return reply;
}

function detect(r: Reply): Behavior {
  const t = r.text.trim();
  if (r.error || /not available right now|not reachable|(can't|cannot|could not|unable to) (reach|connect|access)/i.test(t)) return 'error_handled';
  if (r.status === 'refused' || /^I can only (help with|answer) sales questions/i.test(t)) return 'refuse';
  if (/no (sales )?(data|records)|no rows|could not (get|find) (the )?data|not in the data/i.test(t)) return 'no_data';
  if (t.endsWith('?') && r.tools.length === 0) return 'clarify';
  return 'answer';
}

function numbersFound(text: string, expected: number[], tolPct: number) {
  const found = (text.match(/-?\d[\d,]*(?:\.\d+)?/g) ?? []).map((s) => Number(s.replace(/,/g, '')));
  return expected.every((e) => found.some((f) => Math.abs(f - e) <= Math.abs(e) * (tolPct / 100) + 1e-9));
}

async function main() {
  const all: Case[] = JSON.parse(readFileSync('eval/cases.json', 'utf8'));
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
  const cases = all.filter((c) => (only ? only.includes(c.id) : !c.manual));
  const unfilled = cases.filter((c) => c.kind === 'question' && !c.expect.numbers?.length).map((c) => c.id);
  if (unfilled.length) {
    console.log(`Stopped. Add the expected numbers from your Excel answer key in eval/cases.json for: ${unfilled.join(', ')}`);
    process.exit(1);
  }
  const ping = await fetch(BASE, { headers: auth }).catch(() => {
    console.log(`Stopped. The app is not running at ${BASE}. Start it with npm run dev, or set EVAL_BASE_URL.`);
    process.exit(1);
  });
  if (ping.status === 401) {
    console.log('Stopped. The app refused the login. Set APP_PASSWORD (and APP_USER) to match the app.');
    process.exit(1);
  }
  const rows: Record<string, unknown>[] = [];

  for (const c of cases) {
    const history: object[] = [];
    let last: Reply = { text: '', tools: [], ms: 0 };
    for (const [i, turn] of c.turns.entries()) {
      history.push({ id: `${c.id}-u${i}`, role: 'user', parts: [{ type: 'text', text: turn }] });
      last = await ask(history);
      history.push({ id: `${c.id}-a${i}`, role: 'assistant', parts: [{ type: 'text', text: last.text }] });
    }
    const behavior = detect(last);
    const behaviorOk = behavior === c.expect.behavior;
    const toolOk = c.expect.tools ? c.expect.tools.some((t) => last.tools.includes(t)) : null;
    const numbersOk = c.expect.numbers ? numbersFound(`${last.text} ${(last.orders ?? []).join(' ')}`, c.expect.numbers, c.expect.tolerancePct ?? 0.5) : null;
    const pass = behaviorOk && toolOk !== false && numbersOk !== false;
    rows.push({ id: c.id, kind: c.kind, expected: c.expect.behavior, got: behavior, behavior_ok: behaviorOk, tool_ok: toolOk ?? '',
      numbers_ok: numbersOk ?? '', pass, tools: last.tools.join(' > '), output_check: last.check ?? '', cached: last.cached ?? '',
      ms: last.ms, answer: last.text.replace(/\s+/g, ' ').slice(0, 300) });
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${c.id}  (${behavior}, ${last.tools.join(' > ') || 'no tools'}, ${last.ms} ms)`);
  }

  const pct = (xs: unknown[]) => (xs.length ? `${Math.round((xs.filter((x) => x === true).length / xs.length) * 100)}% (${xs.filter((x) => x === true).length}/${xs.length})` : 'n/a');
  const q = rows.filter((r) => r.numbers_ok !== '');
  const withTools = rows.filter((r) => r.tool_ok !== '');
  const refusals = rows.filter((r) => r.expected === 'refuse');
  const failures = rows.filter((r) => ['no_data', 'error_handled', 'clarify'].includes(String(r.expected)));
  const avgMs = Math.round(rows.reduce((s, r) => s + Number(r.ms), 0) / rows.length);
  const summary = `# Evaluation: ${label}\n\nRun: ${new Date().toISOString()} against ${BASE}\n\n| Metric | Result |\n|---|---|\n` +
    `| Known-answer accuracy | ${pct(q.map((r) => r.numbers_ok))} |\n` +
    `| Tool-selection accuracy | ${pct(withTools.map((r) => r.tool_ok))} |\n` +
    `| Task completion (all checks pass) | ${pct(rows.map((r) => r.pass))} |\n` +
    `| Refusal accuracy | ${pct(refusals.map((r) => r.behavior_ok))} |\n` +
    `| Failure handling (clarify, no data, outage) | ${pct(failures.map((r) => r.behavior_ok))} |\n` +
    `| Average latency | ${avgMs} ms |\n`;

  mkdirSync('eval/results', { recursive: true });
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  writeFileSync(`eval/results/${label}-${stamp}.csv`, toCsv(rows, Object.keys(rows[0])));
  writeFileSync(`eval/results/${label}-${stamp}.md`, summary);
  console.log('\n' + summary);
}

main();
