/** Minimal CSV reader/writer that handles quotes and commas inside values. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') inQuotes = false;
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((v) => v !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); if (row.some((v) => v !== '')) rows.push(row); }
  const [header, ...body] = rows;
  if (!header) return [];
  const keys = header.map((h) => h.replace(/^\uFEFF/, '').trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])));
}

export function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(','), ...rows.map((r) => columns.map((c) => esc(r[c])).join(','))].join('\n') + '\n';
}

export type SalesRow = { sale_date: string; item: string; qty: number; unit_price: number | null; net_sales: number; source_photo: string | null };

/** Checks the reviewed file before import. Blank or odd values stop the import; they are never turned into zero. */
export function cleanRows(raw: Record<string, string>[]): { rows: SalesRow[]; problems: string[] } {
  const rows: SalesRow[] = [], problems: string[] = [], seen = new Set<string>();
  raw.forEach((r, i) => {
    const line = i + 2; // row number in Excel
    // Excel rewrites dates (11/1/2026), so the date in the photo name is used first.
    const date = /^(\d{4}-\d{2}-\d{2})/.exec(r.source_photo ?? '')?.[1] ?? r.sale_date ?? '';
    const item = (r.item ?? '').replace(/\s+/g, ' ').trim();
    const qty = num(r.qty), net = num(r.net_sales), price = num(r.unit_price);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push(`Row ${line}: no usable date`);
    if (!item) problems.push(`Row ${line}: item is empty`);
    if (qty === null || qty < 0) problems.push(`Row ${line}: qty is blank or not a number`);
    if (net === null || net < 0) problems.push(`Row ${line}: net_sales is blank or not a number`);
    if ((r.unclear ?? '').trim()) problems.push(`Row ${line}: still marked ${r.unclear}`);
    const key = `${date}|${item.toLowerCase()}`;
    if (item && seen.has(key)) problems.push(`Row ${line}: ${item} appears twice on ${date}; combine the two lines`);
    seen.add(key);
    rows.push({ sale_date: date, item, qty: qty ?? 0, unit_price: price, net_sales: net ?? 0, source_photo: r.source_photo || null });
  });
  return { rows, problems };
}

function num(v: string | undefined): number | null {
  const s = (v ?? '').replace(/[₱,\s]/g, '');
  return s !== '' && Number.isFinite(Number(s)) ? Number(s) : null;
}
