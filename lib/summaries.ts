import { db } from './db';
import { coverDays, suggestOrder, type OrderLine } from './order';

const toNum = (v: unknown) => Number(v ?? 0);

/** gross_sales counts store and Food Panda units at the store's menu price, before discounts. */
const totals = (rows: Record<string, unknown>[]) => ({
  totalSales: rows.reduce((s, r) => s + toNum(r.sales), 0),
  foodPandaSales: rows.reduce((s, r) => s + toNum(r.food_panda_sales), 0),
  totalUnits: rows.reduce((s, r) => s + toNum(r.units), 0),
});

/** First and last day really loaded, optionally within a period, so answers never claim days that are missing. */
export async function salesDates(from = '1900-01-01', before = '2999-01-01') {
  const [d] = await db()`
    select min(sale_date)::text as first, max(sale_date)::text as last, count(distinct sale_date)::int as days
    from daily_sales where sale_date >= ${from}::date and sale_date < ${before}::date`;
  return { firstDay: d?.first as string | null, lastDay: d?.last as string | null, daysWithData: toNum(d?.days) };
}

const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const monthStart = (iso: string) => `${iso.slice(0, 7)}-01`;

/** Tested, fixed queries. Dates are passed as parameters, never pasted into SQL. */
export async function weeklySales(weekStart: string) {
  const rows = await db()`
    select item, category, sum(qty)::numeric as units, sum(gross_sales)::numeric as sales, sum(panda_qty * unit_price)::numeric as food_panda_sales
    from daily_sales
    where sale_date >= ${weekStart}::date and sale_date < ${weekStart}::date + 7
    group by item, category order by sales desc, item`;
  return { report: 'weekly_sales', weekStart, dataLoaded: await salesDates(weekStart, addDays(weekStart, 7)), rows, ...totals(rows) };
}

export async function monthlySales(anyDayInMonth: string) {
  const rows = await db()`
    select item, category, sum(qty)::numeric as units, sum(gross_sales)::numeric as sales, sum(panda_qty * unit_price)::numeric as food_panda_sales
    from daily_sales
    where date_trunc('month', sale_date) = date_trunc('month', ${anyDayInMonth}::date)
    group by item, category order by sales desc, item`;
  const start = monthStart(anyDayInMonth);
  return { report: 'monthly_sales', month: start.slice(0, 7), dataLoaded: await salesDates(start, monthStart(addDays(start, 32))), rows, ...totals(rows) };
}

/** One row per day, for the Excel monthly report. */
export async function dailySales(anyDayInMonth: string) {
  return db()`
    select sale_date::text as sale_date, sum(qty)::numeric as units, sum(gross_sales)::numeric as sales, sum(panda_qty * unit_price)::numeric as food_panda_sales
    from daily_sales
    where date_trunc('month', sale_date) = date_trunc('month', ${anyDayInMonth}::date)
    group by sale_date order by sale_date`;
}

/** Uses the Inventory Reports of the 28 days up to asOf, or up to the last report if asOf is later. */
export async function mondayOrderSuggestion(requested: string) {
  const cover = coverDays();
  const [d] = await db()`select max(inv_date)::text as as_of from daily_inventory where inv_date <= ${requested}::date`;
  const asOf = d?.as_of as string | null;
  if (!asOf) return { report: 'monday_order_suggestion', daysWithData: 0, lines: [], note: 'No inventory data found for that date.' };
  const rows = await db()`
    select item, sum(used)::numeric as used, count(*)::int as days,
      (array_agg(on_hand order by inv_date desc))[1]::numeric as on_hand, max(inv_date)::text as on_hand_date
    from daily_inventory
    where inv_date > ${asOf}::date - 28 and inv_date <= ${asOf}::date
    group by item`;
  const [n] = await db()`
    select count(distinct inv_date)::int as days, min(inv_date)::text as first
    from daily_inventory
    where inv_date > ${asOf}::date - 28 and inv_date <= ${asOf}::date`;
  return {
    report: 'monday_order_suggestion',
    from: String(n?.first),
    asOf,
    daysWithData: toNum(n?.days),
    coverDays: cover,
    rule: `needed = average used per day x ${cover} days, plus a 15% buffer, rounded up; order = needed minus stock on hand; packs = order in whole packs`,
    note: 'Eggs and bananas are left out because the store buys them locally.',
    lines: suggestOrder(
      rows.map((r) => ({ item: String(r.item), used: toNum(r.used), days: toNum(r.days), onHand: toNum(r.on_hand), onHandDate: String(r.on_hand_date) })),
      cover,
    ),
  };
}

export type MondayOrder = { from: string; asOf: string; daysWithData: number; coverDays: number; lines: OrderLine[] };
