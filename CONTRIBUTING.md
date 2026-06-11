# Contributing

Thanks for your interest in improving the ORM Platform. This guide covers local setup, the development loop, and our review expectations.

---

## 1. Local setup

```bash
git clone <repo-url> orm-platform && cd orm-platform
cp .env.example .env

# Recommended: copy the dev overlay so source mounts hot-reload
cp docker-compose.override.yml.example docker-compose.override.yml

make up
make migrate
make seed
```

App: <http://localhost:8080> · API: <http://localhost:4000/api> · Swagger: `/api/docs`

See [docs/INSTALLATION.md](docs/INSTALLATION.md) for non-Docker setup.

---

## 2. Branching + commits

- Branch from `main`: `feat/<topic>`, `fix/<topic>`, `chore/<topic>`, `docs/<topic>`.
- Keep commits focused and self-describing. Prefer present tense imperative ("add SLA escalation", not "added SLA escalation").
- Squash on merge to keep `main` linear.

---

## 3. Quality bars

| Check | Command | Required for merge |
| --- | --- | --- |
| Backend lint | `make backend-lint` | ✅ |
| Backend tests | `make backend-test` | ✅ |
| Frontend lint | `make frontend-lint` | ✅ |
| Frontend tests | `make frontend-test` | ✅ |
| Build | `(cd backend && npm run build) && (cd frontend && npm run build)` | ✅ |
| Integration tests | `SKIP_INTEGRATION=0 npm test` (backend) with DB + Redis up | recommended |
| Manual smoke | Login → inbox → open a case → write a reply → publish | required for UI changes |

CI runs the same checks — see [.github/workflows/ci.yml](.github/workflows/ci.yml).

---

## 4. Coding standards

### Backend

- TypeScript strict mode; no `any` without an inline comment justifying it
- Layering: **controllers** handle HTTP, **services** own business logic, **repositories** isolate Prisma queries
- Validation at the boundary via Yup schemas in `validators/`
- Every state-changing endpoint writes an `audit_logs` entry via `writeAudit`
- No raw SQL except where a `groupBy` / window function is unavoidable
- Never log `password`, `passwordHash`, `token`, or `cookie` (Winston redacts these by default — don't undo the redaction)
- Permission codes added to `constants/permissions.ts` **and** the seed catalogue

### Frontend

- React 19 + functional components only
- MUI components first; raw HTML only for layout primitives
- Network calls live in `api/`, never in components
- React Query for server state, Zustand for client state, React Hook Form for forms
- Theme tokens (`tokens.priority`, `tokens.status`, …) for colours — no inline hex
- Routes are guarded with `RequirePermission` to match backend RBAC

### Both

- No AI-generated customer replies. Templates render literal substitutions only.
- Prefer clarity over cleverness. Comments explain *why*, not *what*.

---

## 5. PR template

When opening a PR, please include:

```
## Summary
- bullet of what changed
- and why

## Test plan
- [ ] manually verified <flow>
- [ ] added/updated tests for <area>
- [ ] no regressions in `make backend-test` and `make frontend-test`

## Screenshots
(only for UI changes)

## Breaking changes
None / list any DB migrations, env vars, or response shape changes
```

---

## 6. Reporting bugs / requesting features

Use GitHub Issues. For **security issues**, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

---

## 7. Code of conduct

Be kind, be precise, prioritise the user, and assume good intent. Disagreements are normal; resolve them in PR comments with evidence (logs, repro steps, profiles) rather than opinion.
