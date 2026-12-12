import pg from 'pg';
import { config } from '../config/env.js';

// Return PostgreSQL DATE columns (OID 1082) as plain 'YYYY-MM-DD' strings
// so timezone offsets never shift a calendar date.
pg.types.setTypeParser(1082, (value) => value);

const { Pool } = pg;

let defaultPool = null;

export function createPool(connectionString = config.databaseUrl) {
  return new Pool({
    connectionString,
  });
}

export function getPool() {
  if (!defaultPool) {
    defaultPool = createPool();
  }
  return defaultPool;
}
