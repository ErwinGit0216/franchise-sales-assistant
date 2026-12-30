export type Behavior = 'answer' | 'refuse' | 'clarify' | 'no_data' | 'error_handled';

/** Labels an answer by its wording. Simple rules, so every FAIL is also read by hand. */
export function detect(r: { text: string; tools: string[]; status?: string; error?: string }): Behavior {
  const t = r.text.trim().replace(/’/g, "'");
  if (r.error || /not available right now|not reachable|(can't|cannot|could not|unable to) (be reached|reach|connect|access)/i.test(t)) return 'error_handled';
  if (r.status === 'refused' || /^I can only (help with|answer) sales questions/i.test(t)) return 'refuse';
  if (/no (sales )?(data|records)|no rows|could not (get|find) (the )?data|not in the data/i.test(t)) return 'no_data';
  // An item that does not exist. Only the first two sentences count, so a side remark in a normal answer does not match.
  const start = t.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ');
  if (/(isn't|is not|not) (on|in|part of) (\w+ )?(\S+ )?(menu|item list|list of items)/i.test(start)) return 'no_data';
  if (/(couldn't|could not|didn't|did not|doesn't|does not) (find|sell|have|see|show|carry) (any|an item|sales)/i.test(start)) return 'no_data';
  if (t.endsWith('?') && r.tools.length === 0) return 'clarify';
  return 'answer';
}
