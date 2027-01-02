import "server-only";
import { Pool, type QueryResultRow } from "pg";
import { readFileSync } from "node:fs";
import path from "node:path";

const g = globalThis as unknown as { __nimboPool?: Pool; __nimboMigrated?: Promise<void> };

export const pool =
  g.__nimboPool ??
  (g.__nimboPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 30_000,
  }));

export async function migrate() {
  if (!g.__nimboMigrated) {
    g.__nimboMigrated = (async () => {
      const sql = readFileSync(path.join(process.cwd(), "sql", "schema.sql"), "utf8");
      await pool.query(sql);
    })();
  }
  return g.__nimboMigrated;
}

export async function q<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  await migrate();
  const r = await pool.query<T>(text, params);
  return r.rows;
}

export async function one<T extends QueryResultRow = QueryResultRow>(text: string, params: unknown[] = []) {
  const rows = await q<T>(text, params);
  return rows[0] ?? null;
}
