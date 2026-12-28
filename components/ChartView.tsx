'use client';

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ChartSpec } from '@/lib/chart';

const COLORS = ['#1F4E9E', '#D98A00', '#2E8B4A', '#9C2F2F'];
const fmt = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('en-PH') : String(v ?? ''));

export function ChartView({ spec }: { spec: ChartSpec }) {
  const data = spec.data.map((row) => {
    const out: Record<string, string | number | null> = { ...row };
    for (const s of spec.series) out[s.key] = row[s.key] === null ? null : Number(row[s.key]);
    return out;
  });

  if (spec.type === 'table') {
    const cols = [spec.xKey, ...spec.series.map((s) => s.key)];
    return (
      <figure className="mt-3 overflow-x-auto">
        <figcaption className="mb-1 text-sm font-semibold">{spec.title}</figcaption>
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr>
              {cols.map((c, i) => (
                <th key={c} className="border-b border-slate-300 px-2 py-1 text-left">
                  {i === 0 ? c : spec.series[i - 1].label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, r) => (
              <tr key={r} className="odd:bg-slate-50">
                {cols.map((c) => (
                  <td key={c} className="px-2 py-1">{fmt(row[c])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    );
  }

  const Chart = spec.type === 'line' ? LineChart : BarChart;
  return (
    <figure className="mt-3">
      <figcaption className="mb-1 text-sm font-semibold">{spec.title}</figcaption>
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <Chart data={data} margin={{ top: 8, right: 16, left: 8, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={spec.xKey} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={fmt} />
            <Tooltip formatter={(v) => fmt(v)} />
            <Legend />
            {spec.series.map((s, i) =>
              spec.type === 'line' ? (
                <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={COLORS[i % 4]} strokeWidth={2} />
              ) : (
                <Bar key={s.key} dataKey={s.key} name={s.label} fill={COLORS[i % 4]} />
              ),
            )}
          </Chart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
