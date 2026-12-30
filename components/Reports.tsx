import type { MondayOrder } from '@/lib/summaries';
import type { PublicStep } from '@/lib/types';

const n = (v: number) => v.toLocaleString('en-PH');
const HEADS = ['Item', 'Used per day', 'Needed', 'On hand', 'Order', 'Order in packs'];

/** "3 packs of 2,000 g", or just "3 sachets" when a pack is one unit. */
export function packText(l: { packs: number; packSize: number; pack: string; unit: string }) {
  const name = l.packs === 1 ? l.pack : l.pack === 'box' ? 'boxes' : `${l.pack}s`;
  return `${n(l.packs)} ${name}${l.packSize > 1 ? ` of ${n(l.packSize)} ${l.unit}` : ''}`;
}

/** The full order list, drawn from the tool result and not from the AI's text. */
export function OrderTable({ order }: { order: MondayOrder }) {
  return (
    <figure className="mt-3 overflow-x-auto">
      <figcaption className="mb-1 text-sm font-semibold">
        Suggested Monday order (stock used {order.from} to {order.asOf})
      </figcaption>
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            {HEADS.map((h, i) => (
              <th key={h} className={`border-b border-slate-300 px-2 py-1 ${i > 0 ? 'text-right' : 'text-left'}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {order.lines.map((l) => (
            <tr key={l.item} className="odd:bg-slate-50">
              <td className="px-2 py-1">{l.item} <span className="text-slate-500">({l.unit})</span></td>
              <td className="px-2 py-1 text-right">{n(l.usedPerDay)}</td>
              <td className="px-2 py-1 text-right">{n(l.needed)}</td>
              <td className="px-2 py-1 text-right">{n(l.onHand)}{l.onHandDate !== order.asOf && <span className="text-slate-500"> ({l.onHandDate.slice(5)})</span>}</td>
              <td className="px-2 py-1 text-right">{n(l.order)}</td>
              <td className="px-2 py-1 text-right font-semibold">{l.packs ? packText(l) : 'none'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-1 text-xs text-slate-600">Needed = used per day × {order.coverDays} days + 15%, rounded up. Eggs and bananas are left out because the store buys them locally. Check stock and pending deliveries before ordering.</p>
    </figure>
  );
}

/** One button per report that has an Excel version. */
export function ExcelButtons({ steps }: { steps: PublicStep[] }) {
  const links = new Map(steps.flatMap((s) => (s.excel ? [[`${s.excel.report}|${s.excel.date}`, s.excel] as const] : [])));
  if (!links.size) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {[...links].map(([key, x]) => (
        <a key={key} href={`/api/export?report=${x.report}&date=${x.date}`} className="rounded border border-[#2E8B4A] px-3 py-1 text-sm text-[#22703a] hover:bg-[#E4F4E8]">
          Download Excel: {x.report === 'monthly_sales' ? `monthly report ${x.date.slice(0, 7)}` : 'Monday order'}
        </a>
      ))}
    </div>
  );
}
