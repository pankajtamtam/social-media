# Installation Guide

This guide covers local development setup and containerised setup. Production deployment is documented separately in [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md).

---

## 1. Prerequisites

| Tool             | Minimum Version | Notes                                |
| ---------------- | --------------- | ------------------------------------ |
| Node.js          | 20.x LTS        | Required for backend and frontend    |
| npm              | 10.x            | Bundled with Node 20                 |
| MySQL            | 8.x             | Strict mode, `utf8mb4` encoding      |
| Redis            | 7.x             | Used for cache + BullMQ              |
| Docker           | 24+             | Optional for non-containerised setup |
| Docker Compose   | 2.x             | Bundled with Docker Desktop          |
| Git              | latest          | Source control                       |

> macOS users: Docker Desktop ships compatible Docker and Compose. Linux users should install Docker Engine + the `docker-compose-plugin`.

---

## 2. Containerised Setup (recommended)

```bash
# Clone
git clone <repo-url> orm-platform
cd orm-platform

# Copy and edit environment variables
cp .env.example .env
# Edit .env — at minimum set DB passwords and JWT secrets

# (One-time) generate lockfiles for reproducible Docker builds. The
# Dockerfiles fall back to `npm install` if lockfiles are missing, so this
# step is optional for first-run but recommended.
make bootstrap

# Build and start all services
docker compose up -d --build

# Run database migrations
docker compose exec backend npx prisma migrate deploy

# Generate Prisma client (in case the build step skipped it)
docker compose exec backend npx prisma generate

# Seed reference and demo data
docker compose exec backend npm run seed

# Tail logs
docker compose logs -f backend frontend
```

Services exposed by `docker-compose.yml`:

| Service   | URL / Port            | Purpose                       |
| --------- | --------------------- | ----------------------------- |
| Nginx     | http://localhost:8080 | Reverse proxy (entrypoint)    |
| Frontend  | http://localhost:5173 | React/Vite dev (when running locally) |
| Backend   | http://localhost:4000 | Express API                   |
| Swagger   | http://localhost:4000/api/docs | OpenAPI UI            |
| MySQL     | localhost:3306        | Database                      |
| Redis     | localhost:6379        | Cache + queue                 |

---

## 3. Local (non-Docker) Setup

### 3.1 Database & Redis

Run MySQL 8 and Redis locally (Homebrew, apt, or via Docker — your choice). Create the application database:

```sql
CREATE DATABASE orm_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'orm_app'@'%' IDENTIFIED BY 'change_me';
GRANT ALL PRIVILEGES ON orm_platform.* TO 'orm_app'@'%';
FLUSH PRIVILEGES;
```

### 3.2 Backend

```bash
cd backend
cp .env.example .env
# Update DATABASE_URL, REDIS_URL, JWT_* secrets

npm ci
npx prisma generate
npx prisma migrate deploy
npm run seed
npm run dev
```

Backend boots on `http://localhost:4000`. Swagger UI is served at `/api/docs`.

### 3.3 Frontend

```bash
cd frontend
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:4000/api

npm ci
npm run dev
```

Frontend boots on `http://localhost:5173`.

---

## 4. Default Credentials (after `npm run seed`)

| Role         | Email                     | Password         |
| ------------ | ------------------------- | ---------------- |
| Super Admin  | superadmin@orm.local      | ChangeMe!2026    |
| Admin        | admin@orm.local           | ChangeMe!2026    |
| Supervisor   | supervisor@orm.local      | ChangeMe!2026    |
| Agent        | agent1@orm.local          | ChangeMe!2026    |
| Read-Only    | viewer@orm.local          | ChangeMe!2026    |

**Rotate these immediately in any non-development environment.**

---

## 5. Verification Checklist

After setup, verify:

- [ ] `GET http://localhost:4000/api/health` returns `{"status":"ok"}`
- [ ] `GET http://localhost:4000/api/docs` loads Swagger UI
- [ ] Login as `superadmin@orm.local` succeeds
- [ ] Dashboard shows seeded mention counts > 0
- [ ] Unified inbox lists seeded cases across all platforms
- [ ] `docker compose ps` shows all services as `healthy`

---

## 6. Common Issues

See [TROUBLESHOOTING.md](TROUBLESHOOTING.md) for the full list. Quick fixes:

- **`P1001: Can't reach database server`** — MySQL not yet ready. Wait 30s or check `docker compose logs mysql`.
- **Frontend 502 from Nginx** — Backend not yet booted. `docker compose logs backend`.
- **`PrismaClientInitializationError`** — Run `npx prisma generate` and ensure `DATABASE_URL` is set.
