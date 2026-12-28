import { describe, expect, it } from 'vitest';
import { ChartSpecSchema } from '../lib/chart';

describe('ChartSpecSchema', () => {
  it('accepts a valid line chart', () => {
    const r = ChartSpecSchema.safeParse({ type: 'line', title: 'Monthly sales', xKey: 'month', series: [{ key: 'sales', label: 'Sales (₱)' }],
      data: [{ month: '2026-11', sales: 120000 }, { month: '2026-12', sales: 138000 }] });
    expect(r.success).toBe(true);
  });
  it('rejects an unknown chart type and empty data', () => {
    expect(ChartSpecSchema.safeParse({ type: 'pie', title: 'x', xKey: 'a', series: [{ key: 'b', label: 'b' }], data: [{ a: 1 }] }).success).toBe(false);
    expect(ChartSpecSchema.safeParse({ type: 'bar', title: 'x', xKey: 'a', series: [{ key: 'b', label: 'b' }], data: [] }).success).toBe(false);
  });
});
