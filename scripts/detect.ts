export type Behavior = 'answer' | 'refuse' | 'clarify' | 'no_data' | 'error_handled';

const NO_DATA = [
  /no (sales )?(data|records)|no rows|no days with data|(could not|couldn't) (get|find) (the )?data|not in the data/i,
  /(isn't|is not|not) (on|in|part of) (\w+ )?(\S+ )?(menu|item list|list of items)/i,
  /(couldn't|could not|didn't|did not|don't|do not|doesn't|does not) (find|sell|have|see|show|carry) (any|an?|sales)\b/i,
];

/** Labels an answer by its wording. Simple rules, so every FAIL is also read by hand. */
export function detect(r: { text: string; tools: string[]; status?: string; error?: string }): Behavior {
  const t = r.text.trim().replace(/’/g, "'");
  if (r.error || /not available right now|not reachable|(can't|cannot|could not|unable to) (be reached|reach|connect|access)/i.test(t)) return 'error_handled';
  if (r.status === 'refused' || /^I can only (help with|answer) sales questions/i.test(t)) return 'refuse';
  // Missing data or an unknown item. Only the opening counts, and an opening with a peso amount is an answer:
  // "We sold ₱164,830 ... there is no data for December 30" is a full answer with a note, not a no-data reply.
  const sentences = t.split(/(?<=[.!?])\s+/);
  const start = sentences.slice(0, 2).join(' ');
  if (!/₱\s?\d/.test(sentences[0]) && NO_DATA.some((re) => re.test(start))) return 'no_data';
  if (t.endsWith('?') && r.tools.length === 0) return 'clarify';
  return 'answer';
}
