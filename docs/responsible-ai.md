# Responsible AI

| Risk | Control | Evidence |
|---|---|---|
| Changing or deleting data | Read-only database user, SELECT-only check, refusal | Scenario S10, check-db output |
| Prompt injection | Input check, system prompt rule | Scenarios S13 and S14, log |
| Invented numbers | Output check of the answer and chart against query results; the order table and Excel files come straight from the database | data-check flag, tests |
| Misread handwriting | Totals, waffle counts and stock checked for every page; differences listed for a person to review | Evaluation limits |
| Blaming staff | Refusal rule | Scenario S12 |
| Privacy | Crew names not stored; logs redacted; password-protected app | operations.md |
| Irreversible actions | None: the owner makes every decision and places orders | |
| Third-party processing | Questions and sales figures go to Anthropic, Supabase, Upstash and LangSmith, and the report photos were read with Claude. I explained to the owner that outside online services, including AI, process the photos and figures, and the owner agreed | Owner's permission |
