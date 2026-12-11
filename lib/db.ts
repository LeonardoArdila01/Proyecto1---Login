import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

// Pool único reutilizado por toda la app para conectarse a Neon Postgres.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

attachDatabasePool(pool);
