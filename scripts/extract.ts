/**
 * One-time setup step: reads the daily report photos with Claude and writes a CSV file to review.
 * Usage:  npx tsx scripts/extract.ts                        Daily Sales Report (page 1)      -> data/extracted.csv
 *         npx tsx scripts/extract.ts --inventory            Daily Operation Report (2 and 3) -> data/inventory_extracted.csv
 *         --limit 10   only the first 10 photos (the test)
 *         --from 2026-12-01   only photos from that date
 *         --fresh      read every photo again. Without it, photos that are already in the CSV are skipped, so nothing is paid for twice.
 * Photos: data/photos/YYYY-MM-DD.jpg and data/inventory/YYYY-MM-DD-p2.jpg, -p3.jpg (the date in the name is used).
 */
import { config } from 'dotenv';
import { anthropic } from '@ai-sdk/anthropic';
import { generateText, Output } from 'ai';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { SALES_ITEMS, STOCK_ITEMS } from '../lib/items';
import { checkSalesDay, checkStockLine, parseCsv, toCsv } from './csv';

config({ path: '.env.local', quiet: true });

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5';
const AT_ONCE = 3;
const flag = (name: string) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
const inventory = process.argv.includes('--inventory');
const limit = Number(flag('--limit') ?? Infinity);
const from = flag('--from') ?? '';
type Row = Record<string, unknown>;

const unclear = z.boolean().describe('true if any value on this line is hard to read');
const Sales = z.object({
  lines: z.array(
    z.object({
      row: z.number().int().nullable().describe('Printed row number, or null if it is cut off'),
      code: z.string().describe('Printed item code, exactly as in the list'),
      panda_qty: z.number().nullable().describe('Small handwritten number beside the item code, inside the ITEM column. 0 if there is none'),
      qty: z.number().nullable().describe('Handwritten number in the QTY SOLD column. 0 if empty, null if unreadable'),
      total: z.number().nullable().describe('Handwritten amount in the TOTAL column, or null'),
      unclear,
    }),
  ),
  gross_sales: z.number().nullable().describe('Amount in the GROSS SALES box under the third column'),
  waffle_count: z.number().nullable().describe('In the DEPOSIT SLIP box: the total under the FP and W numbers, or null'),
});
const value = z.number().nullable();
const Inventory = z.object({
  lines: z.array(
    z.object({
      item: z.string().describe('Printed item name, exactly as in the list'),
      total_opening: value, ending_pack: value, ending_subpack: value, total_ending: value, consumed: value, unclear,
    }),
  ),
});

const COMMON = `Report what is written. Never calculate, correct or guess a value, even when the arithmetic on the page is wrong. If you cannot read a value, use null and set unclear to true.
Numbers only, without the peso sign or commas. Do not report names, signatures or anything written outside the tables.
The photo may be tilted and handwriting often sits slightly above or below its line, so follow each row across the page. Check your row by the printed price.`;
const SALES_PROMPT = `This is a photo of a Famous Belgian Waffles Daily Sales Report. The form is fixed: 108 numbered rows in three columns.
Return only the rows that have a handwritten number: in QTY SOLD, in TOTAL, or a small number beside the item code (Food Panda units).
${COMMON}
Printed rows (number, code, price): ${SALES_ITEMS.map((x) => `${x.row} ${x.code} ${x.price}`).join(', ')}`;
const stockPrompt = (page: 2 | 3) => `This is a photo of a Famous Belgian Waffles Daily Operation Report (inventory). Return one line for every item in this list, in this order:
${STOCK_ITEMS.filter((x) => x.page === page).map((x) => x.name).join(', ')}
Columns to read: TOTAL OPENING, ENDING PACK, ENDING SUBPACK, TOTAL ENDING and CONSUMED.
A handwritten dash means 0. An empty space means null, which is normal and not unclear. A half (1/2) is 0.5, so "7 1/2" is 7.5.
${COMMON}`;

