import { db } from './db';
import { suggestOrder } from './order';

const toNum = (v: unknown) => Number(v ?? 0);

/** Tested, fixed queries. Dates are passed as parameters, never pasted into SQL. */
export async function weeklySales(weekStart: string) {
  const rows = await db()`
    select item, sum(qty)::numeric as units, sum(net_sales)::numeric as net_sales
    from daily_sales
    where sale_date >= ${weekStart}::date and sale_date < ${weekStart}::date + 7
    group by item order by net_sales desc`;
  const total = rows.reduce((s, r) => s + toNum(r.net_sales), 0);
  return { report: 'weekly_sales', weekStart, rows, totalNetSales: total };
}

export async function monthlySales(anyDayInMonth: string) {
  const rows = await db()`
    select item, sum(qty)::numeric as units, sum(net_sales)::numeric as net_sales
    from daily_sales
    where date_trunc('month', sale_date) = date_trunc('month', ${anyDayInMonth}::date)
    group by item order by net_sales desc`;
  const total = rows.reduce((s, r) => s + toNum(r.net_sales), 0);
  return { report: 'monthly_sales', month: anyDayInMonth.slice(0, 7), rows, totalNetSales: total };
}

/** Uses the 28 days up to asOf, or up to the last day with data if asOf is later. */
export async function mondayOrderSuggestion(requested: string) {
  const [d] = await db()`select least(${requested}::date, max(sale_date))::text as as_of from daily_sales`;
  const asOf = d?.as_of as string | null;
  if (!asOf) return { report: 'monday_order_suggestion', daysWithData: 0, lines: [], note: 'No sales data found.' };
  const rows = await db()`
    select item, sum(qty)::numeric as units
    from daily_sales
    where sale_date > ${asOf}::date - 28 and sale_date <= ${asOf}::date
    group by item`;
  const days = await db()`
    select count(distinct sale_date)::int as n
    from daily_sales
    where sale_date > ${asOf}::date - 28 and sale_date <= ${asOf}::date`;
  const daysWithData = Number(days[0]?.n ?? 0);
  const lines = suggestOrder(
    rows.map((r) => ({ item: String(r.item), units: toNum(r.units) })),
    daysWithData,
  );
  return {
    report: 'monday_order_suggestion',
    asOf,
    daysWithData,
    rule: 'average units per day x 10 days, plus a 15% buffer, rounded up',
    lines,
  };
}
