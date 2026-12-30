import type { UIMessage } from 'ai';
import type { ChartSpec } from './chart';
import type { MondayOrder } from './summaries';

/** One tool call, as shown to the owner under "How I got this". */
export type PublicStep = {
  tool: string;
  purpose: string;
  sql?: string;
  rowCount?: number;
  ms: number;
  error?: string;
  /** Set when the report can be downloaded as an Excel file. */
  excel?: { report: 'monday_order_suggestion' | 'monthly_sales'; date: string };
};

/** Server-side record of a tool call. `output` is kept for the output check. */
export type StepRecord = PublicStep & { output: unknown };

/** hasData is false when no query returned anything, so there was nothing to check the numbers against. */
export type OutputCheck = { ok: boolean; unmatched: string[]; hasData?: boolean };

export type AppDataParts = {
  steps: { steps: PublicStep[] };
  check: OutputCheck;
  chart: ChartSpec;
  order: MondayOrder;
  status: { kind: 'answer' | 'refused' | 'error'; cached: boolean; ms: number };
};

export type AppUIMessage = UIMessage<never, AppDataParts>;
