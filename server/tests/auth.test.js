import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createTestContext } from './testHelper.js';

describe('Authentication API', () => {
  let ctx;

  beforeEach(async () => {
    ctx = await createTestContext();
  });

  it('registers a user, hashes password with bcrypt, and returns a token', async () => {
    const res = await request(ctx.app).post('/api/auth/register').send({
      name: 'Priya Patel',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({
      name: 'Priya Patel',
      email: 'priya@example.com',
    });
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.password_hash).toBeUndefined();

    // Verify stored password in DB is bcrypt-hashed, never plain text
    const dbUser = await ctx.db.query(
      'SELECT password_hash FROM users WHERE email = $1',
      ['priya@example.com']
    );
    const hash = dbUser.rows[0].password_hash;
    expect(hash).not.toBe('Password123!');
    expect(hash).toMatch(/^\$2[aby]\$/);
  });

  it('rejects duplicate email registration with 409', async () => {
    await request(ctx.app).post('/api/auth/register').send({
      name: 'Priya Patel',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    const dupRes = await request(ctx.app).post('/api/auth/register').send({
      name: 'Priya Two',
      email: 'PRIYA@example.com',
      password: 'Password123!',
    });

    expect(dupRes.status).toBe(409);
    expect(dupRes.body.error).toMatch(/already exists/i);
  });

  it('logs in an existing user and rejects wrong password', async () => {
    await request(ctx.app).post('/api/auth/register').send({
      name: 'Priya Patel',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    const okRes = await request(ctx.app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'Password123!',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.token).toBeTruthy();

    const badRes = await request(ctx.app).post('/api/auth/login').send({
      email: 'priya@example.com',
      password: 'wrong-password',
    });
    expect(badRes.status).toBe(401);
  });

  it('protects /api/auth/me with JWT', async () => {
    const unauth = await request(ctx.app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(ctx.app).post('/api/auth/register').send({
      name: 'Priya Patel',
      email: 'priya@example.com',
      password: 'Password123!',
    });

    const me = await request(ctx.app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('priya@example.com');
  });
});
