import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

/** Dedicated client for LISTEN (cannot use pool for long-lived listen) */
export function createListenClient() {
  const client = new pg.Client({
    connectionString: process.env.DATABASE_URL,
  });
  return client;
}
