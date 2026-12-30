'use client';

import { useChat } from '@ai-sdk/react';
import { getToolName, isToolUIPart } from 'ai';
import { useState } from 'react';
import { ChartView } from '@/components/ChartView';
import { ExcelButtons, OrderTable } from '@/components/Reports';
import { Steps } from '@/components/Steps';
import type { AppUIMessage } from '@/lib/types';

const EXAMPLES = [
  'How did December compare with November?',
  'Which flavors sold best on weekends in December?',
  'What should I order this Monday?',
  'Prepare the monthly report for the franchisor for December.',
];

const LIVE: Record<string, string> = {
  getDatabaseGuide: 'Reading the database guide',
  runStandardSummary: 'Running a tested report',
  runSalesQuery: 'Querying sales',
  buildChart: 'Building the chart',
};

/** Claude sometimes adds ** for bold; show the words without the symbols. */
const plain = (t: string) => t.replace(/\*\*/g, '');

export default function Home() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, setMessages, status, error, stop } = useChat<AppUIMessage>();
  const busy = status === 'submitted' || status === 'streaming';

  function ask(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    sendMessage({ text: t });
    setInput('');
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 p-4 pb-32">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#1F4E9E]">Franchise Sales Assistant</h1>
          <p className="text-sm text-slate-600">Famous Belgian Waffle store · sales data November–December 2026 · read-only</p>
        </div>
        <button
          onClick={() => setMessages([])}
          className="rounded border border-slate-300 px-3 py-1 text-sm hover:bg-white"
          title="Clears the conversation memory"
        >
          New chat
        </button>
      </header>

      {messages.length === 0 && (
        <section className="grid gap-2 sm:grid-cols-2">
          {EXAMPLES.map((q) => (
            <button key={q} onClick={() => ask(q)} className="rounded border border-slate-200 bg-white p-3 text-left text-sm hover:border-[#1F4E9E]">
              {q}
            </button>
          ))}
        </section>
      )}

      {messages.map((m) => {
        const steps = m.parts.find((p) => p.type === 'data-steps');
        const check = m.parts.find((p) => p.type === 'data-check');
        const lastTool = m.parts.findLastIndex((p) => isToolUIPart(p));
        const statusPart = m.parts.find((p) => p.type === 'data-status');
        return (
          <article key={m.id} className={m.role === 'user' ? 'self-end rounded bg-[#1F4E9E] px-3 py-2 text-white' : 'rounded bg-white p-3 shadow-sm'}>
            {m.parts.map((p, i) => {
              // Text before the last tool call is a working note, not the answer.
              if (p.type === 'text' && i < lastTool) return null;
              if (p.type === 'text') return <p key={i} className="whitespace-pre-wrap">{plain(p.text)}</p>;
              if (p.type === 'data-order') return <OrderTable key={i} order={p.data} />;
              if (p.type === 'data-chart') return <ChartView key={i} spec={p.data} />;
              if (isToolUIPart(p) && p.state !== 'output-available' && p.state !== 'output-error')
                return (
                  <p key={i} className="text-sm italic text-slate-500">
                    {LIVE[getToolName(p)] ?? 'Working'}…
                  </p>
                );
              return null;
            })}
            {steps && <ExcelButtons steps={steps.data.steps} />}
            {steps && (
              <Steps
                steps={steps.data.steps}
                check={check?.data}
                cached={statusPart?.data.cached}
                ms={statusPart?.data.ms}
              />
            )}
          </article>
        );
      })}

      {busy && <p className="text-sm text-slate-500">Thinking…</p>}
      {error && <p className="rounded bg-red-50 p-2 text-sm text-red-800">{error.message || 'Something went wrong. Please try again.'}</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="fixed inset-x-0 bottom-0 mx-auto flex max-w-3xl gap-2 bg-slate-50 p-4"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.currentTarget.value)}
          maxLength={500}
          placeholder="Ask a sales question, e.g. Which flavor grew most in December?"
          className="flex-1 rounded border border-slate-300 px-3 py-2"
        />
        {busy ? (
          <button type="button" onClick={stop} className="rounded bg-slate-500 px-4 py-2 text-white">Stop</button>
        ) : (
          <button type="submit" className="rounded bg-[#1F4E9E] px-4 py-2 text-white">Ask</button>
        )}
      </form>
    </main>
  );
}
