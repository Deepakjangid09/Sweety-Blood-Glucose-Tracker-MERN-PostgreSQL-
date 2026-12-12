import { config } from './config/env.js';
import { initDatabase } from './db/init.js';
import { getPool } from './db/pool.js';
import { createApp } from './app.js';

async function start() {
  const pool = getPool();
  await initDatabase(pool);

  const app = createApp({ db: pool });
  app.listen(config.port, () => {
    console.log(`Sweety API listening on http://localhost:${config.port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start Sweety server:', err);
  process.exit(1);
});
