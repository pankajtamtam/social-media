/**
 * Integration tests for the auth flow. Requires a real MySQL + Redis.
 * Skipped automatically when SKIP_INTEGRATION=1 (the default outside CI).
 *
 * Run locally:
 *   docker compose up -d mysql redis
 *   DATABASE_URL=... REDIS_URL=... SKIP_INTEGRATION=0 npm test
 */
import request from 'supertest';
import { testApp } from '../helpers/app';
import { truncateAll, disconnect } from '../helpers/db';
import { seedMinimal, type MinimalSeed } from '../fixtures/seed-minimal';

const RUN = process.env.SKIP_INTEGRATION !== '1';
const d = RUN ? describe : describe.skip;

d('auth integration', () => {
  const app = testApp();
  let seed: MinimalSeed;

  beforeAll(async () => {
    await truncateAll();
    seed = await seedMinimal();
  });

  afterAll(async () => { await disconnect(); });

  it('rejects invalid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: seed.superAdmin.email, password: 'wrong-password' });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('issues access + refresh on valid login', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: seed.superAdmin.email, password: seed.passwordPlaintext });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toMatch(/^eyJ/);
    expect(res.body.user.email).toBe(seed.superAdmin.email);
    expect(res.body.user.roles).toContain('SUPER_ADMIN');

    const cookies = (res.headers['set-cookie'] ?? []) as string[];
    expect(cookies.some((c) => c.startsWith('__rt='))).toBe(true);
  });

  it('rotates refresh token + revokes reuse', async () => {
    const login = await request(app).post('/api/auth/login').send({ email: seed.superAdmin.email, password: seed.passwordPlaintext });
    const cookie = (login.headers['set-cookie'] as string[]).find((c) => c.startsWith('__rt='))!;

    const r1 = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(r1.status).toBe(200);
    expect(r1.body.accessToken).toBeDefined();

    // Reuse of the original refresh token must fail (family revoked).
    const r2 = await request(app).post('/api/auth/refresh').set('Cookie', cookie);
    expect(r2.status).toBe(401);
  });

  it('/auth/me requires Bearer token', async () => {
    const noToken = await request(app).get('/api/auth/me');
    expect(noToken.status).toBe(401);

    const login = await request(app).post('/api/auth/login').send({ email: seed.superAdmin.email, password: seed.passwordPlaintext });
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(seed.superAdmin.email);
  });
});
