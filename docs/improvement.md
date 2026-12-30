# Improvements

## 1. Honest dates
1. **Weakness:** Answers claimed to cover days that were not loaded.
2. **Evidence that showed it:** An answer said "every day from 1 to 31 December" while the data stopped on the 29th.
3. **Change made:** Every tool result now carries the first and last day really loaded. The prompt tells the agent to use them and to say when a month is incomplete (lib/summaries.ts, lib/tools.ts, lib/prompts.ts).
4. **Why this change:** An owner could take an incomplete month for a complete one. The agent cannot know what is missing unless the data tells it.
5. **Before:** "I looked at every day from 1 to 31 December."
6. **After:** "I only have data from December 1 to December 29, so December 30 and 31 aren't counted."
7. **Was the goal achieved?** Yes, for the same question asked before and after the change.
8. **Remaining limitation:** It reports missing days at the start or end of the data. A gap in the middle shows only as a lower number of days.

## 2. Clear message when the database is down
1. **Weakness:** The app did not say that the database was down.
2. **Evidence that showed it:** With a wrong database address, it said the report "failed twice and returned no error details", and a planning note was visible in the answer.
3. **Change made:** The error code is now read as well as the message, the agent no longer retries an unreachable database, and working notes are hidden.
4. **Why this change:** The refused connection arrived with a code but an empty message, so it was not recognized.
5. **Before:** Unclear cause, 2 attempts, 6.4 seconds.
6. **After:** "The sales database can't be reached right now", 1 attempt, 3.7 seconds. No figure was invented in either case.
7. **Was the goal achieved?** Yes, checked by hand and with two automated tests (tests/errors.test.ts).
8. **Remaining limitation:** There is no automatic retry later; the owner has to ask again.
