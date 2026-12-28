import type { UIMessage } from 'ai';
import type { ChartSpec } from './chart';

/** One tool call, as shown to the owner under "How I got this". */
export type PublicStep = {
  tool: string;
  purpose: string;
  sql?: string;
  rowCount?: number;
  ms: number;
  error?: string;
};

/** Server-side record of a tool call. `output` is kept for the output check. */
export type StepRecord = PublicStep & { output: unknown };

export type OutputCheck = { ok: boolean; unmatched: string[] };

export type AppDataParts = {
  steps: { steps: PublicStep[] };
  check: OutputCheck;
  chart: ChartSpec;
  status: { kind: 'answer' | 'refused' | 'error'; cached: boolean; ms: number };
};

export type AppUIMessage = UIMessage<never, AppDataParts>;
