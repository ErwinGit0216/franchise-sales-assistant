import postgres from 'postgres';

let client: postgres.Sql | null = null;

/** Read-only connection used by the app. The database user itself cannot write. */
export function db(): postgres.Sql {
  if (!client) {
    const url = process.env.DATABASE_URL_READONLY;
    if (!url) throw new Error('DATABASE_URL_READONLY is not set');
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    // The agent may run two reports at once. max_pipeline 1 sends them one after the other, because the Supabase
    // pooler can lose a query that arrives before the previous one has finished. query_timeout (seconds) stops an endless wait.
    client = postgres(url, { max: 1, max_pipeline: 1, query_timeout: 15, prepare: false, idle_timeout: 20, connect_timeout: 10, ssl: local ? false : 'require' });
  }
  return client;
}

/** Runs a checked SELECT inside a read-only transaction with a 5-second limit. */
export async function runReadOnly(query: string): Promise<Record<string, unknown>[]> {
  const rows = await db().begin('read only', async (tx) => {
    await tx.unsafe('set local statement_timeout = 5000');
    return tx.unsafe(query);
  });
  return rows as unknown as Record<string, unknown>[];
}

/** Changes whenever data is re-imported; used to clear the cache. */
export async function getDataVersion(): Promise<string> {
  const rows = await db()`select value from app_meta where key = 'data_version'`;
  return (rows[0]?.value as string | undefined) ?? '0';
}
