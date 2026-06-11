# Architecture

This document describes the system architecture of the Enterprise ORM Platform: high-level data flow, component boundaries, the database ER model, authentication flow, and the end-to-end complaint resolution workflow.

---

## 1. Architectural Principles

- **Clean / layered architecture** — controllers handle HTTP, services own business logic, repositories isolate data access via Prisma, DTOs cross boundaries. No layer reaches past its neighbour.
- **Stateless backend** — JWT-based, horizontally scalable. State lives in MySQL, Redis, and BullMQ.
- **Connector abstraction** — every social platform implements a single `SocialConnector` interface. Phase 1 ships mock implementations; Phase 2 swaps in real API clients without touching the inbox.
- **Manual reply only** — no AI-generated replies. The system supports drafts, templates, and approval workflows but the agent authors every message.
- **Defence in depth** — RBAC at the route, service, and data layers; helmet + rate limiting + CSRF at the edge; parameterised queries via Prisma; bcrypt for passwords; signed JWTs with refresh-token rotation.
- **Observability first** — Winston structured logs, Morgan HTTP logs, audit log table for human-meaningful events, request IDs propagated end-to-end.

---

## 2. High-Level Architecture

```mermaid
flowchart LR
    subgraph SP[Social Platforms]
        IG[Instagram]
        FB[Facebook]
        LI[LinkedIn]
        TW[Twitter/X]
        GR[Google Reviews]
    end

    subgraph CON[Connector Layer]
        IGC[Instagram Connector]
        FBC[Facebook Connector]
        LIC[LinkedIn Connector]
        TWC[Twitter Connector]
        GRC[Google Connector]
    end

    subgraph BE[Backend Services]
        API[Express REST API]
        WRK[BullMQ Workers]
        SCH[Scheduler]
    end

    subgraph DATA[Data Plane]
        MYSQL[(MySQL 8)]
        REDIS[(Redis)]
        FS[(File Storage)]
    end

    subgraph FE[Frontend]
        SPA[React 19 SPA]
    end

    SP --> CON --> WRK
    SCH --> WRK
    WRK --> MYSQL
    WRK --> REDIS
    API --> MYSQL
    API --> REDIS
    API --> FS
    SPA -->|HTTPS / JWT| API
    SPA -.->|Polling / SSE| API
```

**Data flow:** Connectors pull mentions on a schedule, the worker normalises them, persists to MySQL, and notifies the inbox. Agents work via the React SPA, which talks to the Express API. Replies are posted back through the connector layer.

---

## 3. Component Diagram

```mermaid
flowchart TB
    subgraph Client[Client Tier]
        UI[React 19 + MUI]
        RQ[React Query Cache]
        ZS[Zustand Store]
    end

    subgraph Edge[Edge Tier]
        NGINX[Nginx Reverse Proxy + TLS]
    end

    subgraph App[Application Tier]
        ROUTES[Express Routes]
        MW[Middlewares: auth, rbac, validate, rate-limit, audit]
        CTRL[Controllers]
        SVC[Services]
        REPO[Repositories]
        CONN[Connector Layer]
        JOBS[BullMQ Workers + Schedulers]
    end

    subgraph Data[Data Tier]
        MYSQL[(MySQL 8 via Prisma)]
        REDIS[(Redis - cache + queue + sessions)]
        FILES[(Local FS / S3-compatible)]
    end

    UI <--> RQ
    UI <--> ZS
    UI <-->|HTTPS| NGINX
    NGINX <--> ROUTES
    ROUTES --> MW --> CTRL --> SVC --> REPO --> MYSQL
    SVC --> CONN
    SVC --> REDIS
    JOBS --> REPO
    JOBS --> CONN
    SVC --> FILES
```

---

## 4. Database ER Diagram

