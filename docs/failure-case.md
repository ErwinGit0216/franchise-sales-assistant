# Debugged failure case: the app froze when comparing two months

1. **Input:** "How did December compare with November?" (30 December 2026, first question on real data)
2. **Expected:** Sales for both months and the change between them, within about a minute.
3. **What happened:** The page showed "Running a tested report…" and "Thinking…" and never answered.
4. **Trace or log evidence:** Screenshot of the frozen page. The live status showed that the agent had already chosen the right tool, so the problem was after that point. Tracing was not switched on yet.
5. **Root cause:** To compare two months, the agent ran two reports at the same time over one database connection. The most likely cause is that the connection pooler lost the second query, because it arrived before the first had finished. This was reproduced locally with a stand-in that drops such early queries; the pooler itself was not inspected.
6. **Fix:** Queries are now sent one after the other (`max_pipeline: 1`), and a 15-second limit stops an endless wait (lib/db.ts).
7. **Result after the fix:** The same question was answered, and the figures matched the separately built answer key.
8. **Before-and-after proof:** The first version was run again on 1 January 2027 with all 34 tests. It froze on this question only, and the fixed version passed all 34 ([results](evaluation.md)). Screenshots of the frozen page, of the correct answer on the PC, and of the correct answer online.
9. **Remaining limitation:** Two reports now take slightly longer because they run in turn. A query slower than 15 seconds returns a clear message instead of a result.
