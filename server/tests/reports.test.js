import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createTestContext } from './testHelper.js';
import { getPreviousMonthRange } from '../src/utils/dateUtils.js';

describe('Reports API & Date Calculations', () => {
  let ctx;
  let token;

  beforeEach(async () => {
    ctx = await createTestContext({ today: '2026-10-20' });
    const reg = await request(ctx.app).post('/api/auth/register').send({
      name: 'Report User',
      email: 'reports@example.com',
      password: 'Password123!',
    });
    token = reg.body.token;
  });

  it('computes Daily, Month-to-date, and Monthly (previous month) reports accurately', async () => {
    const sample = [
      // Previous month (September 2026)
      { date: '2026-09-01', slot: 'Morning (fasting)', value: 90 },
      { date: '2026-09-15', slot: 'After lunch', value: 160 },
      { date: '2026-09-30', slot: 'After dinner', value: 125 },
      // Month-to-date (Oct 1 - Oct 15, 2026)
      { date: '2026-10-01', slot: 'Morning (fasting)', value: 100 },
      { date: '2026-10-15', slot: 'After dinner', value: 141 },
      { date: '2026-10-15', slot: 'Morning (fasting)', value: 95 },
      { date: '2026-10-15', slot: 'After lunch', value: 155 },
      // After selectedDate (should NOT appear in 2026-10-15 MTD report)
      { date: '2026-10-18', slot: 'Morning (fasting)', value: 220 },
    ];

    for (const item of sample) {
      const res = await request(ctx.app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${token}`)
        .send(item);
      expect(res.status).toBe(201);
    }

    const reportRes = await request(ctx.app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(reportRes.status).toBe(200);
    const { daily, monthToDate, monthly } = reportRes.body;

    // Daily: 15 Oct 2026 -> [95, 155, 141] => sum 391, avg 130.3
    expect(daily.startDate).toBe('2026-10-15');
    expect(daily.endDate).toBe('2026-10-15');
    expect(daily.count).toBe(3);
    expect(daily.highest).toBe(155);
    expect(daily.lowest).toBe(95);
    expect(daily.average).toBe(130.3);
    expect(daily.readings.map((r) => r.slot)).toEqual([
      'Morning (fasting)',
      'After lunch',
      'After dinner',
    ]);

    // Month-to-date: 1 Oct - 15 Oct 2026 -> [100, 95, 155, 141] => sum 491, avg 122.8
    expect(monthToDate.startDate).toBe('2026-10-01');
    expect(monthToDate.endDate).toBe('2026-10-15');
    expect(monthToDate.count).toBe(4);
    expect(monthToDate.highest).toBe(155);
    expect(monthToDate.lowest).toBe(95);
    expect(monthToDate.average).toBe(122.8);

    // Monthly (previous month): 1 Sep - 30 Sep 2026 -> [90, 160, 125] => sum 375, avg 125
    expect(monthly.startDate).toBe('2026-09-01');
    expect(monthly.endDate).toBe('2026-09-30');
    expect(monthly.count).toBe(3);
    expect(monthly.highest).toBe(160);
    expect(monthly.lowest).toBe(90);
    expect(monthly.average).toBe(125);
  });

  it('returns empty stats when no readings exist for a date', async () => {
    const res = await request(ctx.app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.daily).toMatchObject({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });
    expect(res.body.monthToDate).toMatchObject({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
    expect(res.body.monthly).toMatchObject({
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    });
  });

  it('calculates previous month boundaries across year and leap-year transitions', () => {
    expect(getPreviousMonthRange('2026-01-15')).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    });
    expect(getPreviousMonthRange('2024-03-10')).toEqual({
      start: '2024-02-01',
      end: '2024-02-29',
    });
    expect(getPreviousMonthRange('2026-03-10')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    });
  });
});
