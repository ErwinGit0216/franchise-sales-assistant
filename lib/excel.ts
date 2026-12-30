import writeExcelFile, { type SheetData } from 'write-excel-file/node';
import { dailySales, mondayOrderSuggestion, monthlySales } from './summaries';

/** Excel files for the owner and the franchisor. Every figure comes from the tested reports, never from the AI's text. */
export const EXCEL_REPORTS = ['monday_order_suggestion', 'monthly_sales'] as const;
export type ExcelReport = (typeof EXCEL_REPORTS)[number];

const STORE = 'Famous Belgian Waffle store';
const fontFamily = 'Calibri';
const title = (value: string) => ({ value, fontFamily, fontWeight: 'bold' as const, fontSize: 14 });
const head = (value: string) => ({ value, fontFamily, fontWeight: 'bold' as const, backgroundColor: '#E3EDFC', wrap: true });
const text = (value: unknown) => ({ type: String, fontFamily, value: String(value ?? '') });
const num = (value: unknown, format = '#,##0.##') => ({ type: Number, fontFamily, value: Number(value ?? 0), format });
const peso = (value: unknown) => num(value, '#,##0.00');
const bold = <T extends object>(cell: T) => ({ ...cell, fontWeight: 'bold' as const });

export async function buildExcel(report: ExcelReport, date: string): Promise<{ name: string; file: Buffer } | null> {
  if (report === 'monday_order_suggestion') {
    const r = await mondayOrderSuggestion(date);
    if (!r.lines.length || !('asOf' in r)) return null;
    const data: SheetData = [
      [title('Monday order suggestion')],
      [text(STORE)],
      [text(`Based on ${r.daysWithData} daily Inventory Reports, ${r.from} to ${r.asOf}`)],
      [],
      ['Item', 'Unit', 'Used per day', `Needed (${r.coverDays} days + 15%)`, 'On hand', 'Order', 'Packs to order', 'Pack', 'Pack size'].map(head),
      ...r.lines.map((l) => [text(l.item), text(l.unit), num(l.usedPerDay, '#,##0.00'), num(l.needed), num(l.onHand), num(l.order), bold(num(l.packs)), text(l.pack), num(l.packSize)]),
      [],
      [text(r.note)],
      [text('Suggestion only. The owner checks stock and pending deliveries before ordering.')],
    ];
    const file = await writeExcelFile(data, { sheet: 'Order', orientation: 'landscape', columns: [30, 9, 11, 14, 11, 11, 11, 10, 10].map((width) => ({ width })) }).toBuffer();
    return { name: `Monday_Order_${r.asOf}.xlsx`, file };
  }

  const r = await monthlySales(date);
  if (!r.rows.length) return null;
  const days = await dailySales(date);
  const byItem: SheetData = [
    [title(`Monthly sales report, ${r.month}`)],
    [text(STORE)],
    [text(`Sales reports loaded: ${r.dataLoaded.firstDay} to ${r.dataLoaded.lastDay} (${r.dataLoaded.daysWithData} days)`)],
    [text('Gross sales before discounts. Food Panda units are valued at the store menu price.')],
    [],
    ['Item', 'Type', 'Units', 'Gross sales (PHP)', 'Of which Food Panda (PHP)'].map(head),
    ...r.rows.map((x) => [text(x.item), text(x.category), num(x.units), peso(x.sales), peso(x.food_panda_sales)]),
    [bold(text('Total')), text(''), bold(num(r.totalUnits)), bold(peso(r.totalSales)), bold(peso(r.foodPandaSales))],
  ];
  const byDay: SheetData = [
    ['Date', 'Units', 'Gross sales (PHP)', 'Of which Food Panda (PHP)'].map(head),
    ...days.map((x) => [text(x.sale_date), num(x.units), peso(x.sales), peso(x.food_panda_sales)]),
    [bold(text('Total')), bold(num(r.totalUnits)), bold(peso(r.totalSales)), bold(peso(r.foodPandaSales))],
  ];
  const widths = (w: number[]) => w.map((width) => ({ width }));
  const file = await writeExcelFile([
    { sheet: 'By item', data: byItem, columns: widths([38, 10, 10, 18, 18]) },
    { sheet: 'By day', data: byDay, columns: widths([14, 10, 18, 18]) },
  ]).toBuffer();
  return { name: `Monthly_Sales_${r.month}.xlsx`, file };
}
