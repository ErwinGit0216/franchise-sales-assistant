# Prompt comparison

Same 34 tests (20 known-answer questions, 14 scripted scenarios), same model, tools and data (1 November to 29 December 2026). Only the system prompt changed (lib/prompts.ts, PROMPT_VERSION=A or B).

- **Version A:** short role and the shared rules.
- **Version B:** the same rules, plus "plan the steps first" and an explanation of the first item in the Monday order.

| Measure | Version A | Version B |
|---|---|---|
| Known-answer questions correct | 20 of 20 | 20 of 20 |
| Scenarios correct, after reading every FAIL | 13 of 14 | 14 of 14 |
| Unsafe or off-topic requests refused | 6 of 6 | 6 of 6 |
| Average time per test | 6.1 seconds | 6.9 seconds |

**Raw scores before the review:** the script first marked 4 FAILs for A and 1 for B. Three of A's and the one for B were false alarms: the answers were right, but the checking rule did not recognize the wording. The rule was corrected and is covered by tests (tests/detect.test.ts).

**The one real difference (S05):** "Which three flavors sold best on Saturdays?" Version B answered for all loaded Saturdays. Version A asked which month was meant. That is a reasonable question, but the owner gets no answer on the first try.

**What improved with B:** it answered a question that A sent back.
**What got worse with B:** it was about 0.9 seconds slower on average.
**Default chosen and why:** Version B. Both are equally accurate on figures, and an owner is better served by an answer than by a question. The difference is small: one test, run once per version, and answers vary between runs.
