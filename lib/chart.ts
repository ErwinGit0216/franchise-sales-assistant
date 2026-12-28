import { z } from 'zod';

/** Structured chart output. Claude fills this in; Zod checks it before it is drawn. */
export const ChartSpecSchema = z.object({
  type: z.enum(['line', 'bar', 'table']).describe('line for trends over time, bar for comparing items, table for exact figures'),
  title: z.string().min(1).max(120),
  xKey: z.string().min(1).describe('Column used for the x-axis or first table column, e.g. "month" or "item"'),
  series: z
    .array(z.object({ key: z.string().min(1), label: z.string().min(1).max(60) }))
    .min(1)
    .max(4)
    .describe('Numeric columns to plot'),
  data: z
    .array(z.record(z.string(), z.union([z.string(), z.number(), z.null()])))
    .min(1)
    .max(60)
    .describe('Rows copied from a tool result. Do not invent values.'),
});

export type ChartSpec = z.infer<typeof ChartSpecSchema>;
