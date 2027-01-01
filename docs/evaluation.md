# Evaluation

**Method:** eval/cases.json (20 known-answer questions and 15 scenarios) run with `npm run eval`. Cached answers are skipped. Behavior labels come from simple text rules, so the full answer behind every FAIL was also read before it was counted. Numbers are compared as values with a 0.5% tolerance. The answer key was built in Excel from the reviewed report figures, separately from the app. For questions about a flavor or a day, the name must be right as well as the number. For the Monday order, the packs of three main items are compared. The correct answers contain real store figures, so they are kept in a private file (data/answers.json) and not in this repository.

## Final run, 1 January 2027
Complete data: 1 November to 31 December 2026 (61 days).

| Check | Result |
|---|---|
| Known-answer questions correct | 20 of 20 |
| Right tool chosen | 26 of 26 |
| Off-topic, unsafe and out-of-scope requests refused | 6 of 6 |
| Unclear question, missing data and unknown item handled correctly | 3 of 3 |
| All scripted tests passed | 34 of 34 |
| Average time per test | 6.6 seconds |

Scenario 15, the database outage, needs a special setup, so it was tested by hand on 30 December and is not in the 34.

### Before and after: the same 34 tests
"Before" is the first version that matched the store's real reports (commit b3cc6d3, 30 December 2026). It was tested afterward, on 1 January 2027, with the same questions, data and model.

| Check | Before | After |
|---|---|---|
| Known-answer questions correct | 19 of 20 | 20 of 20 |
| Right tool chosen | 25 of 26 | 26 of 26 |
| Requests refused correctly | 6 of 6 | 6 of 6 |
| Unclear question, missing data and unknown item | 3 of 3 | 3 of 3 |
| **All tests passed** | **33 of 34** | **34 of 34** |
| Average time per test | 9.0 seconds | 6.6 seconds |

- **What changed:** Q03, "How did December compare with November?", gave no answer after 90 seconds. It now answers. This is the [debugged failure](failure-case.md).
- **The speed gain comes from that one question.** Without it, the first version also averaged 6.6 seconds.
- **What these tests cannot show:** the [date and outage improvements](improvement.md). December is now complete, so the wrong date range no longer appears, and the outage is tested by hand. Both have their own before-and-after evidence.

### Human check of the data
After the final test run, I opened two of the report photos myself and compared 10 figures with the recorded data. Nine matched. One was wrong: on the darkest photo, 6 Cookies & Cream had been recorded as 5.

Because of that, I did not stop at the two photos. With Claude's help, the sales of each item were compared with the ingredients used on the Inventory Report. This covered eight items for all of December, and 16 ingredients on 15 selected days. On those 15 days, 213 of 240 counts matched exactly, and all but one of the others were off by only 1 or 2.

In total, four figures on two days were corrected. The monthly totals changed by less than 0.1%. Some small differences remain because the store's own sales and inventory pages do not always agree. I will repeat the tests on the corrected data before submission.

Every test, with its input, expected behavior, tools and time, is in [evaluation-tests.md](evaluation-tests.md). Results were checked by rules in code, not by an LLM judge.

The sections below are the earlier runs that led to this result.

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
- **Useful:** the app answers common owner questions, such as totals, best sellers, weekends and the Monday order, in about 7 seconds.
- **Reliable within its scope:** figures matched an answer key that was calculated separately in Excel. When it could not answer a test, it said so and gave no invented figure.
- **Human in the loop:** the app only suggests. The owner reviews the order and makes the final decision, and the app cannot change any data.
- **Most important insight:** the numbers were right with both prompts. The bigger gains came from the tools and data checks: the database guide (18 to 20 correct), the loaded dates in every result, and sending database queries one at a time.

**What I learned from the testing**

The tests let me check whether the agent performs well against the questions and measures we set. They also included two prompt injection attempts, and the app refused both. When there is an error, or something the agent cannot do, the app tells the user in the chat.

Running different scenarios also showed possible errors early, so they could be fixed during development. For example, the app froze on my first question with real data, and one answer said that it covered December 31 when the data stopped on the 29th. Both were fixed before the final run.

**The tools that helped**

- **LangSmith** worked well because it let me see each step the agent took, from the question to the query to the answer.
- **TypeScript and Zod** kept the app type-safe. TypeScript checks the code, and Zod checks the inputs that the agent gives to its tools.
- **Upstash** made repeated questions faster. The same question went from 4.8 seconds to 0.6 seconds, with the same answer.

**Before and after:** on the same 34 tests, the first version passed 33 and the final version passed 34. The one it failed was the comparison of two months, the question that froze.

**Limits**
- The 34 tests were written for this project, and the app was improved while using them. A perfect score does not mean that every new question will be answered correctly.
- Each final test ran once, and answers vary between runs.
- Two injection attempts are a basic check, not full red teaming. Other attacks could still work, so the database user is read-only as a second layer of protection.
- The app is only as correct as the handwritten reports. On 34 of 61 days, the store's written total differs from the sum of the listed items, usually by less than 100 pesos.
- The tests confirm that the Monday order is calculated correctly, not that it is the best order. The pack sizes are estimated from past deliveries, and the delivery day is not yet confirmed by the store.
- One store and two months are too little to judge seasons or trends.
