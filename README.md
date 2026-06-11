# Enterprise Online Reputation Management (ORM) Platform

A production-ready, multi-tenant capable Online Reputation Management platform that unifies customer complaints and brand mentions from multiple social channels into a single inbox where support agents manually triage, respond, and resolve cases.

Inspired by Sprinklr, Brandwatch, Meltwater, and Hootsuite Inbox.

> **No AI-generated replies.** All customer replies are manually authored by support agents. The platform focuses on enterprise-grade architecture, RBAC, SLA management, and auditability.

---

## Highlights

- **Unified Inbox** across Instagram, Facebook, LinkedIn, Twitter/X, and Google Reviews (mock connectors in Phase 1, real integration architecture ready).
- **Role-Based Access Control** with Super Admin, Admin, Supervisor, Agent, and Read-Only roles.
- **SLA Management** with per-platform / per-priority policies, breach alerts, and escalations.
- **Analytics** for mentions, sentiment, response time, agent performance, and SLA compliance — exportable to CSV/Excel.
- **Audit Logging** of every login, status change, assignment, and reply.
- **Production hardening** with JWT + refresh tokens, bcrypt, Helmet, rate limiting, CSRF/XSS protection, parameterized queries via Prisma, and structured logging.

---

## Technology Stack

| Layer            | Technology                                                                 |
| ---------------- | -------------------------------------------------------------------------- |
| Frontend         | React 19, TypeScript, Vite, MUI, React Router, React Query, Zustand, RHF + Yup, Axios, Recharts |
| Backend          | Node.js LTS, Express.js, TypeScript, JWT, RBAC, REST, Swagger/OpenAPI      |
| Database         | MySQL 8.x (only) via Prisma ORM                                            |
| Cache            | Redis                                                                      |
| Queue            | BullMQ                                                                     |
| Logging          | Winston + Morgan                                                           |
| Storage          | Local file abstraction (S3-compatible interface for future)                |
| Container        | Docker + Docker Compose                                                    |
| Reverse Proxy    | Nginx                                                                      |
| Testing          | Jest + Supertest (backend), Vitest + React Testing Library (frontend)      |

---

## Repository Layout

```
.
├── backend/          Node.js + Express + Prisma API
├── frontend/         React 19 + Vite SPA
├── database/         SQL migrations, seeds, and helper scripts
├── docker/           Dockerfiles, nginx config, mysql init, redis config
├── docs/             Architecture, API, security, deployment, and troubleshooting docs
├── .github/          CI workflows
├── docker-compose.yml
├── .env.example
└── README.md
```

Detailed structure per folder is documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## Quick Start

```bash
# 1. Clone and enter the project
git clone <repo-url> orm-platform && cd orm-platform

# 2. Copy environment template
cp .env.example .env

# 3. (One-time) generate lockfiles for reproducible builds
make bootstrap

# 4. Boot the full stack
docker compose up -d --build

# 4. Run database migrations and seed data
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npm run seed

# 5. Open the app
open http://localhost:8080
```

Default super-admin credentials and full installation steps live in [docs/INSTALLATION.md](docs/INSTALLATION.md).

---

## Documentation Index

| Document                                                     | Purpose                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------- |
| [INSTALLATION.md](docs/INSTALLATION.md)                      | Local + container setup, prerequisites, seeding          |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md)                      | System architecture, components, Mermaid diagrams        |
| [API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md)            | REST API reference and Swagger pointers                  |
| [DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md)                | ER diagram, table-by-table breakdown, indexing strategy  |
| [SECURITY_GUIDE.md](docs/SECURITY_GUIDE.md)                  | Auth, RBAC, hardening, secrets handling                  |
| [DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md)              | Production deployment, scaling, ops runbook              |
| [TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md)                | Common failures and resolution steps                     |

---

## Modules

1. Authentication (Login, Logout, Forgot/Reset Password, Refresh Token, Sessions)
2. Dashboard (KPI widgets + trend/sentiment/platform/resolution charts)
3. Unified Inbox (filter, search, sort, pagination, bulk actions, assignment)
4. Complaint Detail (customer info, original message, notes, timeline, actions)
5. Manual Reply (rich text, drafts, templates, approval workflow)
6. Social Media Integration (Instagram, Facebook, LinkedIn, Twitter/X, Google Reviews; mock first)
7. SLA Management (per-platform / per-priority policies, alerts, escalations)
8. Analytics (mentions, sentiment, response time, agent performance, SLA, CSV/Excel export)
9. User Management (CRUD users/roles/permissions, profile, activity logs)
10. Audit Logging (login events, status changes, assignments, replies, user actions)

---

## License

Proprietary — internal enterprise use. Replace this section with your organization's licensing terms.
