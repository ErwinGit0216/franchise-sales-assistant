import { z } from 'zod';
import { buildExcel, EXCEL_REPORTS } from '@/lib/excel';
import { logEvent, redact } from '@/lib/log';

const Query = z.object({ report: z.enum(EXCEL_REPORTS), date: z.iso.date() });

/** Excel download. Reads the database again, so the file never depends on text written by the AI. */
export async function GET(req: Request) {
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return new Response('Unknown report or date.', { status: 400 });
  const { report, date } = parsed.data;
  try {
    const out = await buildExcel(report, date);
    if (!out) return new Response('No data found for that date.', { status: 404 });
    logEvent({ event: 'export', report, date });
    return new Response(new Uint8Array(out.file), {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${out.name}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    logEvent({ event: 'error', where: 'export', error: redact(String(err), 300) });
    return new Response('The Excel file could not be created right now. Please try again.', { status: 503 });
  }
}
