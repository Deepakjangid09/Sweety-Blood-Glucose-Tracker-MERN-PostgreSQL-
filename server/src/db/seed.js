import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcrypt';
import { getPool } from './pool.js';
import { initDatabase } from './init.js';
import { getLocalTodayString, getPreviousMonthRange, shiftDateString } from '../utils/dateUtils.js';
import { READING_SLOTS } from '../utils/validation.js';

const __filename = fileURLToPath(import.meta.url);

export const DEMO_USER = {
  name: 'Deepak Jangid',
  email: 'deepak@sweety.app',
  password: 'Password123!',
};

export async function seedDatabase(
  db = getPool(),
  todayStr = getLocalTodayString(),
  { skipInit = false } = {}
) {
  if (!skipInit) {
    await initDatabase(db);
  }

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [
    DEMO_USER.email,
  ]);

  let userId;
  if (existing.rows.length > 0) {
    userId = existing.rows[0].id;
  } else {
    const passwordHash = await bcrypt.hash(DEMO_USER.password, 10);
    const created = await db.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [DEMO_USER.name, DEMO_USER.email, passwordHash]
    );
    userId = created.rows[0].id;
  }

  await db.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const sampleReadings = [];

  // Today: 3 readings (leaving 'After dinner' open for quick testing)
  const todayValues = [98, 134, 146];
  for (let i = 0; i < 3; i += 1) {
    sampleReadings.push({
      date: todayStr,
      slot: READING_SLOTS[i],
      value: todayValues[i],
    });
  }

  // Current month prior days (up to 10 days back within current month)
  const [yearStr, monthStr, dayStr] = todayStr.split('-');
  const currentDay = Number(dayStr);
  const currentMonthStart = `${yearStr}-${monthStr}-01`;
  const daysBack = Math.min(currentDay - 1, 10);

  for (let offset = 1; offset <= daysBack; offset += 1) {
    const date = shiftDateString(todayStr, -offset);
    if (date < currentMonthStart) break;
    const base = 95 + ((offset * 7) % 25);
    sampleReadings.push(
      { date, slot: 'Morning (fasting)', value: base },
      { date, slot: 'After breakfast', value: base + 36 },
      { date, slot: 'After lunch', value: base + 44 },
      { date, slot: 'After dinner', value: base + 29 }
    );
  }

  // Previous month sample days across the whole month
  const prevRange = getPreviousMonthRange(todayStr);
  const prevDays = [2, 6, 10, 14, 19, 24, 27];
  const prevPrefix = prevRange.start.slice(0, 8);
  const maxPrevDay = Number(prevRange.end.slice(8, 10));

  for (const d of prevDays) {
    if (d > maxPrevDay) continue;
    const date = `${prevPrefix}${String(d).padStart(2, '0')}`;
    const base = 92 + ((d * 5) % 28);
    sampleReadings.push(
      { date, slot: 'Morning (fasting)', value: base },
      { date, slot: 'After breakfast', value: base + 41 },
      { date, slot: 'After lunch', value: base + 52 },
      { date, slot: 'After dinner', value: base + 33 }
    );
  }

  for (const item of sampleReadings) {
    await db.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)`,
      [userId, item.date, item.slot, item.value]
    );
  }

  return {
    user: {
      id: userId,
      name: DEMO_USER.name,
      email: DEMO_USER.email,
      password: DEMO_USER.password,
    },
    readingsInserted: sampleReadings.length,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const pool = getPool();
  seedDatabase(pool)
    .then((summary) => {
      console.log('Seed completed successfully:');
      console.log(`  Demo user: ${summary.user.email} / ${summary.user.password}`);
      console.log(`  Readings inserted: ${summary.readingsInserted}`);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
