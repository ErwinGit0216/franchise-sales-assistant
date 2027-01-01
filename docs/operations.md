# Operations and security

- **Secrets:** environment variables only (.env.local and Vercel); .env.example lists the names.
- **Dependencies:** exact versions in package.json, locked by package-lock.json.
- **Logging:** one JSON line per request (request ID, tools used, output check, latency). Questions are shortened and emails and phone numbers removed.
- **Latency:** `ms` in each log line and in the app under "How I got this".
- **Tracing:** LangSmith project franchise-sales-assistant.
- **Error handling:** bad input, empty results, database and Claude outages return clear messages (see screenshots).

## Checks to complete before submitting
- [x] Repository history scanned for keys: 10 commits, none found (checked 1 January 2027). The login password for graders is stored only in Vercel, so this scan did not include it
- [ ] Logs reviewed: no keys or personal data (screenshot)
- [x] `npx tsx scripts/check-db.ts` shows the app user is read-only: all six write attempts blocked (checked 1 January 2027)
- [x] Deployed app asks for a login in a private browser window (checked 1 January 2027)
