/** Monday order suggestion: average daily units x cover days x (1 + buffer), rounded up. */
export const COVER_DAYS = 10; // 3 days until Thursday delivery + 7 days to the next delivery
export const BUFFER = 0.15;

export type ItemUnits = { item: string; units: number };
export type OrderLine = { item: string; avgPerDay: number; needForCover: number; suggested: number };

export function suggestOrder(rows: ItemUnits[], daysWithData: number): OrderLine[] {
  if (!Number.isFinite(daysWithData) || daysWithData <= 0) return [];
  return rows
    .filter((r) => Number.isFinite(r.units) && r.units > 0)
    .map((r) => {
      const avgPerDay = r.units / daysWithData;
      const needForCover = avgPerDay * COVER_DAYS;
      const suggested = Math.ceil(round2(needForCover * (1 + BUFFER)));
      return { item: r.item, avgPerDay: round2(avgPerDay), needForCover: round2(needForCover), suggested };
    })
    .sort((a, b) => b.suggested - a.suggested);
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
