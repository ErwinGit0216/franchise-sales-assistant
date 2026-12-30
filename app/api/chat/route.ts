import { anthropic } from '@ai-sdk/anthropic';
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  isStepCount,
  registerTelemetry,
  streamText,
  toUIMessageStream,
} from 'ai';
import { Client } from 'langsmith';
import { LangSmithTelemetry } from 'langsmith/experimental/vercel';
import { after } from 'next/server';
import { z } from 'zod';
import { cacheGet, cacheKey, cacheSet, type CachedAnswer } from '@/lib/cache';
import type { ChartSpec } from '@/lib/chart';
import { DATABASE_GUIDE } from '@/lib/databaseGuide';
import { getDataVersion } from '@/lib/db';
import { checkInput, checkOutputNumbers } from '@/lib/guardrails';
import { logEvent, redact } from '@/lib/log';
import { coverDays } from '@/lib/order';
import { getSystemPrompt } from '@/lib/prompts';
import type { MondayOrder } from '@/lib/summaries';
import { createTools } from '@/lib/tools';
import type { AppUIMessage, PublicStep, StepRecord } from '@/lib/types';

export const maxDuration = 60;

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5';
const MAX_STEPS = 6;
const SETUP = () => JSON.stringify([MODEL, getSystemPrompt(), DATABASE_GUIDE, process.env.TOOLS_NO_GUIDE, coverDays()]);
const NO_ANSWER = 'Sorry, I could not finish this answer. Please try a simpler question, such as one month or one item.';

// Tracing: only when LANGSMITH_TRACING=true and a key is set.
const tracing = process.env.LANGSMITH_TRACING === 'true' && !!process.env.LANGSMITH_API_KEY;
const lsClient = tracing ? new Client() : null;
if (lsClient) registerTelemetry(LangSmithTelemetry({ client: lsClient, projectName: process.env.LANGSMITH_PROJECT }));

const Body = z.object({ messages: z.array(z.any()).min(1).max(40) });

export async function POST(req: Request) {
  const started = Date.now();
  const requestId = generateId();

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Invalid request' }, { status: 400 });
  // Only user and assistant turns are accepted, so nobody can send their own system message.
  const messages = (parsed.data.messages as AppUIMessage[]).filter((m) => m?.role === 'user' || m?.role === 'assistant');
  const question = lastUserText(messages);
  const firstTurn = messages.filter((m) => m.role === 'user').length === 1;

  // 1. Input guardrail
  const input = checkInput(question);
  if (!input.ok) {
    logEvent({ requestId, event: 'refused', reason: input.kind, question: redact(question), ms: Date.now() - started });
    return replay({ text: input.message, steps: [] }, 'refused', false, started);
  }

  // 2. Cache (first question only, so follow-ups always use the conversation memory)
  //    The evaluation script sends x-no-cache so that every run tests the agent, not old answers.
  let key: string | null = null;
  if (firstTurn && !req.headers.has('x-no-cache')) {
    try {
      key = cacheKey(await getDataVersion(), SETUP(), question);
      const hit = await cacheGet(key);
      if (hit) {
        logEvent({ requestId, event: 'answer', cached: true, question: redact(question), ms: Date.now() - started });
        return replay(hit, 'answer', true, started);
      }
    } catch {
      key = null; // database down: carry on; the tools will report it
    }
  }

  // 3. Agent
  const steps: StepRecord[] = [];
  const stream = createUIMessageStream<AppUIMessage>({
    execute: async ({ writer }) => {
      const result = streamText({
        model: anthropic(MODEL),
        instructions: getSystemPrompt(),
        messages: await convertToModelMessages(messages),
        tools: createTools(steps),
        stopWhen: isStepCount(MAX_STEPS),
        onEnd: async ({ text }) => {
          const chart = lastChart(steps);
          const sources = steps.filter((s) => s.tool === 'runStandardSummary' || s.tool === 'runSalesQuery').map((s) => s.output);
          const check = checkOutputNumbers(text, sources, { context: conversationText(messages), chart });
          if (!text.trim()) {
            // The step limit was reached before Claude wrote an answer.
            const id = generateId();
            writer.write({ type: 'text-start', id });
            writer.write({ type: 'text-delta', id, delta: NO_ANSWER });
            writer.write({ type: 'text-end', id });
          }
          const publicSteps = steps.map(toPublic);
          const order = lastOrder(steps);
          if (order) writer.write({ type: 'data-order', data: order });
          if (chart) writer.write({ type: 'data-chart', data: chart });
          writer.write({ type: 'data-steps', data: { steps: publicSteps } });
          writer.write({ type: 'data-check', data: { ...check, hasData: steps.some((s) => (s.tool === 'runStandardSummary' || s.tool === 'runSalesQuery') && !s.error) } });
          writer.write({ type: 'data-status', data: { kind: 'answer', cached: false, ms: Date.now() - started } });
          if (key && text.trim() && check.ok && sources.length > 0 && steps.every((s) => !s.error)) await cacheSet(key, { text, chart, order, steps: publicSteps });
          logEvent({
            requestId,
            event: 'answer',
            cached: false,
            question: redact(question),
            tools: steps.map((s) => s.tool),
            toolErrors: steps.filter((s) => s.error).length,
            finished: !!text.trim(),
            outputCheck: check.ok ? 'ok' : 'flagged',
            unmatched: check.unmatched.slice(0, 5),
            ms: Date.now() - started,
          });
        },
      });
      writer.merge(toUIMessageStream({ stream: result.stream, onError: friendlyError }));
    },
    onError: friendlyError,
  });

  // Errors from Claude or the stream: log the details, show the owner a clear message.
  function friendlyError(error: unknown): string {
    logEvent({ requestId, event: 'error', error: redact(String(error), 300), ms: Date.now() - started });
    return 'Sorry, the assistant is not available right now. Please try again in a minute.';
  }

  if (lsClient) after(() => lsClient.awaitPendingTraceBatches());
  return createUIMessageStreamResponse({ stream });
}

