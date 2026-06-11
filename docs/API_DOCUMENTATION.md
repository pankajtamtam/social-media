# API Documentation

The ORM platform exposes a versioned REST API under `/api`. Full interactive documentation (request/response schemas, examples, try-it-out) is served by Swagger UI at:

```
GET /api/docs
```

The OpenAPI 3.1 specification is generated at build time and is also served as raw JSON at `/api/docs.json`.

This document is a high-level overview — refer to Swagger for canonical schemas.

---

## 1. Conventions

- **Base URL (dev)**: `http://localhost:4000/api`
- **Base URL (prod)**: `https://<your-domain>/api`
- **Auth**: `Authorization: Bearer <JWT>` on all routes except `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, `/health`.
- **Content-Type**: `application/json` for requests; multipart only on attachment upload endpoints.
- **Idempotency**: clients may pass `Idempotency-Key: <uuid>` on mutating endpoints; the server caches the response for 24h.
- **Pagination**: `?page=1&pageSize=20` (max 100). Responses include `{ data, meta: { page, pageSize, total, totalPages } }`.
- **Sorting**: `?sort=field:asc,otherField:desc`.
- **Filtering**: documented per endpoint; common filters use query strings (e.g. `?status=NEW&priority=HIGH`).
- **Request ID**: every response carries `X-Request-Id`; include it when reporting issues.

### Error format

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "email must be a valid email",
    "details": [{ "field": "email", "message": "must be a valid email" }],
    "requestId": "8b1c..."
  }
}
```

Standard error codes: `VALIDATION_FAILED`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `INTERNAL_ERROR`.

---

## 2. Endpoint Catalogue

### 2.1 Auth

| Method | Path                              | Purpose                                 | Roles      |
| ------ | --------------------------------- | --------------------------------------- | ---------- |
| POST   | `/auth/login`                     | Issue access + refresh tokens           | Public     |
| POST   | `/auth/refresh`                   | Rotate tokens (refresh cookie)          | Public     |
| POST   | `/auth/logout`                    | Revoke current refresh token            | Auth'd     |
| POST   | `/auth/forgot-password`           | Send reset email                        | Public     |
| POST   | `/auth/reset-password`            | Consume reset token                     | Public     |
| POST   | `/auth/change-password`           | Authenticated password change           | Auth'd     |
| GET    | `/auth/me`                        | Current user + permissions              | Auth'd     |
| GET    | `/auth/sessions`                  | List active sessions                    | Auth'd     |
| DELETE | `/auth/sessions/:id`              | Revoke a session                        | Auth'd     |

### 2.2 Users

| Method | Path             | Purpose             | Roles                |
| ------ | ---------------- | ------------------- | -------------------- |
| GET    | `/users`         | List users          | Super Admin, Admin   |
| POST   | `/users`         | Create user         | Super Admin, Admin   |
| GET    | `/users/:id`     | Get user            | Super Admin, Admin   |
| PATCH  | `/users/:id`     | Update user         | Super Admin, Admin   |
| DELETE | `/users/:id`     | Disable user        | Super Admin          |
| POST   | `/users/:id/reset-password` | Admin-triggered reset | Super Admin, Admin |
| GET    | `/users/me/profile`         | Own profile         | Auth'd               |
| PATCH  | `/users/me/profile`         | Update own profile  | Auth'd               |

### 2.3 Roles & Permissions

| Method | Path                              | Purpose                          | Roles       |
| ------ | --------------------------------- | -------------------------------- | ----------- |
| GET    | `/roles`                          | List roles                       | Super Admin |
| POST   | `/roles`                          | Create role                      | Super Admin |
| PATCH  | `/roles/:id`                      | Update role (name/permissions)   | Super Admin |
| DELETE | `/roles/:id`                      | Delete non-system role           | Super Admin |
| GET    | `/permissions`                    | List all permissions             | Super Admin |
| POST   | `/users/:id/roles`                | Assign role to user              | Super Admin |
| DELETE | `/users/:id/roles/:roleId`        | Remove role from user            | Super Admin |

### 2.4 Customers

