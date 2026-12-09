import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "./schema.js";

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://harvest:harvest@localhost:5432/harvest" });
export const db = drizzle(pool, { schema });