/** Sends a fixed answer (refusal or cache hit) in the same stream format as a live answer. */
function replay(answer: CachedAnswer, kind: 'answer' | 'refused', cached: boolean, started: number) {
  const stream = createUIMessageStream<AppUIMessage>({
    execute: ({ writer }) => {
      const id = generateId();
      writer.write({ type: 'start' });
      writer.write({ type: 'text-start', id });
      writer.write({ type: 'text-delta', id, delta: answer.text });
      writer.write({ type: 'text-end', id });
      if (answer.order) writer.write({ type: 'data-order', data: answer.order });
      if (answer.chart) writer.write({ type: 'data-chart', data: answer.chart });
      writer.write({ type: 'data-steps', data: { steps: answer.steps } });
      writer.write({ type: 'data-status', data: { kind, cached, ms: Date.now() - started } });
      writer.write({ type: 'finish' });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

function lastUserText(messages: AppUIMessage[]): string {
  const last = [...messages].reverse().find((m) => m.role === 'user');
  return (last?.parts ?? [])
    .map((p) => (p.type === 'text' ? p.text : ''))
    .join(' ')
    .trim();
}

function conversationText(messages: AppUIMessage[]): string {
  return messages.flatMap((m) => m.parts ?? []).map((p) => (p.type === 'text' ? p.text : '')).join(' ');
}

function lastChart(steps: StepRecord[]): ChartSpec | undefined {
  const s = [...steps].reverse().find((x) => x.tool === 'buildChart' && !x.error);
  return s?.output as ChartSpec | undefined;
}

/** The order table is sent from the tool result, so the AI never has to copy it. */
function lastOrder(steps: StepRecord[]): MondayOrder | undefined {
  const s = [...steps].reverse().find((x) => x.excel?.report === 'monday_order_suggestion');
  return s?.output as MondayOrder | undefined;
}

function toPublic(s: StepRecord): PublicStep {
  return { tool: s.tool, purpose: s.purpose, sql: s.sql, rowCount: s.rowCount, ms: s.ms, error: s.error, excel: s.excel };
}