| Method | Path                  | Purpose                  | Roles               |
| ------ | --------------------- | ------------------------ | ------------------- |
| GET    | `/customers`          | List customers           | Auth'd              |
| GET    | `/customers/:id`      | Customer profile + history | Auth'd            |
| PATCH  | `/customers/:id`      | Update merged details    | Admin, Supervisor   |

### 2.5 Mentions

| Method | Path                          | Purpose                                | Roles              |
| ------ | ----------------------------- | -------------------------------------- | ------------------ |
| GET    | `/mentions`                   | List/search mentions                   | Auth'd             |
| GET    | `/mentions/:id`               | Single mention + attachments           | Auth'd             |
| POST   | `/mentions/:id/promote`       | Promote mention → case manually        | Supervisor+        |

### 2.6 Cases (Unified Inbox)

| Method | Path                          | Purpose                                 | Roles              |
| ------ | ----------------------------- | --------------------------------------- | ------------------ |
| GET    | `/cases`                      | Inbox listing (filters/sort/pagination) | Auth'd             |
| GET    | `/cases/:id`                  | Case detail                             | Auth'd             |
| PATCH  | `/cases/:id`                  | Update status, priority, etc.           | Agent+             |
| POST   | `/cases/:id/assign`           | Assign / reassign                       | Supervisor+        |
| POST   | `/cases/:id/escalate`         | Raise priority + notify supervisor      | Agent+             |
| POST   | `/cases/:id/resolve`          | Resolve                                 | Agent+             |
| POST   | `/cases/:id/close`            | Close                                   | Supervisor+        |
| POST   | `/cases/:id/reopen`           | Reopen resolved case                    | Supervisor+        |
| POST   | `/cases/bulk-action`          | Bulk assign / status / priority         | Supervisor+        |

### 2.7 Notes & Replies

| Method | Path                                          | Purpose                          | Roles       |
| ------ | --------------------------------------------- | -------------------------------- | ----------- |
| GET    | `/cases/:id/notes`                            | List notes                       | Auth'd      |
| POST   | `/cases/:id/notes`                            | Add note                         | Agent+      |
| GET    | `/cases/:id/replies`                          | List replies                     | Auth'd      |
| POST   | `/cases/:id/replies`                          | Draft reply                      | Agent+      |
| PATCH  | `/cases/:id/replies/:replyId`                 | Update draft                     | Agent+      |
| POST   | `/cases/:id/replies/:replyId/submit`          | Submit for approval              | Agent+      |
| POST   | `/cases/:id/replies/:replyId/approve`         | Approve reply                    | Supervisor+ |
| POST   | `/cases/:id/replies/:replyId/reject`          | Reject with reason               | Supervisor+ |
| POST   | `/cases/:id/replies/:replyId/publish`         | Publish via connector            | Supervisor+ |

> **No AI generation endpoints.** All reply bodies originate from the agent or from a stored template selected by the agent.

### 2.8 Reply Templates

| Method | Path                  | Purpose                  | Roles               |
| ------ | --------------------- | ------------------------ | ------------------- |
| GET    | `/templates`          | List templates           | Auth'd              |
| POST   | `/templates`          | Create template          | Admin, Supervisor   |
| PATCH  | `/templates/:id`      | Update                   | Admin, Supervisor   |
| DELETE | `/templates/:id`      | Soft-disable             | Admin               |

### 2.9 SLA

| Method | Path                       | Purpose                | Roles       |
| ------ | -------------------------- | ---------------------- | ----------- |
| GET    | `/sla/policies`            | List policies          | Auth'd      |
| POST   | `/sla/policies`            | Create policy          | Admin+      |
| PATCH  | `/sla/policies/:id`        | Update policy          | Admin+      |
| GET    | `/sla/events`              | Recent SLA events      | Supervisor+ |
| GET    | `/sla/breaches`            | Open breach list       | Supervisor+ |

### 2.10 Analytics

