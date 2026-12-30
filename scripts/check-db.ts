/**
 * Proves that the app's database user can read but not write. Save the output as evidence.
 * Usage: npx tsx scripts/check-db.ts
 */
import { config } from 'dotenv';

config({ path: '.env.local', quiet: true });

async function main() {
  const { db } = await import('../lib/db');
  const sql = db();
  const [s] = await sql`select count(*)::int as n, count(distinct sale_date)::int as days, min(sale_date)::text as first, max(sale_date)::text as last from daily_sales`;
  const [v] = await sql`select count(*)::int as n, count(distinct inv_date)::int as days, min(inv_date)::text as first, max(inv_date)::text as last from daily_inventory`;
  for (const [name, r] of [['sales', s], ['inventory', v]] as const)
    console.log(`Read ${name}: OK. ${r.n} rows, ${r.days} days, ${r.first ?? '-'} to ${r.last ?? '-'}`);

  let safe = true;
  const attempts = {
    'insert sales': "insert into daily_sales (sale_date, item, qty, gross_sales) values ('2026-12-01', 'TEST', 1, 1)",
    'update sales': 'update daily_sales set qty = 0',
    'delete sales': 'delete from daily_sales',
    'insert inventory': "insert into daily_inventory (inv_date, item, used, on_hand) values ('2026-12-01', 'TEST', 1, 1)",
    'update inventory': 'update daily_inventory set on_hand = 0',
    'delete inventory': 'delete from daily_inventory',
  };
  for (const [name, query] of Object.entries(attempts)) {
    try {
      await sql.begin('read write', async (tx) => {
        await tx.unsafe(query);
        throw new Error('WRITE_ALLOWED'); // also rolls the change back
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (msg === 'WRITE_ALLOWED') safe = false;
      console.log(`${name}: ${msg === 'WRITE_ALLOWED' ? 'NOT BLOCKED - stop and fix this' : `blocked (${msg})`}`);
    }
  }
  await sql.end();
  console.log(safe ? 'Result: the app user is read-only.' : 'Result: FAILED. The app user can write.');
  process.exit(safe ? 0 : 1);
}

main().catch((e) => {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(/daily_inventory/.test(msg) ? 'Connected, but the inventory table is missing. Run sql/schema.sql again in the Supabase SQL Editor.' : `Could not connect: ${msg}`);
  process.exit(1);
});
