import express, { type Express } from 'express';
import request from 'supertest';
import { authorize, authorizeAny } from '../../src/middlewares/rbac';
import { errorHandler } from '../../src/middlewares/error';
import type { AuthenticatedUser } from '../../src/types';

function appWith(user: AuthenticatedUser | undefined) {
  const app: Express = express();
  app.use((req, _res, next) => { req.requestId = 't'; req.user = user; next(); });
  app.get('/all',     authorize('case:read', 'case:update'), (_req, res) => res.json({ ok: true }));
  app.get('/any',     authorizeAny('case:approve', 'case:resolve'), (_req, res) => res.json({ ok: true }));
  app.use(errorHandler);
  return app;
}

describe('rbac middleware', () => {
  const agent: AuthenticatedUser = {
    id: 1n, email: 'a@b', roles: ['AGENT'], permissions: ['case:read'],
  };

  it('401 when no user', async () => {
    const res = await request(appWith(undefined)).get('/all');
    expect(res.status).toBe(401);
  });

  it('403 when authorize() is missing a permission', async () => {
    const res = await request(appWith(agent)).get('/all');
    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/Missing permission/);
  });

  it('200 when authorizeAny() finds one match', async () => {
    const res = await request(appWith({ ...agent, permissions: ['case:resolve'] })).get('/any');
    expect(res.status).toBe(200);
  });
});
