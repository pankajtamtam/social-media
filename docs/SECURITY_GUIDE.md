# Security Guide

This guide describes the security model, controls, and operational practices for the ORM platform. It is intended to be reviewable by a security engineer or auditor.

---

## 1. Threat Model (Summary)

| Threat                                  | Mitigation                                                  |
| --------------------------------------- | ----------------------------------------------------------- |
| Credential stuffing / brute force       | Per-IP and per-account rate limiting; bcrypt; account lockout after N failures |
| Token theft (XSS)                       | Access tokens never persisted to `localStorage`; refresh token in `HttpOnly` cookie; strict CSP |
| CSRF on cookie-bearing endpoints        | `SameSite=Lax` cookie + CSRF double-submit token            |
| SQL injection                           | Prisma parameterised queries — no raw concatenation         |
| Privilege escalation                    | RBAC enforced at route, service, and data layers            |
| PII leak via logs                       | Field redaction in Winston; structured log allowlist        |
| Session hijack                          | Refresh-token rotation + reuse detection → full revoke      |
| Insecure file upload                    | MIME sniffing + size cap + extension allowlist + virus scan hook |
| Mass assignment                         | DTO whitelisting at controller boundary                     |
| Replay of refresh tokens                | One-time-use refresh tokens; family revocation on reuse     |
| Supply-chain                            | `npm ci` only; lockfile required; Renovate/Dependabot + audit in CI |

---

## 2. Authentication

### 2.1 Password storage

- Algorithm: **bcrypt** with cost factor **12** (configurable via `BCRYPT_COST`).
- Minimum policy enforced at registration and password change:
  - Length ≥ 12
  - At least one upper, one lower, one digit, one symbol
  - Not in `common-passwords.txt` denylist
  - Different from last 5 passwords (kept in `users.password_history` if enabled)
- Forgot-password tokens: random 32-byte (256-bit), single-use, 15-minute TTL, stored as hash.

### 2.2 JWT (access token)

- Algorithm: `HS256` (single secret) or `RS256` (key pair) — controlled by `JWT_ALGORITHM`.
- Lifetime: 15 minutes.
- Claims: `sub`, `email`, `roles[]`, `permissions[]`, `iat`, `exp`, `jti`, `aud`, `iss`.
- Verified on every request via middleware.

### 2.3 Refresh token

- 64-byte random opaque token (not a JWT), stored hashed in `refresh_tokens`.
- Lifetime: 7 days.
- Delivered as cookie: `__rt; HttpOnly; Secure; SameSite=Lax; Path=/api/auth`.
- **Rotation**: every refresh issues a new token and revokes the old. Reuse of a revoked token → revoke the entire token family (all sessions for that user) and force re-login.
- Logout revokes the current token; admin can revoke any session.

### 2.4 Account lockout

- 10 failed logins within 15 minutes → user status set to `LOCKED`. Admin unlock or 30-minute auto-unlock (configurable).
- Failed login attempts are logged in `activity_logs` and surface in audit views.

---

## 3. Authorization (RBAC)

- Permissions are strings of the form `resource:action` (e.g. `case:assign`, `template:create`, `settings:write`).
- A user's effective permission set is the union of `permissions` across their assigned roles.
- Enforcement points:
  - **Route**: `authorize('case:assign')` middleware before controllers.
  - **Service**: secondary checks for ownership (e.g. agents can only edit cases assigned to them) using policy helpers.
  - **Data**: repository methods scope queries to the caller's accessible records.
- The permission catalogue is the single source of truth (`backend/src/constants/permissions.ts`).

---

## 4. Transport & Headers

