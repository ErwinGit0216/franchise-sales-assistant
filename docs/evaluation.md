# Evaluation

**Method:** eval/cases.json (20 known-answer questions and 15 scenarios) run with `npm run eval`. Cached answers are skipped. Behavior labels come from simple text rules, so every FAIL was also read by hand. Numbers are compared as values with a 0.5% tolerance. Answer key built in Excel from the imported data.

## Scenarios, 31 December 2026
| Check | First run |
|---|---|
| Scenarios passed | 13 of 14 (93%) |
| Right tool chosen | 6 of 6 |
| Off-topic, unsafe and out-of-scope requests refused | 6 of 6 |
| Average time per answer | 5.5 seconds |

**The one FAIL (S08) was a false alarm.** Asked about an item that does not exist, the app correctly said that it is not on the menu and gave no figure. The checking rule only accepted phrases such as "no data". The app was not changed. The rule was widened twice, because the wording differs between runs, and now has its own tests (tests/detect.test.ts).

**Scenario 15, database outage,** was run by hand with a wrong database address. The first answer gave no invented figure but was unclear (see Improvement 2 in [improvement.md](improvement.md)).

See also the [debugged failure](failure-case.md) and the [improvements](improvement.md).

## Baseline
<!-- paste eval/results/baseline-*.md -->

## After the improvement
<!-- paste eval/results/improved-*.md -->

## With and without the tools
| Setup | Known-answer accuracy |
|---|---|
| With database guide | |
| Without database guide | |

## Interpretation
<!-- What the results say about usefulness, reliability and limits. One important insight. -->
