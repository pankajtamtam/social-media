/**
 * RBAC integration — confirms a valid JWT without the required permission
 * is rejected at the route layer.
 */
import request from 'supertest';
import { testApp } from '../helpers/app';
import { bearerFor } from '../helpers/auth';

const RUN = process.env.SKIP_INTEGRATION !== '1';
const d = RUN ? describe : describe.skip;

d('rbac integration', () => {
  const app = testApp();

  it('GET /api/users requires user:read', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', bearerFor({ permissions: ['case:read'] }));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('GET /api/users succeeds with user:read', async () => {
    const res = await request(app)
      .get('/api/users')
      .set('Authorization', bearerFor({ permissions: ['user:read'] }));
    // Either 200 with a (possibly empty) page, or 500 if DB unreachable —
    // the test asserts the auth middleware passed.
    expect(res.status).not.toBe(401);
    expect(res.status).not.toBe(403);
  });

  it('POST /api/cases/:id/assign requires case:assign', async () => {
    const res = await request(app)
      .post('/api/cases/1/assign')
      .set('Authorization', bearerFor({ permissions: ['case:read'] }))
      .send({ assignedToId: '1' });
    expect(res.status).toBe(403);
  });
});
