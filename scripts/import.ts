/**
 * Imports the reviewed CSV into Supabase and bumps the data version (which clears the cache).
 * Usage: npx tsx scripts/import.ts data/reviewed.csv
 * Needs DATABASE_URL_ADMIN in .env.local. Run on your PC only; never add the admin URL to Vercel.
 */
import { config } from 'dotenv';
import postgres from 'postgres';
import { readFileSync } from 'node:fs';
import { cleanRows, parseCsv } from './csv';

config({ path: '.env.local', quiet: true });

async function main() {
  const file = process.argv[2] ?? 'data/reviewed.csv';
  const url = process.env.DATABASE_URL_ADMIN;
  if (!url) throw new Error('DATABASE_URL_ADMIN is not set in .env.local');
  const { rows, problems } = cleanRows(parseCsv(readFileSync(file, 'utf8')));
  if (!rows.length && !problems.length) throw new Error(`${file} has no rows`);
  if (problems.length) {
    console.log(`Stopped, nothing was imported. ${problems.length} problem(s) to fix in Excel:`);
    problems.slice(0, 15).forEach((p) => console.log(' - ' + p));
    process.exit(1);
  }

  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const sql = postgres(url, { max: 1, prepare: false, ssl: local ? false : 'require' });
  await sql.begin(async (tx) => {
    // Replace the days in this file, so renamed or removed lines do not leave old rows behind.
    await tx`delete from daily_sales where store = 'FBW' and sale_date = any(${[...new Set(rows.map((r) => r.sale_date))]}::date[])`;
    for (const r of rows)
      await tx`
        insert into daily_sales (store, sale_date, item, qty, unit_price, net_sales, source_photo)
        values ('FBW', ${r.sale_date}, ${r.item}, ${r.qty}, ${r.unit_price}, ${r.net_sales}, ${r.source_photo})`;
    await tx`update app_meta set value = ${String(Date.now())} where key = 'data_version'`;
  });
  const [{ n, days }] = await sql`select count(*)::int as n, count(distinct sale_date)::int as days from daily_sales`;
  console.log(`Imported ${rows.length} rows. Table now has ${n} rows over ${days} days. Data version updated (cache cleared).`);
  await sql.end();
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
