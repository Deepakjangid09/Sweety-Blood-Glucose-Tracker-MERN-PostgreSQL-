import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createTestContext } from './testHelper.js';

async function registerAndToken(app, email, name = 'Test User') {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return res.body.token;
}

describe('Readings API & Validation', () => {
  let ctx;
  let tokenA;
  let tokenB;

  beforeEach(async () => {
    ctx = await createTestContext({ today: '2026-10-15' });
    tokenA = await registerAndToken(ctx.app, 'usera@example.com', 'User A');
    tokenB = await registerAndToken(ctx.app, 'userb@example.com', 'User B');
  });

  it('creates, lists, updates, and deletes readings for the authenticated user only', async () => {
    const createRes = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        date: '2026-10-15',
        slot: 'Morning (fasting)',
        value: 96,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.reading).toMatchObject({
      date: '2026-10-15',
      slot: 'Morning (fasting)',
      value: 96,
    });
    const readingId = createRes.body.reading.id;

    // User B sees 0 readings
    const listB = await request(ctx.app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.readings).toHaveLength(0);

    // User B cannot update or delete User A's reading
    const updateB = await request(ctx.app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 110 });
    expect(updateB.status).toBe(404);

    const deleteB = await request(ctx.app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(deleteB.status).toBe(404);

    // User A updates value cleanly
    const updateA = await request(ctx.app)
      .put(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 102 });
    expect(updateA.status).toBe(200);
    expect(updateA.body.reading.value).toBe(102);

    // User A deletes reading
    const deleteA = await request(ctx.app)
      .delete(`/api/readings/${readingId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(deleteA.status).toBe(200);
    expect(deleteA.body.deleted).toBe(true);
  });

  it('enforces all glucose reading validation rules with exact error messages', async () => {
    // 1. Value required
    const missingVal = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: '' });
    expect(missingVal.status).toBe(400);
    expect(missingVal.body.error).toBe('Please enter a glucose value.');

    // 2. Whole number between 40 and 600
    for (const badValue of [39, 601, 120.5, 'abc']) {
      const rangeRes = await request(ctx.app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: badValue });
      expect(rangeRes.status).toBe(400);
      expect(rangeRes.body.error).toBe('Value must be between 40 and 600 mg/dl.');
    }

    // 3. Future date rejected
    const futureRes = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-16', slot: 'Morning (fasting)', value: 110 });
    expect(futureRes.status).toBe(400);
    expect(futureRes.body.error).toBe('Date cannot be in the future.');

    // 4. Duplicate slot on the same date
    await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'After lunch', value: 145 });

    const dupSlot = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'After lunch', value: 150 });
    expect(dupSlot.status).toBe(409);
    expect(dupSlot.body.error).toBe(
      'You already have an After lunch reading for this date.'
    );

    // 5. Maximum 4 readings per day
    await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'Morning (fasting)', value: 95 });
    await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'After breakfast', value: 132 });
    await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'After dinner', value: 138 });

    const fifthRes = await request(ctx.app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'After lunch', value: 160 });
    expect(fifthRes.status).toBe(400);
    expect(fifthRes.body.error).toBe('You can add only 4 readings per day.');
  });

  it('supports pagination on GET /api/readings', async () => {
    const entries = [
      { date: '2026-10-15', slot: 'Morning (fasting)', value: 95 },
      { date: '2026-10-15', slot: 'After breakfast', value: 130 },
      { date: '2026-10-14', slot: 'Morning (fasting)', value: 98 },
      { date: '2026-10-14', slot: 'After lunch', value: 142 },
      { date: '2026-10-13', slot: 'After dinner', value: 128 },
    ];

    for (const entry of entries) {
      await request(ctx.app)
        .post('/api/readings')
        .set('Authorization', `Bearer ${tokenA}`)
        .send(entry);
    }

    const page1 = await request(ctx.app)
      .get('/api/readings?page=1&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(page1.status).toBe(200);
    expect(page1.body.readings).toHaveLength(2);
    expect(page1.body.pagination).toEqual({
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
    });

    const page3 = await request(ctx.app)
      .get('/api/readings?page=3&limit=2')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(page3.status).toBe(200);
    expect(page3.body.readings).toHaveLength(1);
  });
});
