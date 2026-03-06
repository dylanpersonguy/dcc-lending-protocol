/**
 * DCC Lending Protocol — Database Client
 *
 * Drizzle ORM client setup with PostgreSQL via `postgres` driver.
 */

import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';

let _db: ReturnType<typeof drizzle> | null = null;
let _client: ReturnType<typeof postgres> | null = null;

export function getDb(databaseUrl: string) {
  if (!_db) {
    _client = postgres(databaseUrl, { max: 10 });
    _db = drizzle(_client, { schema });
  }
  return _db;
}

export async function closeDb(): Promise<void> {
  if (_client) {
    await _client.end();
    _client = null;
    _db = null;
  }
}

export { schema };
