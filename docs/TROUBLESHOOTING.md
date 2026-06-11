# Troubleshooting Guide

Common issues and resolutions. For incident response, see [SECURITY_GUIDE.md §14](SECURITY_GUIDE.md#14-incident-response-checklist).

When asking for help, always include:

- `X-Request-Id` from the failing response
- Full container logs around the timestamp: `docker compose logs --since=10m <service>`
- Output of `docker compose ps`
- Git SHA from `GET /api/version`

---

## 1. Stack Won't Start

### Symptom: `docker compose up` exits immediately

Check service-by-service:

```bash
docker compose ps
docker compose logs mysql
docker compose logs redis
docker compose logs backend
docker compose logs frontend
docker compose logs nginx
```

### Symptom: `mysql` healthcheck never passes

- First boot can take 30-60 seconds while MySQL initialises data dir.
- Confirm volume isn't full: `df -h`.
- Confirm `MYSQL_ROOT_PASSWORD` is set (in `.env`).
- If you changed `MYSQL_*` values after first boot, the existing data volume retains the original credentials — either reset (`docker compose down -v`, **destroys data**) or update the in-DB credentials with the original root password.

### Symptom: Nginx returns 502

- Backend not ready. `docker compose logs backend` and look for `Listening on :4000`.
- Backend booted but Prisma can't connect. Look for `P1001`.

---

## 2. Database Issues

### `P1001: Can't reach database server`

- Wrong `DATABASE_URL`. Format: `mysql://user:pass@host:3306/db?connection_limit=10`.
- MySQL not yet healthy. Wait, then retry.
- Network: from backend container, `nc -zv mysql 3306` should succeed.

### `P1010: User does not have access`

- The user defined in `DATABASE_URL` lacks privileges on the database. Grant or recreate per [INSTALLATION.md §3.1](INSTALLATION.md#31-database--redis).

### `P3009: migrate found failed migration`

- A previous `prisma migrate deploy` partially applied a migration.
- Investigate `_prisma_migrations` table, identify the failed row, fix the schema manually, then `npx prisma migrate resolve --applied <name>`. **Do not** delete migration rows without DBA sign-off.

### Duplicate-key errors on ingestion

- Connector ingestion is idempotent on `(platform_id, external_id)`. A duplicate key indicates the unique index was dropped — re-apply migration.

---

## 3. Authentication

### Login returns 401 with seeded credentials

- Did you run `npm run seed`? `docker compose exec backend npm run seed`.
- Default passwords get rotated by `seed` only on first run. If you've changed them, you'll need the new values.

### Login returns 423 (Locked)

- Account is locked after repeated failures. Reset:
  ```sql
  UPDATE users SET status = 'ACTIVE' WHERE email = 'agent1@orm.local';
  ```
  or wait the auto-unlock window (default 30 minutes).

### `Refresh token invalid` immediately after login

- Cookie not being sent because the SPA is on a different origin than the API. Set `CORS_ORIGINS` to include the SPA origin and confirm `withCredentials: true` on the Axios client.
- Cookie blocked because the API is `http` but the cookie is marked `Secure`. In dev, set `COOKIE_SECURE=false`.

### `JsonWebTokenError: invalid signature`

- `JWT_SECRET` differs between the issuing replica and the verifying replica. Ensure all replicas share the same secret.

---

## 4. Permissions / RBAC

### User logs in but sees "403 Forbidden" everywhere

- Their roles weren't seeded or have no permissions. Check:
  ```sql
  SELECT r.name, p.code
    FROM user_roles ur
    JOIN roles r ON r.id = ur.role_id
    LEFT JOIN role_permissions rp ON rp.role_id = r.id
    LEFT JOIN permissions p ON p.id = rp.permission_id
   WHERE ur.user_id = ?;
  ```
- Clear the user's RBAC cache: `DEL rbac:user:<id>` in Redis.

---

## 5. Inbox / Cases

### Inbox is empty after seeding

- Cases are created from mentions via the ingestion worker. Confirm worker is running:
  ```bash
  docker compose logs worker --tail=200
  ```
- Manually re-run the ingest job:
  ```bash
  docker compose exec backend npm run job:ingest
  ```

### Reply stays in `PENDING_APPROVAL` forever

- No supervisor available. Either promote a user or directly approve via Swagger / DB.
- Notification not delivered: check `notifications` table for the supervisor user.

### Reply publish fails

- Connector returned an error. Inspect `case_replies.status = 'FAILED'` and the latest entry in `audit_logs` with `action='REPLY_PUBLISH_FAILED'`. The connector error is stored in `audit_logs.after_data.error`.

---

## 6. SLA

### SLA breach alerts not firing

- The `sla-monitor` BullMQ job runs every minute by default. Confirm:
  ```bash
  docker compose exec backend npm run job:sla-monitor
  ```
- Check `sla_events` for any new rows.
- Confirm the relevant case has a non-null `sla_first_response_due_at` (it's only set when an SLA policy matches).

### Wrong SLA being applied

- Policies are matched by `(platform_id, priority)` with `is_active = true`. If multiple matches exist, the most recently updated wins. Deactivate duplicates.

---

## 7. Performance

### Inbox listing is slow

- Confirm indexes exist:
  ```sql
  SHOW INDEX FROM cases;
  ```
  Expect composite indexes from [DATABASE_DESIGN.md §3](DATABASE_DESIGN.md#3-indexing-strategy).
- Inspect the slow query log; common cause is a missing `(status, priority, sla_first_response_due_at)` index.
- Reduce `pageSize` if the client requested > 100.

### Dashboard takes > 5s to load

- KPIs are cached in Redis for 60s by default. Check `MGET kpi:*` returns values.
- Heavy analytics queries should hit a read replica (`READ_REPLICA_URL`) — confirm the env var is set.

---

## 8. Frontend

### Blank white page after login

- Open browser devtools → Console. A failed dynamic import means the build deployed without the chunk — invalidate browser cache (hard reload) and the CDN cache.
- Stale service worker (if added later): unregister at `chrome://serviceworker-internals`.

### "Network Error" on every request

- Backend not reachable. Verify `VITE_API_BASE_URL` matches the running API.
- CORS blocked. Backend `CORS_ORIGINS` must include the SPA origin.

### Dark mode flickers on every navigation

- Theme not persisted in `localStorage`. Check the Zustand `theme` slice has `persist` middleware enabled.

---

## 9. Queue / Workers

### `BullMQ: connection is closed`

- Redis crashed or restarted. Workers should reconnect within ~5s; if not, restart the worker container.

### Job stuck in `active` forever

- Worker process died mid-job. BullMQ moves orphans back to `wait` after the lock TTL (default 30s). Confirm worker is consuming.

### Repeated job failures

- Inspect failure reason:
  ```bash
  docker compose exec backend npm run queue:failed -- <queue-name>
  ```
- Fix root cause and retry / drain. Do not just clear failed jobs in production — they're your audit trail.

---

## 10. Logs

### Logs are noisy with `morgan` http lines

- Set `MORGAN_FORMAT=combined` only in production. For dev, use `dev` or `tiny`.

### PII appearing in logs

- A field was logged outside the redaction list. Update `backend/src/config/logger.ts` to add the field to `redactPaths`.

---

## 11. Reset Everything (Dev Only)

```bash
docker compose down -v        # destroys volumes — wipes DB and Redis
docker compose up -d --build
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run seed
```

Never run this in any shared environment.
