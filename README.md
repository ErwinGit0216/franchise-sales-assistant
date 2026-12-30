# Franchise Sales Assistant

An AI agent that answers a franchise owner's sales questions in plain words and suggests the Monday order, using two months of real sales and one month of inventory reports from one Famous Belgian Waffle store. Capstone project, Post-Graduate Certificate in Generative AI and Agentic AI, Asian Institute of Management.

- **Live app:** (add URL)  (login: user `grader`, password in the submission)
- **Demo video:** (add link)

## Problem and user
The owner of four franchise food stores receives photos of each day's sales and inventory reports. Weekly and monthly reports, the Monday order, and questions such as which flavors are slowing down are worked out by hand.

## What it does
- Answers sales questions with a short explanation and a line chart, bar chart or table
- Suggests the Monday order per stock item: average used per day over 4 weeks × 10 days × 1.15, minus stock on hand, rounded up to whole packs
- Downloads the Monday order and the monthly sales report as Excel files for the owner and the franchisor
- Shows every step, query and row count under "How I got this"
- Remembers the conversation for follow-ups; **New chat** clears it

## Agentic capabilities
One agent (Claude Opus 5.5 with the Vercel AI SDK) with tool calling, multi-step planning (step limit 6) and conversation memory. Tools: database guide, standard summaries (including the Monday order), read-only sales query, chart builder.

## Architecture
![Architecture](docs/architecture.png)

See [docs/architecture.md](docs/architecture.md).

## Technology
Next.js 16 · Vercel AI SDK 7 · Claude Opus 5.5 · Supabase Postgres (read-only user) · Zod · Recharts · write-excel-file · Upstash Redis · LangSmith · Vitest · Vercel

## Setup
1. `npm ci`
2. Copy `.env.example` to `.env.local` and fill in the values.
3. Run `sql/schema.sql` in the Supabase SQL Editor (set the read-only password there, not in the file), run `npx tsx scripts/check-db.ts`, then import data: `npx tsx scripts/import.ts data/reviewed.csv` and `npx tsx scripts/import.ts data/inventory_reviewed.csv --inventory`
4. `npm run dev` and open http://localhost:3000

Checks: `npm run typecheck`, `npm test`, `npm run build`. Evaluation: `npx tsx scripts/eval.ts --label baseline`.

## Deployment
Vercel, deployed with `vercel --prod`. Environment variables are set in Vercel; `DATABASE_URL_ADMIN` is never added there.

## Evaluation and evidence
- [Prompt comparison](docs/prompt-comparison.md)
- [Evaluation results](docs/evaluation.md)
- [Improvement](docs/improvement.md)
- [Debugged failure case](docs/failure-case.md)
- [Operations and security](docs/operations.md)
- [Responsible AI](docs/responsible-ai.md)

## Limitations
- One store, two months of sales and one month of inventory. The agent answers sales questions; inventory is used only for the Monday order.
- Sales are gross sales before discounts. Food Panda units are included at the store's menu price, because the reports do not show Food Panda prices.
- The number of days an order must last is a setting (`ORDER_COVER_DAYS`, default 10). Eggs and bananas are left out because the store buys them locally.
- Sales are the sum of the items listed on each report. On some days the store's written total is different because of an addition mistake or an item left off the list.
- The order suggestion uses a simple average, not a forecast. Stock on hand is as of the last report loaded, and pending deliveries are not known.
- The output check catches numbers that are not in the query results, but it cannot prove the query itself was right.

## Next steps (Phase 2, client requirement)
Staff upload daily report photos, the AI reads them and the owner confirms; the other three brands join the same database; later, inventory variance, critical stock alerts and more analytics.

## Credits
Built with the libraries listed above and Claude (Anthropic). Sales data used with the store owner's permission; crew names are not stored.
