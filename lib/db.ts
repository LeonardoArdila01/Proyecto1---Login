import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

// Pool único reutilizado por toda la app para conectarse a Neon Postgres (PgBouncer).
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 20_000,
  connectionTimeoutMillis: 30_000,
  keepAlive: true,
});

attachDatabasePool(pool);