async function read<T>(schema: z.ZodType<T>, prompt: string, path: string) {
  const { output, usage } = await generateText({
    model: anthropic(MODEL),
    output: Output.object({ schema }),
    messages: [
      {
        role: 'user',
        content: [
          { type: 'file', mediaType: path.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg', data: readFileSync(path) },
          { type: 'text', text: prompt },
        ],
      },
    ],
  });
  return { output: output as T, usage };
}

async function readPhoto(folder: string, file: string, lastDate: string) {
  const date = file.slice(0, 10);
  if (!inventory) {
    const { output, usage } = await read(Sales, SALES_PROMPT, join(folder, file));
    const { rows, notes } = checkSalesDay(date, output, file);
    return { rows: rows as Row[], usage, note: notes.join('; ') || 'totals match' };
  }
  const { output, usage } = await read(Inventory, stockPrompt(file.includes('-p2') ? 2 : 3), join(folder, file));
  const isOrderDay = new Date(`${date}T00:00:00Z`).getUTCDay() === 1 || date === lastDate;
  const rows = output.lines.map((l) => checkStockLine(date, l, file, isOrderDay)).filter((r) => r !== null) as Row[];
  return { rows, usage, note: 'read' };
}

const COLUMNS = inventory
  ? ['inv_date', 'item', 'unit', 'used', 'on_hand', 'check', 'why', 'total_opening', 'ending_pack', 'ending_subpack', 'counted_from_packs', 'source_photo']
  : ['sale_date', 'code', 'item', 'qty_store', 'qty_food_panda', 'unit_price', 'written_total', 'check', 'why', 'day_check', 'source_photo'];

async function main() {
  const folder = inventory ? 'data/inventory' : 'data/photos';
  const target = inventory ? 'data/inventory_extracted.csv' : 'data/extracted.csv';
  const pattern = inventory ? /^\d{4}-\d{2}-\d{2}-p[23]\.(jpe?g|png)$/i : /^\d{4}-\d{2}-\d{2}\.(jpe?g|png)$/i;
  const example = inventory ? 'YYYY-MM-DD-p2.jpg and YYYY-MM-DD-p3.jpg' : 'YYYY-MM-DD.jpg';
  const all = readdirSync(folder).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
  const badNames = all.filter((f) => !pattern.test(f));
  if (badNames.length) throw new Error(`Rename these photos in ${folder} to ${example} first: ${badNames.slice(0, 5).join(', ')}`);
  const wanted = all.filter((f) => f >= from).slice(0, limit);
  if (!wanted.length) throw new Error(`No .jpg or .png photos to read in ${folder}`);
  const lastDate = all[all.length - 1].slice(0, 10);

  const kept: Row[] = existsSync(target) && !process.argv.includes('--fresh') ? parseCsv(readFileSync(target, 'utf8')).filter((r) => r.check !== 'FAILED') : [];
  const done = new Set(kept.map((r) => r.source_photo));
  const files = wanted.filter((f) => !done.has(f));
  if (files.length < wanted.length) console.log(`${wanted.length - files.length} photo(s) already read, skipped.`);

  const out = [...kept];
  let inputTokens = 0, outputTokens = 0, failed = 0;
  const save = () => writeFileSync(target, toCsv([...out].sort((a, b) => String(a.source_photo).localeCompare(String(b.source_photo))), COLUMNS));
  save(); // stops here, before any cost, if the file is open in Excel

  for (let i = 0; i < files.length; i += AT_ONCE) {
    await Promise.all(
      files.slice(i, i + AT_ONCE).map(async (file) => {
        try {
          const { rows, usage, note } = await readPhoto(folder, file, lastDate);
          if (!rows.length) throw new Error('no lines found');
          out.push(...rows);
          inputTokens += usage.inputTokens ?? 0;
          outputTokens += usage.outputTokens ?? 0;
          console.log(`${file}: ${rows.length} lines, ${rows.filter((r) => r.check).length} to check, ${note}`);
        } catch (err) {
          failed++;
          console.log(`${file}: FAILED (${err instanceof Error ? err.message.slice(0, 100) : err})`);
          out.push({ [COLUMNS[0]]: file.slice(0, 10), check: 'FAILED', why: 'run the same command again to retry', source_photo: file });
        }
      }),
    );
    save();
  }

  console.log(`\nWrote ${target}: ${out.length} rows, ${out.filter((r) => r.check).length} to check.${failed ? ` ${failed} photo(s) failed; run the same command again to retry them.` : ''}`);
  console.log(`Tokens used in this run: ${inputTokens} input, ${outputTokens} output. Check the cost in the Claude Console.`);
}

main().catch((e) => {
  const msg = e instanceof Error ? e.message : String(e);
  console.error(/EBUSY|EPERM|EACCES/.test(msg) ? 'The CSV file is open in Excel. Close it, then run the command again.' : msg);
  process.exit(1);
});
