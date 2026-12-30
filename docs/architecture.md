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
<!-- Describe: question → input check → cache → agent → tools → output check → answer, steps, chart → logs and trace -->

## Design decisions
<!-- One agent, not several (Week 18: about 16 times the tokens). Database, not RAG (exact numbers). Deterministic code for math. Read-only user. -->

## Deployment assumptions
<!-- Vercel serverless, 60-second limit, Supabase pooler connection, environment variables. -->
