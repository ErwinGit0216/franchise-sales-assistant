/** Checks the agent's own SQL before it reaches the database (the read-only user is the second line of defense). */
const FORBIDDEN =
  /\b(insert|update|delete|drop|alter|create|grant|revoke|truncate|copy|call|do|merge|vacuum|analyze|comment|security|set|reset|lock|listen|notify|prepare|execute|pg_sleep|pg_read_file|pg_ls_dir|dblink)\b/i;
const SYSTEM_TABLES = /\b(pg_[a-z_]+|information_schema)\b/i;
export const ROW_LIMIT = 200;

export type SqlCheck = { ok: true; sql: string } | { ok: false; reason: string };

export function checkSelectSql(raw: string): SqlCheck {
  let sql = raw.trim().replace(/;\s*$/, '');
  if (!sql) return { ok: false, reason: 'The query is empty.' };
  if (sql.length > 2000) return { ok: false, reason: 'The query is too long.' };
  if (sql.includes(';')) return { ok: false, reason: 'Only one statement is allowed.' };
  if (/--|\/\*/.test(sql)) return { ok: false, reason: 'Comments are not allowed in queries.' };
  if (!/^(select|with)\b/i.test(sql)) return { ok: false, reason: 'Only SELECT queries are allowed.' };
  if (FORBIDDEN.test(sql)) return { ok: false, reason: 'The query uses a command that is not allowed.' };
  if (SYSTEM_TABLES.test(sql)) return { ok: false, reason: 'System tables are not available.' };
  if (!/\bdaily_sales\b/i.test(sql)) return { ok: false, reason: 'Queries must read from daily_sales.' };
  if (/\bdaily_inventory\b/i.test(sql)) return { ok: false, reason: 'Inventory is only used by the Monday order suggestion.' };
  sql = `select * from (${sql}) as q limit ${ROW_LIMIT}`;
  return { ok: true, sql };
}