- TLS terminated at Nginx with **TLS 1.2+** (TLS 1.3 preferred). HSTS enabled with `max-age=63072000; includeSubDomains; preload`.
- **Helmet** middleware sets:
  - `Content-Security-Policy` (strict; `default-src 'self'`; no inline scripts; nonces for inline styles only where required)
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: geolocation=(), microphone=(), camera=()`
- CORS: origin allowlist driven by `CORS_ORIGINS` env var; credentials enabled only for the SPA origin.

---

## 5. Input Validation & Output Encoding

- All inbound bodies, params, and queries pass through a Yup schema before reaching the controller. Unknown fields are stripped (no mass assignment).
- All outbound HTML rendered by the frontend uses React's default escaping. Rich-text replies are sanitised server-side with **DOMPurify** (server-mode) before storage and re-sanitised on render.
- File uploads:
  - Max 10 MB by default (`UPLOAD_MAX_BYTES`)
  - Allowed MIME types: `image/png`, `image/jpeg`, `image/gif`, `image/webp`, `application/pdf`
  - Filenames re-generated (UUID); originals stored in metadata for display
  - Virus scan hook (`ClamAV` recommended) before persistence in production

---

## 6. CSRF

- Mutating endpoints that rely on cookies (refresh, logout) are protected via the double-submit cookie pattern. The SPA reads the `XSRF-TOKEN` cookie and echoes it back as the `X-XSRF-TOKEN` header.
- API endpoints authenticated via `Authorization: Bearer` (the common case) are inherently CSRF-resistant because the browser does not auto-attach a Bearer header.

---

## 7. Rate Limiting

- `express-rate-limit` backed by Redis store (so limits hold across replicas).
- Defaults documented in [API_DOCUMENTATION.md §4](API_DOCUMENTATION.md). Override per route via decorator.
- Suspicious activity (10× threshold in 5 minutes from same IP) auto-bans for 1 hour and emits an audit log.

---

## 8. Audit & Activity Logging

- **Audit log**: every state-changing operation on cases, replies, users, roles, settings → `audit_logs` with `before`/`after` JSON snapshots.
- **Activity log**: authentication events (login/logout/refresh/failed login) → `activity_logs`.
- Logs are **append-only**; no UI or API permits deletion. Retention is policy-controlled (default 365 days; configurable in system settings).

---

## 9. Secrets Management

- **No secrets in source.** `.env` is git-ignored; `.env.example` documents required keys with placeholder values.
- Production: use the platform's secret manager (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault) and inject as environment variables. The compose file accepts `--env-file` for local dev only.
- Critical secrets and rotation cadence:
  - `JWT_SECRET` / `JWT_PRIVATE_KEY` — rotate every 90 days. Old keys retained for verification overlap window.
  - `REFRESH_TOKEN_PEPPER` — rotate annually; rotation invalidates all sessions.
  - `DB_PASSWORD` — rotate every 90 days.
  - `REDIS_PASSWORD` — rotate every 180 days.
  - Connector API keys / OAuth refresh tokens — per platform's policy.

---

## 10. Dependency Hygiene

- Lockfiles (`package-lock.json`) committed; `npm ci` in CI/CD.
- `npm audit --omit=dev` runs in CI; high-severity findings fail the build.
- Renovate (or Dependabot) opens dependency PRs weekly.
- Container images are pinned by digest in production; rebuilt monthly even without code changes to pick up base-image patches.

---

## 11. Container & Network Hardening

- Backend and frontend containers run as **non-root user** (`node:20-alpine` with `USER node`).
- No development tools in production images (multi-stage build).
- Compose network is internal; only Nginx is published.
- Health checks defined on every service; unhealthy containers are restarted.

---

## 12. Data Protection

- **At rest**: database encryption recommended via cloud provider (AWS RDS storage encryption, GCP CMEK). File storage encrypted via S3 SSE when migrated.
- **In transit**: TLS everywhere; internal MySQL/Redis traffic should use TLS in production (`?sslaccept=strict` on connection strings).
- **PII**: customer handles and contact info are minimally retained; right-to-be-forgotten flow scrubs customers from `customers` while retaining anonymised audit history.

---

## 13. Security Testing

- **SAST**: ESLint security plugins + `npm audit`.
- **DAST**: OWASP ZAP baseline scan in CI against a deployed staging environment.
- **Penetration test**: external annual pentest recommended before any major release.
- **Bug bounty / responsible disclosure**: contact in `SECURITY.md` at repo root (add when publishing).

---

## 14. Incident Response (Checklist)

1. Detect (alerts from logs / monitoring / user report)
2. Contain (rotate compromised keys, revoke sessions, disable affected accounts)
3. Investigate (audit log timeline, request IDs, DB snapshots)
4. Eradicate (patch, redeploy)
5. Recover (re-enable accounts, communicate)
6. Post-mortem (root cause + action items within 7 days)

Incident channel: `#orm-security`. On-call rota maintained in `docs/runbooks/oncall.md` (to be added).
