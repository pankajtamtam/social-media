# Database Design

MySQL 8.x is the only supported database. Schema is managed via **Prisma ORM** (`backend/prisma/schema.prisma`) — all DDL is generated from Prisma migrations. Hand-written SQL in `database/migrations` mirrors the Prisma schema and is provided for DBA review.

> **Charset / collation**: `utf8mb4` / `utf8mb4_unicode_ci` for every table. Required for full emoji and multilingual social-media content.

---

## 1. ER Diagram

```mermaid
erDiagram
    USERS {
        bigint id PK
        varchar email UK
        varchar password_hash
        varchar first_name
        varchar last_name
        enum status "ACTIVE|DISABLED|LOCKED|PENDING"
        datetime last_login_at
        datetime created_at
        datetime updated_at
    }
    ROLES {
        int id PK
        varchar name UK
        varchar description
        boolean is_system
    }
    PERMISSIONS {
        int id PK
        varchar code UK
        varchar description
        varchar resource
        varchar action
    }
    ROLE_PERMISSIONS {
        int role_id PK,FK
        int permission_id PK,FK
    }
    USER_ROLES {
        bigint user_id PK,FK
        int role_id PK,FK
        datetime assigned_at
        bigint assigned_by FK
    }
    REFRESH_TOKENS {
        bigint id PK
        bigint user_id FK
        varchar token_hash UK
        datetime expires_at
        datetime revoked_at
        varchar user_agent
        varchar ip_address
        datetime created_at
    }
    PLATFORMS {
        int id PK
        varchar code UK "instagram|facebook|linkedin|twitter|google"
        varchar name
        boolean is_enabled
        json config
    }
    CUSTOMERS {
        bigint id PK
        int platform_id FK
        varchar external_id
        varchar handle
        varchar display_name
        varchar avatar_url
        varchar email
        varchar phone
        json metadata
        datetime created_at
    }
    MENTIONS {
        bigint id PK
        int platform_id FK
        bigint customer_id FK
        varchar external_id UK_per_platform
        text content
        enum sentiment "POSITIVE|NEUTRAL|NEGATIVE|UNKNOWN"
        decimal sentiment_score
        varchar language
        varchar source_url
        datetime posted_at
        datetime ingested_at
        json raw_payload
    }
    MENTION_ATTACHMENTS {
        bigint id PK
        bigint mention_id FK
        varchar type "IMAGE|VIDEO|LINK|FILE"
        varchar url
        varchar mime_type
        int size_bytes
    }
    CASES {
        bigint id PK
        bigint mention_id FK UK
        varchar case_number UK
        enum status "NEW|ASSIGNED|IN_PROGRESS|WAITING_CUSTOMER|RESOLVED|CLOSED"
        enum priority "CRITICAL|HIGH|MEDIUM|LOW"
        int platform_id FK
        bigint customer_id FK
        bigint assigned_to FK
        int sla_policy_id FK
        datetime sla_first_response_due_at
        datetime sla_resolution_due_at
        datetime first_response_at
        datetime resolved_at
        datetime closed_at
        bigint created_by FK
        datetime created_at
        datetime updated_at
    }
    CASE_ASSIGNMENTS {
        bigint id PK
        bigint case_id FK
        bigint assigned_to FK
        bigint assigned_by FK
        datetime assigned_at
        datetime unassigned_at
        varchar reason
    }
    CASE_NOTES {
        bigint id PK
        bigint case_id FK
        bigint author_id FK
        text body
        boolean is_internal
        datetime created_at
    }
    CASE_REPLIES {
        bigint id PK
        bigint case_id FK
        bigint author_id FK
        bigint approver_id FK
        int template_id FK
        text body
        enum status "DRAFT|PENDING_APPROVAL|APPROVED|REJECTED|PUBLISHED|FAILED"
        varchar external_post_id
        datetime sent_at
        datetime created_at
        datetime updated_at
    }
    REPLY_TEMPLATES {
        int id PK
        varchar name UK
        varchar category
        text body
        json variables
        boolean is_active
        bigint created_by FK
        datetime created_at
    }
    SLA_POLICIES {
        int id PK
        varchar name UK
        int platform_id FK
        enum priority "CRITICAL|HIGH|MEDIUM|LOW"
        int first_response_minutes
        int resolution_minutes
        boolean is_active
    }
    SLA_EVENTS {
        bigint id PK
        bigint case_id FK
        enum type "FIRST_RESPONSE_BREACH|RESOLUTION_BREACH|FIRST_RESPONSE_MET|RESOLUTION_MET"
        datetime occurred_at
        varchar details
    }
    NOTIFICATIONS {
        bigint id PK
        bigint user_id FK
        varchar type
        varchar title
        text body
        json data
        datetime read_at
        datetime created_at
    }
    AUDIT_LOGS {
        bigint id PK
        bigint user_id FK
        varchar action
        varchar entity_type
        bigint entity_id
        json before_data
        json after_data
        varchar ip_address
        varchar user_agent
        datetime created_at
    }
    ACTIVITY_LOGS {
        bigint id PK
        bigint user_id FK
        varchar event
        varchar ip_address
        varchar user_agent
        datetime created_at
    }
    SYSTEM_SETTINGS {
        int id PK
        varchar key UK
        json value
        varchar description
        bigint updated_by FK
        datetime updated_at
    }

    USERS ||--o{ USER_ROLES : ""
    ROLES ||--o{ USER_ROLES : ""
    ROLES ||--o{ ROLE_PERMISSIONS : ""
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : ""
    USERS ||--o{ REFRESH_TOKENS : ""
    USERS ||--o{ AUDIT_LOGS : ""
    USERS ||--o{ ACTIVITY_LOGS : ""

    PLATFORMS ||--o{ CUSTOMERS : ""
    PLATFORMS ||--o{ MENTIONS : ""
    PLATFORMS ||--o{ CASES : ""
    PLATFORMS ||--o{ SLA_POLICIES : ""

    CUSTOMERS ||--o{ MENTIONS : ""
    MENTIONS ||--o{ MENTION_ATTACHMENTS : ""
    MENTIONS ||--o| CASES : ""

    CASES ||--o{ CASE_ASSIGNMENTS : ""
    CASES ||--o{ CASE_NOTES : ""
    CASES ||--o{ CASE_REPLIES : ""
    CASES ||--o{ SLA_EVENTS : ""
    SLA_POLICIES ||--o{ CASES : ""

    USERS ||--o{ CASE_ASSIGNMENTS : ""
    USERS ||--o{ CASE_NOTES : ""
    USERS ||--o{ CASE_REPLIES : ""
    USERS ||--o{ NOTIFICATIONS : ""
    REPLY_TEMPLATES ||--o{ CASE_REPLIES : ""
```