Full table reference is in [DATABASE_DESIGN.md](DATABASE_DESIGN.md). Summary ERD:

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : grants
    ROLES ||--o{ ROLE_PERMISSIONS : owns
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : assignedTo
    USERS ||--o{ REFRESH_TOKENS : issues
    USERS ||--o{ ACTIVITY_LOGS : produces
    USERS ||--o{ AUDIT_LOGS : produces

    PLATFORMS ||--o{ MENTIONS : sourceOf
    CUSTOMERS ||--o{ MENTIONS : authors
    MENTIONS ||--o{ MENTION_ATTACHMENTS : has
    MENTIONS ||--o| CASES : convertsTo

    CASES ||--o{ CASE_ASSIGNMENTS : history
    CASES ||--o{ CASE_NOTES : annotated
    CASES ||--o{ CASE_REPLIES : has
    CASES ||--o{ SLA_EVENTS : tracked
    USERS ||--o{ CASE_ASSIGNMENTS : assignedTo
    USERS ||--o{ CASE_NOTES : writes
    USERS ||--o{ CASE_REPLIES : authors

    REPLY_TEMPLATES ||--o{ CASE_REPLIES : usedIn
    SLA_POLICIES ||--o{ CASES : governs
    USERS ||--o{ NOTIFICATIONS : receives
    SYSTEM_SETTINGS }o--|| USERS : updatedBy
```

---

## 5. Authentication Flow

```mermaid
sequenceDiagram
    autonumber
    participant U as User (Browser)
    participant FE as React SPA
    participant API as Express API
    participant DB as MySQL
    participant R as Redis

    U->>FE: Submit email + password
    FE->>API: POST /api/auth/login
    API->>DB: SELECT user, password_hash
    API->>API: bcrypt.compare()
    alt Credentials valid
        API->>DB: INSERT refresh_token (hashed, expires)
        API->>R: Cache user RBAC context (TTL = access token life)
        API-->>FE: 200 { accessToken (15m JWT), refreshToken (7d, httpOnly cookie) }
        FE->>FE: Store accessToken in memory + Zustand
    else Invalid
        API-->>FE: 401 Unauthorized (rate-limited)
    end

    Note over FE,API: Subsequent calls send Authorization: Bearer <accessToken>

    FE->>API: GET /api/cases (with access token)
    API->>API: Verify JWT, load RBAC from Redis
    API->>DB: Authorized query
    API-->>FE: 200 data

    Note over FE,API: Access token expires → silent refresh

    FE->>API: POST /api/auth/refresh (refresh cookie)
    API->>DB: Validate + rotate refresh token (one-time use)
    API->>R: Reseed RBAC context
    API-->>FE: 200 { new accessToken, new refreshToken cookie }

    Note over U,API: Logout

    FE->>API: POST /api/auth/logout
    API->>DB: Revoke refresh token
    API->>R: Invalidate RBAC cache
    API-->>FE: 204
```

**Roles** (loaded into JWT claims + cached in Redis):

| Role         | Capabilities (summary)                                                       |
| ------------ | ---------------------------------------------------------------------------- |
| Super Admin  | Full system access, including system settings and tenant configuration       |
| Admin        | User/role/permission management, SLA configuration, analytics                |
| Supervisor   | Inbox oversight, assignment, escalation, reply approval, analytics           |
| Agent        | Work assigned cases, write notes, draft + send replies (subject to approval) |
| Read-Only    | View inbox, cases, analytics — no mutations                                  |

---

## 6. Complaint Resolution Workflow

```mermaid
flowchart LR
    A[Customer posts complaint on social platform] --> B[Connector polls / receives webhook]
    B --> C[Worker normalises mention<br/>+ persists Customer/Mention]
    C --> D{Mention triggers case?}
    D -- yes --> E[Auto-create Case<br/>status = New, priority via rules]
    D -- no --> Z[Mention listed only]
    E --> F[SLA policy applied<br/>first-response timer started]
    F --> G[Inbox visible to Agents/Supervisors]
    G --> H[Supervisor / auto-assign to Agent]
    H --> I[Agent reviews details + adds notes]
    I --> J{Reply required?}
    J -- yes --> K[Agent drafts reply<br/>rich text + template]
    K --> L{Approval required?}
    L -- yes --> M[Supervisor reviews/edits]
    L -- no --> N[Publish reply via Connector]
    M --> N
    N --> O[SLA first-response satisfied<br/>resolution timer continues]
    O --> P{Case resolved?}
    P -- no --> Q[Status: Waiting Customer / In Progress]
    Q --> I
    P -- yes --> R[Agent marks Resolved]
    R --> S[Supervisor closes case]
    S --> T[Analytics + Audit log entry]

    J -- no --> R
```

**Status machine**: `New → Assigned → In Progress → Waiting Customer → Resolved → Closed`. Re-opening is permitted from `Resolved` back to `In Progress`. Each transition is audit-logged with actor, timestamp, and reason.

---

## 7. Folder Structure

```
backend/
├── prisma/
│   ├── schema.prisma             # Single source of truth for all tables
│   └── migrations/               # Generated Prisma migrations
├── src/
│   ├── server.ts                 # Process entrypoint
│   ├── app.ts                    # Express app composition
│   ├── config/                   # env, db, redis, logger, swagger
│   ├── controllers/              # HTTP request handlers
│   ├── services/                 # Business logic
│   ├── repositories/             # Prisma data-access classes
│   ├── middlewares/              # auth, rbac, validate, error, audit
│   ├── routes/                   # Route registration
│   ├── validators/               # Yup/zod request schemas
│   ├── dtos/                     # Inbound/outbound data shapes
│   ├── utils/                    # Crypto, dates, pagination, etc.
│   ├── jobs/                     # BullMQ queues, processors, scheduler
│   ├── connectors/               # Pluggable social platform clients
│   │   ├── base/                 # SocialConnector interface
│   │   ├── instagram/
│   │   ├── facebook/
│   │   ├── linkedin/
│   │   ├── twitter/
│   │   └── google/
│   ├── errors/                   # Typed application errors
│   ├── constants/                # Enums, status codes, role names
│   └── types/                    # Shared TS types
└── tests/                        # Jest + Supertest

frontend/
├── public/
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── api/                      # Axios client + endpoint modules
    ├── components/               # Reusable components (common, layout, inbox, ...)
    ├── pages/                    # Route-level pages
    ├── hooks/                    # React Query + custom hooks
    ├── store/                    # Zustand slices
    ├── theme/                    # MUI theme (light + dark)
    ├── routes/                   # Router definitions + guards
    ├── utils/
    ├── types/
    └── assets/

database/
├── migrations/                   # Hand-written SQL (mirrors Prisma)
├── seeds/                        # SQL seed scripts (optional alternative to Prisma seed)
└── scripts/                      # Backup / restore helpers

docker/
├── nginx/                        # nginx.conf, default.conf
├── mysql/                        # init scripts, my.cnf overrides
└── redis/                        # redis.conf

docs/                             # All architecture and operations documentation
.github/workflows/                # CI for lint, test, build, docker
```

---

## 8. Cross-Cutting Concerns

| Concern         | Implementation                                                                |
| --------------- | ----------------------------------------------------------------------------- |
| Logging         | Winston (JSON in prod, pretty in dev) + Morgan for HTTP. Request ID via `cls-hooked` or `AsyncLocalStorage`. |
| Error handling  | Centralised Express error middleware mapping typed `AppError`s → HTTP codes.  |
| Validation      | Yup at the boundary; never trust client input.                                |
| Caching         | Redis for RBAC context, dashboard KPIs, paginated mention queries.            |
| Background work | BullMQ queues: `mentions-ingest`, `sla-monitor`, `notifications`, `analytics-rollup`. |
| File uploads    | Local FS via `StorageDriver` interface; `S3Driver` planned for production.    |
| Notifications   | In-app via `notifications` table; future webhook + email dispatchers.         |

---

## 9. Scaling Notes

- API is **stateless** — scale horizontally behind Nginx / a load balancer.
- Workers scale independently per queue.
- MySQL: start with single primary; add read replica once analytics queries exceed ~30% of load. Composite indexes on `mentions(platform_id, created_at)` and `cases(status, priority, sla_due_at)` documented in [DATABASE_DESIGN.md](DATABASE_DESIGN.md).
- Redis: single instance for Phase 1; Sentinel/Cluster when queue volume exceeds ~1k jobs/sec.
- Frontend: static build served by Nginx; cache-busting via Vite-generated hashes.
