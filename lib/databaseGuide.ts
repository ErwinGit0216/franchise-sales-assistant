import { SALES_ITEMS } from './items';

/** What the agent reads before writing its own query. */
export const DATABASE_GUIDE = {
  tables: {
    daily_sales: {
      description: 'One row per item sold per day for the Famous Belgian Waffle store (store code FBW). Items that did not sell that day have no row.',
      columns: {
        store: 'Store code. Only FBW in this version.',
        sale_date: 'Date of the sales report (date).',
        item: 'Item name, e.g. "Chocolate" or "Banana Chocolate". Use the exact names in item_names.',
        code: "The store's short code on the report, e.g. XO for Chocolate.",
        category: "'waffle', 'drink', 'combo' (waffle with coffee) or 'add-on'.",
        qty: 'All units sold that day: store plus Food Panda (numeric).',
        panda_qty: 'The Food Panda part of qty (numeric).',
        unit_price: "The store's menu price in pesos (numeric).",
        gross_sales: 'Sales in pesos for that item and day: qty x unit_price, before discounts (numeric). Use this for "sales".',
      },
    },
  },
  item_names: SALES_ITEMS.map((x) => x.name),
  definitions: {
    sales: 'sum(gross_sales). Food Panda units are included and valued at the store menu price, because the reports do not show Food Panda prices.',
    food_panda_sales: 'sum(panda_qty * unit_price)',
    store_sales: 'sum((qty - panda_qty) * unit_price). This is the gross sales figure written on the store report.',
    discounts: 'Not in the data. Sales are before discounts, so net sales cannot be calculated.',
    units: 'sum(qty)',
    flavor: "An item with category = 'waffle'. Leave out drinks, combos and add-ons when the question is about flavors.",
    week: 'Monday to Sunday',
    data_range: 'November and December 2026 only. Each query result says which days are loaded (dataLoaded)',
    inventory: 'Not available to queries. For ordering, use the standard summary monday_order_suggestion.',
  },
  examples: [
    "select item, sum(gross_sales) as sales from daily_sales where category = 'waffle' and sale_date between '2026-12-01' and '2026-12-31' group by item order by sales desc",
    "select date_trunc('month', sale_date)::date as month, sum(gross_sales) as sales from daily_sales group by 1 order by 1",
    "select extract(isodow from sale_date) >= 6 as weekend, sum(qty) as units from daily_sales group by 1",
  ],
};
