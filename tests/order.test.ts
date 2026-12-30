import { describe, expect, it } from 'vitest';
import { coverDays, suggestOrder } from '../lib/order';

const row = (item: string, used: number, onHand: number, days = 28) => ({ item, used, onHand, days, onHandDate: '2026-12-28' });

describe('suggestOrder', () => {
  it('matches the worked example: 40 used a day, 120 on hand -> order 340, or 17 packs of 20', () => {
    const [line] = suggestOrder([row('Famous Wrappers', 40 * 28, 120)], 10);
    expect(line).toMatchObject({ unit: 'pc', usedPerDay: 40, needed: 460, onHand: 120, order: 340, packs: 17, packSize: 20 });
  });
  it('rounds up, also with part units', () => {
    expect(suggestOrder([row('Mayonnaise', 7, 2.5)], 10)[0]).toMatchObject({ needed: 3, order: 1, packs: 1 }); // 2.88 -> 3; 0.5 -> 1
  });
  it('never orders below zero when there is enough stock', () => {
    expect(suggestOrder([row('Hot Cups', 12 * 28, 150)], 10)[0]).toMatchObject({ needed: 138, order: 0, packs: 0 });
  });
  it('averages over the days each item was counted, and puts the most urgent item first', () => {
    const r = suggestOrder([row('Hazelnut', 1400, 1000, 14), row('Caramel', 1400, 0, 14)], 10);
    expect(r.map((l) => l.item)).toEqual(['Caramel', 'Hazelnut']);
    expect(r[0].usedPerDay).toBe(100);
  });
  it('leaves out items bought locally and items with no data', () => {
    expect(suggestOrder([row('Banana', 280, 1), row('Egg', 100, 1), row('Chocolate', 50, 1, 0)], 10)).toEqual([]);
  });
  it('orders cups in the sets the store really receives, not the printed bundle of 100', () => {
    expect(suggestOrder([row('Cold Cups', 4 * 28, 33)], 10)[0]).toMatchObject({ needed: 46, order: 13, packs: 1, packSize: 15 });
  });
  it('uses 10 cover days unless a sensible number is set', () => {
    expect([undefined, '', '12', '0', 'abc', '99'].map((v) => coverDays(v ?? ''))).toEqual([10, 10, 12, 10, 10, 10]);
  });
});
