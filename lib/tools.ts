import { tool } from 'ai';
import { z } from 'zod';
import { ChartSpecSchema } from './chart';
import { DATABASE_GUIDE } from './databaseGuide';
import { runReadOnly } from './db';
import { checkSelectSql } from './sqlGuard';
import { mondayOrderSuggestion, monthlySales, salesDates, weeklySales } from './summaries';
import type { StepRecord } from './types';

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

/** The four tools. Every call is recorded in `steps` for "How I got this" and the output check. */
export function createTools(steps: StepRecord[]) {
  async function record<T>(tool: string, purpose: string, fn: () => Promise<T>, extra: Partial<StepRecord> = {}) {
    const t0 = Date.now();
    try {
      const output = await fn();
      const rowCount = Array.isArray((output as { rows?: unknown[] })?.rows)
        ? (output as { rows: unknown[] }).rows.length
        : undefined;
      steps.push({ tool, purpose, ms: Date.now() - t0, rowCount, output, ...extra });
      return output;
    } catch (err) {
      const message = friendlyError(err);
      steps.push({ tool, purpose, ms: Date.now() - t0, error: message, output: null, ...extra });
      return { error: message };
    }
  }

  const tools = {
    getDatabaseGuide: tool({
      description: 'Describes the sales table, column meanings and example queries. Call before writing your own query.',
      inputSchema: z.object({}),
      execute: async () => record('getDatabaseGuide', 'Read the table and column descriptions', async () => DATABASE_GUIDE),
    }),

    runStandardSummary: tool({
      description:
        'Tested reports: weekly_sales (Monday start), monthly_sales (any day in the month) and monday_order_suggestion (from the Inventory Reports: stock used, stock on hand and order quantity per item, also in packs). The page shows the full order table and an Excel button by itself.',
      inputSchema: z.object({
        report: z.enum(['weekly_sales', 'monthly_sales', 'monday_order_suggestion']),
        date: isoDate.describe('weekly: the Monday; monthly: any day in the month; order: the Monday, or the last day with data'),
      }),
      execute: async ({ report, date }) => {
        const extra: Partial<StepRecord> = {};
        return record('runStandardSummary', `${report} for ${date}`, async () => {
          if (report === 'weekly_sales') return weeklySales(date);
          const result = report === 'monthly_sales' ? await monthlySales(date) : await mondayOrderSuggestion(date);
          const hasRows = 'lines' in result ? result.lines.length > 0 : result.rows.length > 0;
          if (hasRows) extra.excel = { report, date };
          return result;
        }, extra);
      },
    }),

    runSalesQuery: tool({
      description: 'Runs one read-only SELECT on daily_sales for questions the standard summaries do not cover. Max 200 rows.',
      inputSchema: z.object({
        sql: z.string().min(1).max(2000).describe('One PostgreSQL SELECT statement'),
        purpose: z.string().min(1).max(200).describe('What this query answers, in plain words'),
      }),
      execute: async ({ sql, purpose }) => {
        const checked = checkSelectSql(sql);
        if (!checked.ok) {
          steps.push({ tool: 'runSalesQuery', purpose, sql, ms: 0, error: checked.reason, output: null });
          return { error: checked.reason };
        }
        return record('runSalesQuery', purpose, async () => ({ dataLoaded: await salesDates(), rows: await runReadOnly(checked.sql) }), { sql });
      },
    }),

    buildChart: tool({
      description: 'Returns a chart or table for the answer. Copy rows from a tool result. Use line for time, bar for items.',
      inputSchema: ChartSpecSchema,
      execute: async (spec) => record('buildChart', `${spec.type}: ${spec.title}`, async () => spec),
    }),
  };

  // Evaluation switch: TOOLS_NO_GUIDE=true removes the database guide to measure what it adds.
  if (process.env.TOOLS_NO_GUIDE === 'true') {
    const { getDatabaseGuide: _omit, ...withoutGuide } = tools;
    void _omit;
    return withoutGuide;
  }
  return tools;
}

export function friendlyError(err: unknown): string {
  // A refused connection can arrive with an empty message and only a code, so both are read.
  const code = (err as { code?: unknown } | null)?.code;
  const msg = [err instanceof Error ? err.message : String(err), typeof code === 'string' ? code : ''].join(' ').trim();
  if (/timeout|did not finish|canceling statement/i.test(msg)) return 'The query took too long. Try a narrower period.';
  if (/does not exist/i.test(msg)) return `Database error: ${msg.slice(0, 120)}`;
  if (/connect|ECONN|ENOTFOUND|EAI_AGAIN|ETIMEDOUT|password authentication|is not set/i.test(msg)) return 'The sales database is not reachable right now.';
  return `Query failed: ${msg.slice(0, 120)}`;
}
