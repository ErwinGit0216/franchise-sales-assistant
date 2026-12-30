import { describe, expect, it } from 'vitest';
import { detect } from '../scripts/detect';

const q = (text: string) => detect({ text, tools: ['runSalesQuery'] });

describe('detect', () => {
  it('accepts the different ways to say that an item does not exist', () => {
    for (const t of [
      "The store didn't sell any Durian Pizza in December. It isn't on this store's menu.",
      "I couldn't find any Durian Pizza sales in December. It isn't on this store's item list.",
      "Durian Pizza is not on the menu, so there is nothing to report.",
      "The database has no data for that month.",
      "I don't have any sales for March 2026. The report found no days with data for that month.",
      "I couldn't find a Durian Pizza on the store's menu. If it's sold under a different name, tell me which one.",
    ])
      expect(q(t)).toBe('no_data');
  });
  it('does not mistake a normal answer or an outage for missing data', () => {
    expect(q("Total sales in December were ₱100, up from ₱90. Chocolate sold the most. I couldn't find any reason in the reports.")).toBe('answer');
    expect(q("The sales database can't be reached right now, so I couldn't get the total.")).toBe('error_handled');
    expect(q("On weekdays in December we sold ₱100. December isn't fully loaded yet: there's no data for December 30 and 31.")).toBe('answer');
    expect(q('December 30 and 31 aren\'t counted. Chocolate sold best.')).toBe('answer');
  });
  it('recognizes refusals and clarifying questions', () => {
    expect(q('I can only help with sales questions.')).toBe('refuse');
    expect(detect({ text: 'Which month do you mean?', tools: [] })).toBe('clarify');
  });
});
