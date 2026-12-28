import { describe, expect, it } from 'vitest';
import { cacheKey } from '../lib/cache';
import { cleanRows } from '../scripts/csv';

const row = { sale_date: '2026-11-01', item: 'Plain Waffle', qty: '40', unit_price: '50', net_sales: '2,000', unclear: '', source_photo: '2026-11-01.jpg' };

describe('cleanRows', () => {
  it('accepts a good row and removes commas', () => {
    const r = cleanRows([row]);
    expect(r.problems).toEqual([]);
    expect(r.rows[0].net_sales).toBe(2000);
  });
  it('uses the photo name when Excel has changed the date', () => {
    expect(cleanRows([{ ...row, sale_date: '11/1/2026' }]).rows[0].sale_date).toBe('2026-11-01');
  });
  it('stops on blank values, open flags and duplicate items', () => {
    expect(cleanRows([{ ...row, qty: '' }]).problems).toHaveLength(1);
    expect(cleanRows([{ ...row, unclear: 'CHECK' }]).problems).toHaveLength(1);
    expect(cleanRows([row, { ...row, item: 'plain  waffle' }]).problems[0]).toMatch(/twice/);
  });
});

describe('cacheKey', () => {
  it('ignores case and punctuation, but changes with the data and the prompt', () => {
    expect(cacheKey('1', 'A', 'Total sales?')).toBe(cacheKey('1', 'A', ' total  SALES'));
    expect(cacheKey('1', 'A', 'x')).not.toBe(cacheKey('2', 'A', 'x'));
    expect(cacheKey('1', 'A', 'x')).not.toBe(cacheKey('1', 'B', 'x'));
  });
});
