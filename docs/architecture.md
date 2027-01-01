# Architecture

![Flow](architecture.png)

## Components
| Component | File | Role |
|---|---|---|
| Chat page | app/page.tsx | Question box, live steps, charts, "How I got this", New chat |
| Chat route | app/api/chat/route.ts | Input check, cache, agent loop, output check, logging |
| Tools | lib/tools.ts | Database guide, standard summaries, sales query, chart builder |
| Safety | lib/guardrails.ts, lib/sqlGuard.ts | Input check, output check, SELECT-only check |
| Data | lib/db.ts, lib/summaries.ts, lib/order.ts, sql/schema.sql | Read-only queries on Supabase; order formula |
| Excel files | lib/excel.ts, app/api/export/route.ts | Monday order and monthly report, read again from the database |
| Fixed item lists | lib/items.ts | The 108 menu rows with prices, and the stock items with real pack sizes |
| Photo reading | scripts/extract.ts, scripts/csv.ts | Reads report photos and checks the arithmetic of every page. In the 10-photo test only 2 days matched in full, so the figures loaded now were read page by page in a Claude chat with enlarged photos and checked against the written totals, the waffle counts and the next day's opening stock |
| Cache | lib/cache.ts | Upstash Redis, keyed by data version and question |
| Password | proxy.ts | HTTP Basic login for graders |

## Request flow
1. The owner types a question. The page sends the conversation to the chat route.
2. The input check blocks empty questions, very long questions and obvious prompt injection before Claude is called.
3. If the same first question was already answered with the same data, the saved answer comes back from the cache.
4. If not, the agent plans its steps and calls its tools. It can run a standard report, read the database guide, write one SELECT query or build a chart. It stops after 6 steps at most.
5. The output check compares the numbers in the answer with the numbers in the query results.
6. The page shows the answer, the chart, the Excel button and "How I got this". Each request is logged, and LangSmith records every step.

## Design decisions
| Decision | Why |
|---|---|
| One agent, not several | The task is small and every step depends on the one before. More agents would add cost and more places to fail. |
| A database, not document search (RAG) | Sales questions need exact totals. Searching text can find a report, but it cannot add up 61 days correctly. |
| Code does the order math, not the model | The same stock and the same dates must always give the same order. |
| Tested reports first, own queries second | Common questions use fixed, tested queries. The agent writes its own query only when no report fits. |
| Read-only database user | Even if a harmful query got past the other checks, the database would refuse to change anything. |
| The app suggests and the owner decides | The owner knows things the data does not, such as holidays or a pending delivery. |

## Deployment assumptions
- The app runs on Vercel in Singapore, close to the Supabase database.
- One answer must finish within 60 seconds.
- The app uses one database connection at a time through the Supabase pooler, so queries run one after the other.
- All keys are environment variables in Vercel. The database admin password stays on my computer and is never added there.
- A few users at a time. It has not been tested with many users at once.