---

## 2. Table Reference

### 2.1 Identity & Access

| Table              | Purpose                                                                |
| ------------------ | ---------------------------------------------------------------------- |
| `users`            | All human accounts. `email` is unique. Password stored as bcrypt hash. |
| `roles`            | Named role definitions (Super Admin, Admin, Supervisor, Agent, Read-Only). `is_system = true` for built-in roles (not deletable). |
| `permissions`      | Granular permissions of shape `resource:action` (e.g. `case:assign`). |
| `role_permissions` | M:N mapping of roles to permissions.                                   |
| `user_roles`       | M:N mapping of users to roles. Records who assigned and when.          |
| `refresh_tokens`   | Hashed refresh tokens, one row per session/device, with rotation + revocation. |

### 2.2 Social Domain

| Table                 | Purpose                                                                 |
| --------------------- | ----------------------------------------------------------------------- |
| `platforms`           | Static reference list (Instagram, Facebook, LinkedIn, Twitter/X, Google Reviews). `config` holds connector-specific settings (e.g. polling interval, API tokens reference). |
| `customers`           | Social identities, scoped by `platform_id + external_id`.               |
| `mentions`            | Raw mentions ingested from connectors. `external_id` unique per platform. `raw_payload` retained for forensics. |
| `mention_attachments` | Images, videos, links, and files attached to a mention.                 |

### 2.3 Case Management

| Table              | Purpose                                                                |
| ------------------ | ---------------------------------------------------------------------- |
| `cases`            | Workable cases derived from mentions. 1:1 with `mentions` (a mention may or may not produce a case based on rules). Carries status, priority, assignment, and SLA timestamps. |
| `case_assignments` | Full assignment history per case. Open row has `unassigned_at = NULL`. |
| `case_notes`       | Internal-only notes (default) or customer-visible notes per case.      |
| `case_replies`     | Outbound replies — drafts, pending approvals, published, failed.       |
| `reply_templates`  | Reusable templates with placeholder variables (`{{customer_name}}`).   |

### 2.4 SLA & Notifications

| Table           | Purpose                                                                  |
| --------------- | ------------------------------------------------------------------------ |
| `sla_policies`  | Policy per (platform, priority). Defines `first_response_minutes` and `resolution_minutes`. |
| `sla_events`    | Every SLA event (met / breached) recorded for analytics + escalations.   |
| `notifications` | In-app notification queue per user.                                      |

### 2.5 Observability

| Table             | Purpose                                                              |
| ----------------- | -------------------------------------------------------------------- |
| `audit_logs`      | High-fidelity record of state changes: actor, entity, before/after JSON. |
| `activity_logs`   | Authentication and session events (login, logout, refresh, failures). |
| `system_settings` | Key-value system configuration editable by Super Admin.              |

