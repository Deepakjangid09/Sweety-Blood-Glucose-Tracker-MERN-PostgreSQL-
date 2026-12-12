import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { newDb } from 'pg-mem';
import { createApp } from '../src/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createTestContext({ today = '2026-10-15' } = {}) {
  const mem = newDb({ autoCreateForeignKeyIndices: true });
  const schemaPath = path.resolve(__dirname, '../src/db/schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  mem.public.none(schemaSql);

  const { Pool } = mem.adapters.createPg();
  const db = new Pool();
  const app = createApp({
    db,
    getToday: () => today,
  });

  return { mem, db, app };
}
