/**
 * Establishes postgres server connection pool
 * Initializes the DB with ./schema.sql
 * @author Parth Naik
 */

import { Pool } from "pg";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import "dotenv/config";

export const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASS,
  port: Number(process.env.DB_PORT || 5432)
});

export async function initDB(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(readFileSync(join(import.meta.dirname, "schema.sql"), "utf8"));
    console.log("Connected to PostgreSQL");
  } 
  finally {
    client.release();
  }
}