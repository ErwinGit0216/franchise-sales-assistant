/**
 * Imports a reviewed CSV into Supabase and bumps the data version (which clears the cache).
 * Usage: npx tsx scripts/import.ts data/reviewed.csv
 *        npx tsx scripts/import.ts data/inventory_reviewed.csv --inventory
 * Needs DATABASE_URL_ADMIN in .env.local. Run on your PC only; never add the admin URL to Vercel.
 */
import { config } from 'dotenv';
import postgres from 'postgres';
import { readFileSync } from 'node:fs';
import { cleanInventory, cleanRows, parseCsv } from './csv';

config({ path: '.env.local', quiet: true });

/** Sends 200 rows at a time; one by one took minutes over the internet. The store column uses its default, FBW. */
const chunks = <T,>(rows: T[], size = 200) => Array.from({ length: Math.ceil(rows.length / size) }, (_, i) => rows.slice(i * size, (i + 1) * size));
const days = (dates: string[]) => [...new Set(dates)];

function stopOnProblems(problems: string[], count: number, file: string) {
  if (!count && !problems.length) throw new Error(`${file} has no rows`);
  if (!problems.length) return;
  console.log(`Stopped, nothing was imported. ${problems.length} problem(s) to fix in Excel:`);
  problems.slice(0, 15).forEach((p) => console.log(' - ' + p));
  process.exit(1);
}

async function main() {
  const inventory = process.argv.includes('--inventory');
  const file = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? (inventory ? 'data/inventory_reviewed.csv' : 'data/reviewed.csv');
  const url = process.env.DATABASE_URL_ADMIN;
  if (!url) throw new Error('DATABASE_URL_ADMIN is not set in .env.local');
  const raw = parseCsv(readFileSync(file, 'utf8'));
  const needed = inventory ? 'on_hand' : 'qty_store';
  if (raw.length && !(needed in raw[0])) throw new Error(`${file} has no ${needed} column. Is it the right file? Use --inventory only for the inventory file.`);

  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const sql = postgres(url, { max: 1, prepare: false, ssl: local ? false : 'require' });
  // Each import replaces the days in its file, so renamed or removed lines do not leave old rows behind.
  if (inventory) {
    const { rows, problems } = cleanInventory(raw);
    stopOnProblems(problems, rows.length, file);
    await sql.begin(async (tx) => {
      await tx`delete from daily_inventory where store = 'FBW' and inv_date = any(${days(rows.map((r) => r.inv_date))}::date[])`;
      for (const part of chunks(rows)) await tx`insert into daily_inventory ${tx(part, 'inv_date', 'item', 'unit', 'used', 'on_hand', 'source_photo')}`;
      await tx`update app_meta set value = ${String(Date.now())} where key = 'data_version'`;
    });
    const items = await sql`select item, count(*)::int as n from daily_inventory group by item order by n, item`;
    const [t] = await sql`select count(*)::int as n, count(distinct inv_date)::int as days from daily_inventory`;
    console.log(`Imported ${rows.length} inventory rows. Table now has ${t.n} rows over ${t.days} days. Data version updated (cache cleared).`);
    const partial = items.filter((i) => i.n < t.days);
    if (partial.length) {
      console.log('Items that are not on every day (left blank by the store, or skipped in the review):');
      partial.slice(0, 20).forEach((i) => console.log(` - ${i.item} (${i.n} of ${t.days} days)`));
    }
  } else {
    const { rows, problems } = cleanRows(raw);
    stopOnProblems(problems, rows.length, file);
    await sql.begin(async (tx) => {
      await tx`delete from daily_sales where store = 'FBW' and sale_date = any(${days(rows.map((r) => r.sale_date))}::date[])`;
      for (const part of chunks(rows)) await tx`insert into daily_sales ${tx(part, 'sale_date', 'code', 'item', 'category', 'qty', 'panda_qty', 'unit_price', 'gross_sales', 'source_photo')}`;
      await tx`update app_meta set value = ${String(Date.now())} where key = 'data_version'`;
    });
    const [t] = await sql`select count(*)::int as n, count(distinct sale_date)::int as days from daily_sales`;
    console.log(`Imported ${rows.length} rows. Table now has ${t.n} rows over ${t.days} days. Data version updated (cache cleared).`);
    for (const m of await sql`select to_char(sale_date, 'YYYY-MM') as month, count(distinct sale_date)::int as days, sum(qty)::numeric as units, sum(gross_sales)::numeric as sales from daily_sales group by 1 order by 1`)
      console.log(` - ${m.month}: ${m.days} days, ${m.units} units, ${Number(m.sales).toLocaleString('en-PH')} pesos`);
  }
  await sql.end();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
