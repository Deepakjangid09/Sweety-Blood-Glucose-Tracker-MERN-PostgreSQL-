import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getPool } from './pool.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initDatabase(db = getPool()) {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = await fs.readFile(schemaPath, 'utf8');
  await db.query(sql);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const pool = getPool();
  initDatabase(pool)
    .then(() => {
      console.log('Database schema initialized successfully.');
    })
    .catch((err) => {
      console.error('Failed to initialize database schema:', err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