| Method | Path                                  | Purpose                                  | Roles       |
| ------ | ------------------------------------- | ---------------------------------------- | ----------- |
| GET    | `/analytics/mentions`                 | Mentions by platform + sentiment + time  | Auth'd      |
| GET    | `/analytics/sentiment`                | Sentiment distribution                   | Auth'd      |
| GET    | `/analytics/response-time`            | First-response time stats                | Supervisor+ |
| GET    | `/analytics/agent-performance`        | Per-agent KPIs                           | Supervisor+ |
| GET    | `/analytics/resolution-rate`          | Resolution rate over period              | Auth'd      |
| GET    | `/analytics/sla-compliance`           | SLA compliance %                         | Supervisor+ |
| GET    | `/analytics/export.csv`               | CSV export of any report                 | Auth'd      |
| GET    | `/analytics/export.xlsx`              | Excel export                             | Auth'd      |

### 2.11 Dashboard

| Method | Path                | Purpose                              | Roles  |
| ------ | ------------------- | ------------------------------------ | ------ |
| GET    | `/dashboard/summary`| KPI widgets + chart datasets in one  | Auth'd |

### 2.12 Notifications

| Method | Path                              | Purpose                  | Roles  |
| ------ | --------------------------------- | ------------------------ | ------ |
| GET    | `/notifications`                  | List own notifications   | Auth'd |
| POST   | `/notifications/:id/read`         | Mark as read             | Auth'd |
| POST   | `/notifications/read-all`         | Mark all read            | Auth'd |

### 2.13 Settings

| Method | Path                      | Purpose            | Roles       |
| ------ | ------------------------- | ------------------ | ----------- |
| GET    | `/settings`               | Read settings      | Admin+      |
| PATCH  | `/settings`               | Update settings    | Super Admin |

### 2.14 Audit & Activity

| Method | Path                  | Purpose                  | Roles       |
| ------ | --------------------- | ------------------------ | ----------- |
| GET    | `/audit-logs`         | Search audit logs        | Admin+      |
| GET    | `/activity-logs`      | Auth/session events      | Admin+      |

### 2.15 Health & Meta

| Method | Path           | Purpose                            | Roles  |
| ------ | -------------- | ---------------------------------- | ------ |
| GET    | `/health`      | Liveness                           | Public |
| GET    | `/ready`       | Readiness (DB + Redis check)       | Public |
| GET    | `/version`     | Build version + git commit         | Public |

---

## 3. Example Flows

### 3.1 Login + Refresh

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "agent1@orm.local", "password": "ChangeMe!2026" }
```

Response:
```json
{
  "accessToken": "eyJhbGciOiJI...",
  "user": { "id": 42, "email": "agent1@orm.local", "roles": ["AGENT"], "permissions": ["case:read", "case:reply"] }
}
```

The refresh token is delivered as an `HttpOnly; Secure; SameSite=Lax` cookie named `__rt`.

```http
POST /api/auth/refresh
Cookie: __rt=...
```

### 3.2 Inbox listing

```http
GET /api/cases?status=NEW,ASSIGNED&priority=HIGH,CRITICAL&platform=instagram,twitter&page=1&pageSize=20&sort=sla_first_response_due_at:asc
Authorization: Bearer <token>
```

### 3.3 Draft → Approve → Publish reply

```http
POST /api/cases/123/replies
{ "body": "Hi {{customer_name}}, we are sorry...", "templateId": 4 }
→ 201 { id: 9001, status: "DRAFT" }

POST /api/cases/123/replies/9001/submit
→ 200 { status: "PENDING_APPROVAL" }

POST /api/cases/123/replies/9001/approve   (supervisor)
→ 200 { status: "APPROVED" }

POST /api/cases/123/replies/9001/publish   (supervisor)
→ 200 { status: "PUBLISHED", external_post_id: "ig_reply_abc" }
```

---

## 4. Rate Limits

| Endpoint group         | Limit per IP            | Limit per user            |
| ---------------------- | ----------------------- | ------------------------- |
| `/auth/login`          | 10 / minute             | n/a                       |
| `/auth/refresh`        | 60 / minute             | 60 / minute               |
| `/cases`, `/mentions`  | n/a                     | 600 / minute              |
| Mutating endpoints     | 120 / minute            | 120 / minute              |

Exceeding a limit returns `429 RATE_LIMITED` with a `Retry-After` header.

---

## 5. Versioning & Deprecation

- The API is currently `v1` (implicit; `/api/...`). Breaking changes will move to `/api/v2/...`.
- Deprecated endpoints respond with a `Deprecation: true` header and a `Sunset:` date. The Swagger UI marks them clearly.
