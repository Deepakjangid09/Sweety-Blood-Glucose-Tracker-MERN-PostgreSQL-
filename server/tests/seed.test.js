import { describe, it, expect } from 'vitest';
import { createTestContext } from './testHelper.js';
import { DEMO_USER, seedDatabase } from '../src/db/seed.js';
import { getReports } from '../src/services/reportService.js';

describe('Database Seed Script', () => {
  it('seeds demo user and sample readings idempotently across daily, MTD, and previous month', async () => {
    const { db } = await createTestContext({ today: '2026-10-15' });

    const firstRun = await seedDatabase(db, '2026-10-15', { skipInit: true });
    expect(firstRun.user.email).toBe(DEMO_USER.email);
    expect(firstRun.readingsInserted).toBeGreaterThan(20);

    // Running again should not duplicate rows or fail
    const secondRun = await seedDatabase(db, '2026-10-15', { skipInit: true });
    expect(secondRun.readingsInserted).toBe(firstRun.readingsInserted);

    const reports = await getReports(db, secondRun.user.id, '2026-10-15');
    expect(reports.daily.count).toBe(3);
    expect(reports.monthToDate.count).toBeGreaterThan(3);
    expect(reports.monthly.count).toBeGreaterThan(0);
  });
});
