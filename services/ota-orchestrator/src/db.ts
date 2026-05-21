import { Pool } from "pg";
import { logger } from "./logger";

export async function connectPg(dsn: string): Promise<Pool> {
  const pool = new Pool({
    connectionString: dsn,
    max: Number(process.env.PG_POOL_MAX ?? 20),
    application_name: "ota-orchestrator"
  });
  pool.on("error", (err) => logger.error({ err }, "pg pool error"));
  await pool.query("SELECT 1");
  return pool;
}

export async function tx<T>(pool: Pool, fn: (q: Pool["query"]) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c.query.bind(c));
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
