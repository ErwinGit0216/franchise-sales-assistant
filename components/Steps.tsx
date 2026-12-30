import type { OutputCheck, PublicStep } from '@/lib/types';

const NAMES: Record<string, string> = {
  getDatabaseGuide: 'Database guide',
  runStandardSummary: 'Standard summary',
  runSalesQuery: 'Sales query',
  buildChart: 'Chart builder',
};

export function Steps({ steps, check, cached, ms }: { steps: PublicStep[]; check?: OutputCheck; cached?: boolean; ms?: number }) {
  return (
    <details open={check ? !check.ok : undefined} className="mt-3 rounded border border-slate-200 bg-white p-2 text-sm">
      <summary className="cursor-pointer select-none">
        How I got this ({steps.length} step{steps.length === 1 ? '' : 's'}
        {cached ? ', from cache' : ''}
        {ms !== undefined ? `, ${(ms / 1000).toFixed(1)} s` : ''})
        {check && (check.ok ? (check.hasData ? ' · numbers checked ✓' : '') : ' · ⚠ please verify these numbers')}
      </summary>
      <ol className="mt-2 list-decimal space-y-2 pl-5">
        {steps.map((s, i) => (
          <li key={i}>
            <span className="font-semibold">{NAMES[s.tool] ?? s.tool}:</span> {s.purpose}
            {s.rowCount !== undefined && <span className="text-slate-500"> ({s.rowCount} rows)</span>}
            {s.error && <div className="text-red-700">Error: {s.error}</div>}
            {s.sql && <pre className="mt-1 overflow-x-auto rounded bg-slate-100 p-2 text-xs">{s.sql}</pre>}
          </li>
        ))}
      </ol>
      {check && !check.ok && (
        <p className="mt-2 text-amber-800">Not found in the query results: {check.unmatched.join(', ')}</p>
      )}
    </details>
  );
}
