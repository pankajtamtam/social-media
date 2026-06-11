# Testing Guide

Two test suites — backend (Jest + Supertest) and frontend (Vitest + React Testing Library) — share the same philosophy:

- **Unit tests** must run anywhere with no external services and finish in seconds.
- **Integration tests** exercise the real Express app against a real MySQL + Redis.
- **No flakes.** Integration tests are explicitly opt-in via env so they don't appear "broken" on a fresh laptop.

---

## 1. Backend

### Layout

```
backend/tests/
├── unit/                    # No DB / Redis required
│   ├── password.test.ts
│   ├── jwt.test.ts
│   ├── sanitize.test.ts
│   ├── pagination.test.ts
│   ├── dates.test.ts
│   ├── rbac.test.ts
│   └── case-state-machine.test.ts
├── integration/             # Requires MySQL + Redis (opt-in via SKIP_INTEGRATION=0)
│   ├── health.test.ts
│   ├── auth.test.ts
│   ├── rbac.test.ts
│   └── sla-sweep.test.ts
├── fixtures/
│   └── seed-minimal.ts
├── helpers/
│   ├── app.ts               # cached Express app factory
│   ├── auth.ts              # bearerFor() helper to skip /auth/login
│   └── db.ts                # getPrisma() + truncateAll()
└── jest.setup.ts            # env defaults for tests
```

### Run unit tests only (default, anywhere)

```bash
cd backend
npm test
```

Integration suites detect `SKIP_INTEGRATION=1` and switch to `describe.skip`, so the test runner stays green even when there's no DB.

### Run everything (CI / locally with stack up)

```bash
# Bring up dependencies
docker compose up -d mysql redis

# Point Prisma at a clean test DB and run migrations
export DATABASE_URL="mysql://orm_app:change_me@localhost:3306/orm_test"
export REDIS_URL="redis://localhost:6379/1"
export JWT_SECRET="ci-secret-must-be-long-enough-xxxxxxxxxxxxx"
export REFRESH_TOKEN_PEPPER="ci-pepper"

cd backend
npx prisma migrate deploy
SKIP_INTEGRATION=0 npm test -- --runInBand
```

> CI runs identically — see [.github/workflows/ci.yml](../.github/workflows/ci.yml) for the backend job which spins up service containers and runs the full suite.

### Patterns

- **bearerFor()** builds a signed JWT directly. Use it when you want to test an authenticated route without driving login.
- **truncateAll()** wipes transactional tables in FK-safe order. Call it from `beforeAll` in any integration test that mutates state.
- **seedMinimal()** creates one SUPER_ADMIN, one AGENT, one platform (`twitter`). Fast (<200 ms). Use the full Prisma seed only when you need realistic volume.

### Coverage

```bash
cd backend
npm run test:coverage
```

Reports HTML to `backend/coverage/lcov-report/index.html`.

---

## 2. Frontend

### Layout

```
frontend/tests/
├── components/
│   ├── StatusBadge.test.tsx
│   └── SlaIndicator.test.tsx
├── pages/
│   └── LoginPage.test.tsx
├── routes/
│   └── RequirePermission.test.tsx
├── store/
│   └── auth.test.ts
├── utils/
│   └── format.test.ts
├── helpers/
│   └── render.tsx           # renderWithProviders(): theme + query client + router + snackbar
└── setup.ts                 # extends expect with jest-dom matchers
```

### Run

```bash
cd frontend
npm run test            # interactive watch
npm run test:run        # single pass (CI mode)
npm run test:coverage   # adds coverage report
```

`renderWithProviders` wraps components in everything the production app provides (theme, router, query client, snackbar). Always prefer it over bare `render` so components behave the same as in the app.

### Conventions

- Test ids only when no other selector is sensible. Prefer `getByRole`, `getByLabelText`, `getByText`.
- Network calls are not mocked at the Axios level — keep tests focused on rendering, accessibility, and store interactions. Network behaviour is asserted in the backend integration suite.
- Snapshots are discouraged; assert specific text/role/behaviour so failures are diagnostic.

---

## 3. Adding new tests

| Goal | Where |
| --- | --- |
| Pure function / typed helper | `backend/tests/unit/` or `frontend/tests/utils/` |
| Middleware behaviour (auth, rbac) | `backend/tests/unit/*.test.ts` with `express` + `supertest` |
| Route + service end-to-end | `backend/tests/integration/<area>.test.ts` |
| React component rendering / interaction | `frontend/tests/components/` or `frontend/tests/pages/` |
| Zustand store state transitions | `frontend/tests/store/` |

---

## 4. CI

[.github/workflows/ci.yml](../.github/workflows/ci.yml):

1. **backend** job — spins up MySQL 8.4 + Redis 7 as service containers, runs lint + Prisma migrate + full suite + build.
2. **frontend** job — lint + `vitest run` + Vite build.
3. **docker** job — on `main`, builds + pushes both images to GHCR with sha-tagged + `latest` tags, using GHA layer cache.

Failures in any job block merge.
