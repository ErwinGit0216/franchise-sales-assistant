import { findSalesItem, findStockItem } from '../lib/items';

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

/** What Claude reads from page 1, before any check. */
export type SalesDay = {
  lines: { row: number | null; code: string; panda_qty: number | null; qty: number | null; total: number | null; unclear: boolean }[];
  gross_sales: number | null;
  waffle_count: number | null;
};

/** Checks one Daily Sales Report against the fixed price list. Anything that does not add up is marked CHECK, with the reason. */
export function checkSalesDay(date: string, day: SalesDay, photo: string) {
  let store = 0, waffles = 0;
  const rows = day.lines.map((l) => {
    const item = findSalesItem(l.code);
    const why: string[] = [];
    const qty = l.qty ?? 0, panda = l.panda_qty ?? 0;
    if (!item) why.push('item code not on the form');
    else {
      if (l.row !== null && l.row !== item.row) why.push(`row ${l.row} is not ${item.code}`);
      if (l.total !== null && !same(qty * item.price, l.total)) why.push(`${qty} x ${item.price} is not ${l.total}`);
      if (qty > 0 && l.total === null) why.push('no amount written');
      store += qty * item.price;
      if (item.category === 'waffle' || item.category === 'combo') waffles += qty + panda;
    }
    if (qty + panda === 0) why.push('no quantity');
    if (l.unclear) why.push('hard to read');
    return {
      sale_date: date, code: item?.code ?? l.code, item: item?.name ?? '', qty_store: qty, qty_food_panda: panda, unit_price: item?.price ?? null,
      written_total: l.total, check: why.length ? 'CHECK' : '', why: why.join('; '), day_check: '', source_photo: photo,
    };
  });
  const notes: string[] = [];
  if (day.gross_sales === null) notes.push('gross sales not readable');
  else if (!same(store, day.gross_sales)) notes.push(`items add up to ${store}, report says ${day.gross_sales}`);
  if (day.waffle_count !== null && !same(waffles, day.waffle_count)) notes.push(`${waffles} waffles listed, report says ${day.waffle_count}`);
  if (rows.length && notes.length) {
    rows[0].day_check = notes.join('; ');
    rows[0].check = 'CHECK';
  }
  return { rows, notes };
}

export type SalesRow = { sale_date: string; code: string; item: string; category: string; qty: number; panda_qty: number; unit_price: number; gross_sales: number; source_photo: string | null };

/**
 * Checks the reviewed sales file before import. Blank or odd values stop the import; they are never turned into zero.
 * In the check column, type OK to accept a line you compared with the photo, or SKIP to leave the line out.
 * The item name, price and category always come from lib/items.ts, and the amount is quantity x price.
 */
export function cleanRows(raw: Record<string, string>[]): { rows: SalesRow[]; problems: string[] } {
  const rows: SalesRow[] = [], problems: string[] = [], seen = new Set<string>();
  raw.forEach((r, i) => {
    const line = i + 2; // row number in Excel
    const mark = (r.check ?? '').trim().toUpperCase();
    if (mark === 'SKIP') return;
    const date = photoDate(r) ?? r.sale_date ?? '';
    const item = findSalesItem(r.code ?? '');
    const store = num(r.qty_store), panda = num(r.qty_food_panda);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push(`Row ${line}: no usable date`);
    if (!item) problems.push(`Row ${line}: code "${r.code ?? ''}" is not on the form`);
    if (store === null || store < 0) problems.push(`Row ${line}: qty_store is blank or not a number (type 0 if there was none)`);
    if (panda === null || panda < 0) problems.push(`Row ${line}: qty_food_panda is blank or not a number (type 0 if there was none)`);
    if (mark && mark !== 'OK') problems.push(`Row ${line}: still marked ${r.check}${r.why || r.day_check ? ` (${[r.why, r.day_check].filter(Boolean).join('; ')})` : ''}`);
    if (!item) return;
    const key = `${date}|${item.code}`;
    if (seen.has(key)) problems.push(`Row ${line}: ${item.code} appears twice on ${date}; combine the two lines`);
    seen.add(key);
    const qty = (store ?? 0) + (panda ?? 0);
    rows.push({ sale_date: date, code: item.code, item: item.name, category: item.category, qty, panda_qty: panda ?? 0, unit_price: item.price, gross_sales: qty * item.price, source_photo: r.source_photo || null });
  });
  return { rows, problems };
}

