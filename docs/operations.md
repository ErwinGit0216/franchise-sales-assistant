# Operations and security

- **Secrets:** environment variables only (.env.local and Vercel); .env.example lists the names.
- **Dependencies:** exact versions in package.json, locked by package-lock.json.
- **Logging:** one JSON line per request (request ID, tools used, output check, latency). Questions are shortened and emails and phone numbers removed.
- **Latency:** `ms` in each log line and in the app under "How I got this".
- **Tracing:** LangSmith project franchise-sales-assistant.
- **Error handling:** bad input, empty results, database and Claude outages return clear messages (see screenshots).

## Checks to complete before submitting
- [ ] Repository history scanned for keys (date and result)
- [ ] Logs reviewed: no keys or personal data (screenshot)
- [ ] `npx tsx scripts/check-db.ts` shows the app user is read-only (screenshot)
- [ ] Deployed app asks for a login in an incognito window
