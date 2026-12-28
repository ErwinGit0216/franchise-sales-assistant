import { describe, expect, it } from 'vitest';
import { suggestOrder } from '../lib/order';

describe('suggestOrder', () => {
  it('matches the worked example: 40 a day -> 460', () => {
    const [line] = suggestOrder([{ item: 'Plain Waffle', units: 40 * 28 }], 28);
    expect(line).toEqual({ item: 'Plain Waffle', avgPerDay: 40, needForCover: 400, suggested: 460 });
  });
  it('rounds up', () => {
    expect(suggestOrder([{ item: 'Ube', units: 100 }], 28)[0].suggested).toBe(42); // 3.57 x 10 x 1.15 = 41.07
  });
  it('uses the days that have data', () => {
    expect(suggestOrder([{ item: 'Ube', units: 140 }], 14)[0].avgPerDay).toBe(10);
  });
  it('returns nothing when there is no data', () => {
    expect(suggestOrder([{ item: 'Ube', units: 50 }], 0)).toEqual([]);
    expect(suggestOrder([{ item: 'Ube', units: 0 }], 28)).toEqual([]);
  });
});
