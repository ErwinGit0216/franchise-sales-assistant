/**
 * One-time setup step: reads daily sales report photos with Claude and writes data/extracted.csv.
 * Usage:  npx tsx scripts/extract.ts            (all photos)
 *         npx tsx scripts/extract.ts --limit 10 (the 10-photo test)
 * Photos: data/photos/YYYY-MM-DD.jpg (the date in the file name is used as the sale date).
 */
import { config } from 'dotenv';
import { anthropic } from '@ai-sdk/anthropic';
import { generateText, Output } from 'ai';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { toCsv } from './csv';

config({ path: '.env.local', quiet: true });

const MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-opus-5-5';
const PHOTOS = 'data/photos';
const limitArg = process.argv.indexOf('--limit');
const limit = limitArg > -1 ? Number(process.argv[limitArg + 1]) : Infinity;

const Report = z.object({
  report_date: z.string().nullable().describe('Date printed or written on the report, YYYY-MM-DD, or null'),
  lines: z.array(
    z.object({
      item: z.string().describe('Menu item exactly as written'),
      qty: z.number().nullable().describe('Units sold; null if unreadable'),
      unit_price: z.number().nullable(),
      net_sales: z.number().nullable().describe('Amount in pesos for this line; null if unreadable'),
      unclear: z.boolean().describe('true if any value on this line is hard to read'),
    }),
  ),
  report_total: z.number().nullable().describe('Total sales for the day as written, or null'),
});

const PROMPT = `This is a photo of a Famous Belgian Waffle daily sales report (DSR).
Extract every item line. Copy item names exactly. Use null for any value you cannot read, and set unclear to true.
Do not guess or calculate missing values. Numbers only, without the peso sign or commas.`;

async function main() {
  const all = readdirSync(PHOTOS).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort();
  const badNames = all.filter((f) => !/^\d{4}-\d{2}-\d{2}/.test(f));
  if (badNames.length) throw new Error(`Rename these photos to YYYY-MM-DD.jpg first: ${badNames.slice(0, 5).join(', ')}`);
  const files = all.slice(0, limit);
  const out: Record<string, unknown>[] = [];
  let inputTokens = 0, outputTokens = 0;

  for (const file of files) {
    const saleDate = file.slice(0, 10);
    const mediaType = file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    try {
      const { output, usage } = await generateText({
        model: anthropic(MODEL),
        output: Output.object({ schema: Report }),
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: PROMPT },
              { type: 'file', mediaType, data: readFileSync(join(PHOTOS, file)) },
            ],
          },
        ],
      });
      inputTokens += usage.inputTokens ?? 0;
      outputTokens += usage.outputTokens ?? 0;
      const sum = output.lines.reduce((s, l) => s + (l.net_sales ?? 0), 0);
      const totalMatches = output.report_total === null ? 'no total' : Math.abs(sum - output.report_total) < 0.01 ? 'yes' : 'NO';
      for (const l of output.lines)
        out.push({ sale_date: saleDate, item: l.item, qty: l.qty, unit_price: l.unit_price, net_sales: l.net_sales,
          unclear: l.unclear || l.qty === null || l.net_sales === null ? 'CHECK' : '', total_matches: totalMatches,
          report_date_on_photo: output.report_date ?? '', source_photo: file });
      console.log(`${file}: ${output.lines.length} lines, total matches: ${totalMatches}`);
    } catch (err) {
      console.log(`${file}: FAILED (${err instanceof Error ? err.message.slice(0, 100) : err})`);
      out.push({ sale_date: saleDate, item: '', unclear: 'FAILED', source_photo: file });
    }
  }

  const columns = ['sale_date', 'item', 'qty', 'unit_price', 'net_sales', 'unclear', 'total_matches', 'report_date_on_photo', 'source_photo'];
  writeFileSync('data/extracted.csv', toCsv(out, columns));
  console.log(`\nWrote data/extracted.csv (${out.length} rows from ${files.length} photos).`);
  console.log(`Tokens used: ${inputTokens} input, ${outputTokens} output. Check the cost in the Claude Console.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
