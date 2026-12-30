import { describe, expect, it } from 'vitest';
import { cacheKey } from '../lib/cache';
import { SALES_ITEMS } from '../lib/items';
import { checkSalesDay, checkStockLine, cleanInventory, cleanRows } from '../scripts/csv';

const row = { sale_date: '2026-11-01', code: 'XO', item: 'Chocolate', qty_store: '14', qty_food_panda: '4', check: '', source_photo: '2026-11-01.jpg' };

describe('item lists', () => {
  it('has the 108 printed rows with unique codes and names', () => {
    expect(SALES_ITEMS).toHaveLength(108);
    expect(new Set(SALES_ITEMS.map((x) => x.code)).size).toBe(108);
    expect(new Set(SALES_ITEMS.map((x) => x.name)).size).toBe(108);
    expect(SALES_ITEMS.filter((x) => [1, 39, 56, 69, 70, 87, 88, 108].includes(x.row)).map((x) => `${x.code} ${x.price}`)).toEqual(
      ['P 40', 'HC 90', 'BW 25', 'WXOCO 75', 'PFBC 110', 'CHCCFDC 180', 'AO-B 20', 'AO-WC 20']);
  });
});

describe('checkSalesDay', () => {
  const line = (code: string, qty: number, total: number | null, panda_qty = 0) => ({ row: null, code, qty, total, panda_qty, unclear: false });
  it('accepts a day that adds up, counting Food Panda waffles', () => {
    const r = checkSalesDay('2026-11-01', { lines: [line('XO', 14, 770, 4), line('BW', 2, 50)], gross_sales: 820, waffle_count: 18 }, 'x.jpg');
    expect(r.notes).toEqual([]);
    expect(r.rows.every((x) => x.check === '')).toBe(true);
  });
  it('marks a wrong amount, an unknown code and a day that does not add up', () => {
    const r = checkSalesDay('2026-11-10', { lines: [line('WXO', 5, 360), line('ZZZ', 1, 10)], gross_sales: 300, waffle_count: 5 }, 'x.jpg');
    expect(r.rows.map((x) => x.why)).toEqual(['5 x 60 is not 360', 'item code not on the form']);
    expect(checkSalesDay('2026-11-29', { lines: [line('XO', 1, 55)], gross_sales: 135, waffle_count: 1 }, 'x.jpg').rows[0]).toMatchObject({ check: 'CHECK', day_check: 'items add up to 55, report says 135' });
  });
});

describe('cleanRows', () => {
  it('adds Food Panda units and prices them from the list', () => {
    const r = cleanRows([row]);
    expect(r.problems).toEqual([]);
    expect(r.rows[0]).toMatchObject({ item: 'Chocolate', category: 'waffle', qty: 18, panda_qty: 4, gross_sales: 990 });
  });
  it('uses the photo name when Excel has changed the date', () => {
    expect(cleanRows([{ ...row, sale_date: '11/1/2026' }]).rows[0].sale_date).toBe('2026-11-01');
  });
  it('stops on blanks, open flags and duplicates; OK and SKIP are accepted', () => {
    expect(cleanRows([{ ...row, qty_store: '' }]).problems).toHaveLength(1);
    expect(cleanRows([{ ...row, check: 'CHECK' }]).problems).toHaveLength(1);
    expect(cleanRows([row, { ...row, code: 'xo' }]).problems[0]).toMatch(/twice/);
    expect(cleanRows([{ ...row, check: 'ok' }]).problems).toEqual([]);
    expect(cleanRows([{ ...row, check: 'SKIP' }]).rows).toEqual([]);
  });
});

describe('checkStockLine', () => {
  const line = { item: 'Famous Mix', total_opening: 56589, ending_pack: 22, ending_subpack: 635, total_ending: 44635, consumed: 11954, unclear: false };
  it('accepts a line that adds up with the real pack size', () => {
    expect(checkStockLine('2026-12-28', line, 'x', true)).toMatchObject({ used: 11954, on_hand: 44635, check: '', why: '' });
  });
  it('counts a banana as 2 servings, and ignores empty lines', () => {
    expect(checkStockLine('2026-12-24', { item: 'Banana', total_opening: 49, ending_pack: 18, ending_subpack: 0.5, total_ending: 37, consumed: 12, unclear: false }, 'x', true)?.check).toBe('');
    expect(checkStockLine('2026-12-24', { item: 'Cocoa Powder', total_opening: null, ending_pack: null, ending_subpack: null, total_ending: null, consumed: null, unclear: false }, 'x', true)).toBeNull();
  });
  it('marks the wrong chocolate total of 21 December, a Monday, but only notes it on another day', () => {
    const c = { item: 'Famous Blends Chocolate', total_opening: 79, ending_pack: 3, ending_subpack: 6, total_ending: 78, consumed: 1, unclear: false };
    expect(checkStockLine('2026-12-21', c, 'x', true)).toMatchObject({ check: 'CHECK', why: 'packs add up to 42, total ending says 78' });
    expect(checkStockLine('2026-12-20', c, 'x', false)).toMatchObject({ check: '', why: 'note: packs add up to 42, total ending says 78' });
  });
});

const stock = { inv_date: '2026-12-01', item: 'Famous Mix', used: '7000', on_hand: '40,000', check: '', source_photo: '2026-12-01-p2.jpg' };

describe('cleanInventory', () => {
  it('accepts a good row and takes the date from the photo name', () => {
    const r = cleanInventory([{ ...stock, inv_date: '12/1/2026' }]);
    expect(r.problems).toEqual([]);
    expect(r.rows[0]).toMatchObject({ inv_date: '2026-12-01', used: 7000, on_hand: 40000, unit: 'g' });
  });
  it('stops on blanks and open flags, and never reads a blank as zero', () => {
    expect(cleanInventory([{ ...stock, on_hand: '' }]).problems).toHaveLength(1);
    expect(cleanInventory([{ ...stock, check: 'CHECK' }]).problems).toHaveLength(1);
    expect(cleanInventory([{ ...stock, on_hand: '', check: 'skip' }])).toEqual({ rows: [], problems: [] });
  });
});

describe('cacheKey', () => {
  it('ignores case and punctuation, but changes with the data and the prompt', () => {
    expect(cacheKey('1', 'A', 'Total sales?')).toBe(cacheKey('1', 'A', ' total  SALES'));
    expect(cacheKey('1', 'A', 'x')).not.toBe(cacheKey('2', 'A', 'x'));
    expect(cacheKey('1', 'A', 'x')).not.toBe(cacheKey('1', 'B', 'x'));
  });
});
