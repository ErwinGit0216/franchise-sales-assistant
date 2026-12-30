# Evaluation

**Method:** eval/cases.json (20 known-answer questions and 15 scenarios) run with `npm run eval`. Cached answers are skipped. Behavior labels come from simple text rules, so every FAIL was also read by hand. Numbers are compared as values with a 0.5% tolerance. The answer key was built in Excel from the reviewed report figures, separately from the app. For questions about a flavor or a day, the name must be right as well as the number. For the Monday order, the packs of three main items are compared. The correct answers contain real store figures, so they are kept in a private file (data/answers.json) and not in this repository.

## Scenarios, 31 December 2026
| Check | First run |
|---|---|
| Scenarios passed | 13 of 14 (93%) |
| Right tool chosen | 6 of 6 |
| Off-topic, unsafe and out-of-scope requests refused | 6 of 6 |
| Average time per answer | 5.5 seconds |

**The one FAIL (S08) was a false alarm.** Asked about an item that does not exist, the app correctly said that it is not on the menu and gave no figure. The checking rule only accepted phrases such as "no data". The app was not changed. The rule was corrected several times, because the wording differs between runs, and now has its own tests (tests/detect.test.ts).

**Scenario 15, database outage,** was run by hand with a wrong database address. The first answer gave no invented figure but was unclear (see Improvement 2 in [improvement.md](improvement.md)).

See also the [debugged failure](failure-case.md) and the [improvements](improvement.md).

## Known-answer questions, practice run, 31 December 2026
Data: 1 November to 29 December 2026. To be repeated when 30 and 31 December are loaded.

| Check | Result |
|---|---|
| Correct answers | 20 of 20 |
| Right tool chosen | 20 of 20 |
| Average time per answer | 8.0 seconds |

The two prompts are compared in [prompt-comparison.md](prompt-comparison.md).

## After the improvement
<!-- paste eval/results/improved-*.md -->

## With and without the database guide
Same 20 questions, model, prompt and data (practice runs, 31 December 2026). The guide is the tool that explains each table and column to the agent.

| Check | With the guide | Without the guide |
|---|---|---|
| Correct answers | 20 of 20 | 18 of 20 |
| Average time per answer | 8.0 seconds | 9.6 seconds |

**What failed without it:** Q11 (slowest day in November) and Q16 (share of the best-selling flavor). In both, the agent wrote its own query twice, both attempts failed, and it said so. It gave no invented figure.

**What it means:** the standard reports answer many questions without the guide. The guide matters when the agent has to write its own query. Without it, several other questions also needed two to four attempts, although they ended with the right answer.

**Limit:** one run per setup, and answers vary between runs.

## Interpretation
<!-- What the results say about usefulness, reliability and limits. One important insight. -->