/** What Claude reads from one line of pages 2 and 3. A dash is 0; an empty space is null. */
export type StockLine = { item: string; total_opening: number | null; ending_pack: number | null; ending_subpack: number | null; total_ending: number | null; consumed: number | null; unclear: boolean };

/** Checks one stock line. isOrderDay (a Monday or the last report) makes a wrong stock count something to fix, because the order uses it. */
export function checkStockLine(date: string, l: StockLine, photo: string, isOrderDay: boolean) {
  const values = [l.total_opening, l.ending_pack, l.ending_subpack, l.total_ending, l.consumed];
  if (values.every((v) => v === null)) return null; // not used by the store
  const info = findStockItem(l.item);
  const why: string[] = [], notes: string[] = [];
  const moved = l.total_opening !== null && l.total_ending !== null ? round2(l.total_opening - l.total_ending) : null;
  const used = l.consumed ?? moved;
  const counted = info && (l.ending_pack !== null || l.ending_subpack !== null) ? round2((l.ending_pack ?? 0) * info.packSize + (l.ending_subpack ?? 0) * (info.subSize ?? 1)) : null;
  if (!info) why.push('item not on the form');
  if (used === null) why.push('consumed is blank');
  else if (used < 0) why.push('used is below zero');
  if (l.total_ending === null) why.push('total ending is blank');
  if (l.consumed !== null && moved !== null && !same(moved, l.consumed)) why.push(`opening - ending is ${moved}, consumed says ${l.consumed}`);
  if (counted !== null && l.total_ending !== null && !same(counted, l.total_ending))
    (isOrderDay ? why : notes).push(`packs add up to ${counted}, total ending says ${l.total_ending}`);
  if (l.unclear) why.push('hard to read');
  return {
    inv_date: date, item: info?.name ?? l.item, unit: info?.unit ?? '', used, on_hand: l.total_ending, check: why.length ? 'CHECK' : '',
    why: [...why, ...notes.map((n) => `note: ${n}`)].join('; '), total_opening: l.total_opening, ending_pack: l.ending_pack, ending_subpack: l.ending_subpack,
    counted_from_packs: counted, source_photo: photo,
  };
}

export type InventoryRow = { inv_date: string; item: string; unit: string; used: number; on_hand: number; source_photo: string | null };

/** Same idea for the inventory file. OK accepts a line, SKIP leaves it out (for example when the store left it blank). */
export function cleanInventory(raw: Record<string, string>[]): { rows: InventoryRow[]; problems: string[] } {
  const rows: InventoryRow[] = [], problems: string[] = [], seen = new Set<string>();
  raw.forEach((r, i) => {
    const line = i + 2;
    const mark = (r.check ?? '').trim().toUpperCase();
    if (mark === 'SKIP') return;
    const date = photoDate(r) ?? r.inv_date ?? '';
    const item = findStockItem(r.item ?? '');
    const used = num(r.used), onHand = num(r.on_hand);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) problems.push(`Row ${line}: no usable date`);
    if (!item) problems.push(`Row ${line}: item "${r.item ?? ''}" is not on the form`);
    for (const [name, v] of Object.entries({ used, on_hand: onHand }))
      if (v === null || v < 0) problems.push(`Row ${line}: ${name} is blank or below zero (type 0 if there was none, or SKIP in the check column)`);
    if (mark && mark !== 'OK') problems.push(`Row ${line}: still marked ${r.check}${r.why ? ` (${r.why})` : ''}`);
    if (!item) return;
    const key = `${date}|${item.name}`;
    if (seen.has(key)) problems.push(`Row ${line}: ${item.name} appears twice on ${date}; combine the two lines`);
    seen.add(key);
    rows.push({ inv_date: date, item: item.name, unit: item.unit, used: used ?? 0, on_hand: onHand ?? 0, source_photo: r.source_photo || null });
  });
  return { rows, problems };
}

/** Excel rewrites dates (11/1/2026), so the date in the photo name is used first. */
const photoDate = (r: Record<string, string>) => /^(\d{4}-\d{2}-\d{2})/.exec(r.source_photo ?? '')?.[1];
const round2 = (n: number) => Math.round(n * 100) / 100;
const same = (a: number, b: number) => Math.abs(a - b) < 0.01;

function num(v: string | undefined): number | null {
  const s = (v ?? '').replace(/[₱,\s]/g, '');
  return s !== '' && Number.isFinite(Number(s)) ? Number(s) : null;
}