---

## 3. Indexing Strategy

Beyond every PK and FK (Prisma auto-generates FK indexes), the following composite indexes are required for inbox and analytics performance:

| Table             | Index                                                              | Rationale                                                |
| ----------------- | ------------------------------------------------------------------ | -------------------------------------------------------- |
| `mentions`        | `(platform_id, posted_at DESC)`                                    | Platform-filtered chronological listings                 |
| `mentions`        | `(sentiment, posted_at DESC)`                                      | Sentiment analytics                                      |
| `mentions`        | `(customer_id, posted_at DESC)`                                    | Customer 360 timeline                                    |
| `mentions`        | UNIQUE `(platform_id, external_id)`                                | Idempotent ingestion                                     |
| `cases`           | `(status, priority, sla_first_response_due_at)`                    | Inbox default sort + SLA-at-risk dashboards              |
| `cases`           | `(assigned_to, status)`                                            | Agent's own queue                                        |
| `cases`           | `(platform_id, created_at DESC)`                                   | Per-platform reports                                     |
| `cases`           | UNIQUE `case_number`                                               | Human-readable lookup                                    |
| `case_replies`    | `(case_id, created_at DESC)`                                       | Case detail timeline                                     |
| `case_notes`      | `(case_id, created_at DESC)`                                       | Case detail timeline                                     |
| `audit_logs`      | `(entity_type, entity_id, created_at DESC)`                        | Entity-scoped audit views                                |
| `audit_logs`      | `(user_id, created_at DESC)`                                       | User activity drilldown                                  |
| `refresh_tokens`  | `(user_id, revoked_at)`                                            | Active session listing                                   |
| `notifications`   | `(user_id, read_at, created_at DESC)`                              | Unread badge + bell list                                 |
| `sla_events`      | `(case_id, occurred_at)`                                           | SLA timeline                                             |

---

## 4. Enumerations

```text
UserStatus       : ACTIVE | DISABLED | LOCKED | PENDING
CaseStatus       : NEW | ASSIGNED | IN_PROGRESS | WAITING_CUSTOMER | RESOLVED | CLOSED
CasePriority     : CRITICAL | HIGH | MEDIUM | LOW
Sentiment        : POSITIVE | NEUTRAL | NEGATIVE | UNKNOWN
ReplyStatus      : DRAFT | PENDING_APPROVAL | APPROVED | REJECTED | PUBLISHED | FAILED
AttachmentType   : IMAGE | VIDEO | LINK | FILE
SlaEventType     : FIRST_RESPONSE_BREACH | RESOLUTION_BREACH | FIRST_RESPONSE_MET | RESOLUTION_MET
PlatformCode     : instagram | facebook | linkedin | twitter | google
```

---

## 5. Data Integrity Rules

- **All foreign keys**: `ON DELETE RESTRICT` unless explicitly noted. Specifically:
  - `mention_attachments.mention_id`: `ON DELETE CASCADE` (attachments are inseparable from their mention).
  - `case_notes.case_id`, `case_replies.case_id`, `case_assignments.case_id`, `sla_events.case_id`: `ON DELETE CASCADE`.
  - `refresh_tokens.user_id`: `ON DELETE CASCADE` (revoke all sessions when user is deleted).
- **Soft delete** is not used. Users in `DISABLED` status are retained for audit referential integrity.
- **Case numbers** are generated by the application (e.g. `ORM-2026-000123`) and unique.
- **Currency / numeric**: `sentiment_score` is `DECIMAL(5,4)` in `[-1.0, 1.0]`.
- **JSON columns** (`raw_payload`, `config`, `metadata`, `before_data`, `after_data`) must remain ≤ 64KB; larger payloads belong in file storage with a reference.

---

## 6. Seed Data Overview

`npm run seed` (Prisma + scripts) creates:

- All 5 system roles + the full permission catalogue + role/permission mappings.
- One Super Admin + at least one user per role.
- 5 platforms (enabled with mock connector config).
- ~50 customers across platforms.
- ~500 mentions (mixed sentiment), ~200 cases (mixed status/priority).
- 12 reply templates across categories (greeting, apology, escalation, resolution).
- 20 SLA policies covering every `(platform × priority)` combination.

Refer to `backend/prisma/seed.ts` (delivered in Phase 2) for the canonical values.

---

## 7. Migration & Backup

- **Migrations**: `npx prisma migrate dev` in development, `npx prisma migrate deploy` in CI/CD.
- **Hand-written SQL**: kept in `database/migrations/` for DBA review; never run independently of Prisma history.
- **Backups**: nightly `mysqldump --single-transaction --routines --triggers` retained 14 days; weekly retained 8 weeks. Helper scripts live in `database/scripts/`.
