import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { config } from "../core/config.js";
import * as schema from "./schema/index.js";

const pool = new pg.Pool({ connectionString: config.DATABASE_URL });
export const db = drizzle(pool, { schema });
