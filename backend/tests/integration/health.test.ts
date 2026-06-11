import request from 'supertest';
import { testApp } from '../helpers/app';

describe('health endpoints', () => {
  const app = testApp();

  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/version reports a name', async () => {
    const res = await request(app).get('/api/version');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('orm-platform-backend');
  });
});
