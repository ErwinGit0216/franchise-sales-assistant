/** What the agent reads before writing its own query. Adjust after seeing the real FBW report. */
export const DATABASE_GUIDE = {
  tables: {
    daily_sales: {
      description: 'One row per item sold per day for the Famous Belgian Waffle store (store code FBW).',
      columns: {
        store: 'Store code. Only FBW in this version.',
        sale_date: 'Date of the sales report (date).',
        item: 'Menu item name exactly as on the report, e.g. "Plain Waffle".',
        qty: 'Units sold that day (numeric).',
        unit_price: 'Selling price per unit in pesos (numeric).',
        net_sales: 'Sales in pesos for that item and day after discounts (numeric). Use this for "sales".',
      },
    },
  },
  definitions: {
    sales: 'sum(net_sales)',
    units: 'sum(qty)',
    week: 'Monday to Sunday',
    data_range: 'November and December 2026 only',
  },
  examples: [
    "select item, sum(net_sales) as sales from daily_sales where sale_date between '2026-12-01' and '2026-12-31' group by item order by sales desc",
    "select date_trunc('month', sale_date)::date as month, sum(net_sales) as sales from daily_sales group by 1 order by 1",
    "select extract(isodow from sale_date) >= 6 as weekend, sum(qty) as units from daily_sales group by 1",
  ],
};
