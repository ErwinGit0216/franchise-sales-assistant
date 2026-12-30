import { findStockItem } from './items';

/**
 * Monday order suggestion, from the Inventory Reports.
 * needed = average used per day x cover days x (1 + buffer), rounded up;
 * order = needed - stock on hand, never below zero; packs = order in whole packs, rounded up.
 * Cover days = days until the Monday order arrives + days until the next delivery.
 * The default is 10. Set ORDER_COVER_DAYS (1 to 30) to change it without touching the code.
 */
export const BUFFER = 0.15;

export function coverDays(value = process.env.ORDER_COVER_DAYS): number {
  const n = Number(value);
  return value && Number.isInteger(n) && n >= 1 && n <= 30 ? n : 10;
}

/** days = days on which this item was counted. onHandDate is the date of its latest count. */
export type StockUse = { item: string; used: number; days: number; onHand: number; onHandDate: string };
export type OrderLine = {
  item: string; unit: string; usedPerDay: number; needed: number; onHand: number; onHandDate: string;
  order: number; packs: number; packSize: number; pack: string;
};

export function suggestOrder(rows: StockUse[], cover = coverDays()): OrderLine[] {
  return rows
    .filter((r) => r.days > 0 && Number.isFinite(r.used) && Number.isFinite(r.onHand) && !findStockItem(r.item)?.local)
    .map((r) => {
      const info = findStockItem(r.item);
      const packSize = info?.orderSize ?? info?.packSize ?? 1;
      const perDay = Math.max(0, r.used) / r.days;
      const needed = Math.ceil(round2(perDay * cover * (1 + BUFFER)));
      const order = Math.max(0, Math.ceil(round2(needed - r.onHand)));
      return {
        item: r.item, unit: info?.unit ?? '', usedPerDay: round2(perDay), needed, onHand: round2(r.onHand), onHandDate: r.onHandDate,
        order, packs: Math.ceil(order / packSize), packSize, pack: info?.pack ?? 'unit',
      };
    })
    .sort((a, b) => Number(b.order > 0) - Number(a.order > 0) || b.order / Math.max(b.needed, 1) - a.order / Math.max(a.needed, 1) || a.item.localeCompare(b.item));
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
