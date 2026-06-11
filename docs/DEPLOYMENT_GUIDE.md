# Deployment Guide

This guide describes deploying the ORM platform to production. Local/dev setup is in [INSTALLATION.md](INSTALLATION.md).

---

## 1. Deployment Targets

The stack is portable Docker; we describe three common targets:

1. **Single VM with Docker Compose** — for small teams, fastest path to prod.
2. **Kubernetes** — for HA + horizontal scaling.
3. **Managed PaaS** (AWS ECS / GCP Cloud Run / Azure Container Apps) — minimal ops overhead.

Pick one. The platform is identical at the application layer.

---

## 2. Pre-Deployment Checklist

- [ ] All secrets generated and stored in the chosen secret manager (see [SECURITY_GUIDE.md §9](SECURITY_GUIDE.md#9-secrets-management))
- [ ] DNS entries created for app + API (typically a single domain via Nginx)
- [ ] TLS certificate provisioned (Let's Encrypt via Certbot, or cloud-managed)
- [ ] MySQL provisioned (managed RDS / Cloud SQL preferred), schema migrated, backups configured
- [ ] Redis provisioned (managed ElastiCache / Memorystore preferred), TLS enabled
- [ ] Object storage bucket created if using S3 driver (Phase 2)
- [ ] CI/CD pipeline configured (see §5)
- [ ] Log shipping configured (CloudWatch / Stackdriver / ELK)
- [ ] Monitoring + alerting configured (see §7)

---

## 3. Target 1: Single VM with Docker Compose

### 3.1 Server prep

```bash
# Ubuntu 22.04 LTS example
sudo apt update && sudo apt upgrade -y
sudo apt install -y docker.io docker-compose-plugin nginx certbot python3-certbot-nginx ufw
sudo systemctl enable --now docker
sudo usermod -aG docker $USER

# Firewall
sudo ufw allow 22,80,443/tcp
sudo ufw enable
```

### 3.2 Application deploy

```bash
git clone <repo-url> /opt/orm-platform
cd /opt/orm-platform

# Pull secrets from your manager and write .env
# Example: aws ssm get-parameters --names ... > .env

docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Run migrations once
docker compose exec backend npx prisma migrate deploy

# Verify
curl -fsS http://localhost:4000/api/health
```

### 3.3 TLS via Let's Encrypt

```bash
sudo certbot --nginx -d app.example.com
# Auto-renew is installed as systemd timer; verify:
sudo systemctl list-timers | grep certbot
```

### 3.4 Restart policy

`docker-compose.prod.yml` sets `restart: unless-stopped` on every service so containers come back after reboot.

---

## 4. Target 2: Kubernetes (sketch)

Produce a Helm chart with the following workloads:

| Workload      | Type        | Replicas (default) | Notes                                  |
| ------------- | ----------- | ------------------ | -------------------------------------- |
| `backend-api` | Deployment  | 3                  | Stateless; HPA on CPU + req/sec        |
| `worker`      | Deployment  | 2                  | One per queue concern: scale independently |
| `frontend`    | Deployment  | 2                  | Serves static build via Nginx          |
| `mysql`       | External    | n/a                | Use managed RDS / Cloud SQL            |
| `redis`       | External    | n/a                | Use managed cache                      |
| `migrations`  | Job (Helm hook `pre-install,pre-upgrade`) | 1 | Runs `prisma migrate deploy` |

Recommended:

- Pod readiness probe → `GET /api/ready`
- Pod liveness probe → `GET /api/health`
- HPA: target 70% CPU, min 2, max 20
- PDB: `minAvailable: 1`
- NetworkPolicy: backend can talk to MySQL/Redis only

A starter `helm/` chart is **not** included in Phase 1; it will be added in Phase 7 (production hardening).

---

## 5. CI/CD Pipeline

Reference pipeline (GitHub Actions, in `.github/workflows/ci.yml`):

```yaml
name: ci
on:
  push: { branches: [main] }
  pull_request:
jobs:
  lint-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: cd backend && npm ci && npm run lint && npm test -- --ci
      - run: cd frontend && npm ci && npm run lint && npm test -- --run
  docker:
    needs: lint-test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with: { registry: ghcr.io, username: ${{ github.actor }}, password: ${{ secrets.GITHUB_TOKEN }} }
      - uses: docker/build-push-action@v6
        with:
          context: ./backend
          push: true
          tags: ghcr.io/<org>/orm-backend:${{ github.sha }},ghcr.io/<org>/orm-backend:latest
      - uses: docker/build-push-action@v6
        with:
          context: ./frontend
          push: true
          tags: ghcr.io/<org>/orm-frontend:${{ github.sha }},ghcr.io/<org>/orm-frontend:latest
  deploy:
    needs: docker
    runs-on: ubuntu-latest
    environment: production
    steps:
      - name: SSH and pull
        run: |
          ssh deploy@app.example.com '
            cd /opt/orm-platform
            docker compose pull
            docker compose up -d
            docker compose exec backend npx prisma migrate deploy
          '
```

Adjust to your registry, environment, and runner.

---

## 6. Database Migrations in Production

- Run `npx prisma migrate deploy` from a one-shot job (Compose `exec`, k8s pre-upgrade hook, or ECS task).
- **Never** run `prisma migrate dev` in production (it generates and applies new migrations interactively).
- For zero-downtime DDL: prefer expand → migrate → contract — add columns nullable, backfill, then enforce constraints in a follow-up release.

---

## 7. Observability

| Concern         | Recommendation                                                         |
| --------------- | ---------------------------------------------------------------------- |
| Logs            | Ship container stdout/stderr (Winston JSON) to CloudWatch / Loki / ELK |
| Metrics         | `prom-client` in backend → `/metrics` endpoint scraped by Prometheus   |
| Tracing         | OpenTelemetry SDK; export to OTLP collector → Tempo / Jaeger / X-Ray   |
| Alerts          | SLA breach rate, 5xx rate, queue depth, DB connection saturation       |
| Dashboards      | Grafana boards: API overview, queue health, SLA compliance, agent KPIs |

---

## 8. Backups & DR

- **MySQL**: daily snapshots via managed service; weekly retained 8 weeks; quarterly restore drill.
- **File storage**: bucket-level versioning + lifecycle policy.
- **RPO**: ≤ 1 hour (binlog replay or PITR on managed RDS).
- **RTO**: ≤ 4 hours (single-VM); ≤ 30 min (k8s + multi-AZ DB).

---

## 9. Scaling Guidance

| Symptom                                | Action                                       |
| -------------------------------------- | -------------------------------------------- |
| API CPU > 70% sustained                | Scale `backend-api` replicas                 |
| BullMQ queue depth growing             | Scale `worker` replicas                      |
| DB CPU > 70% sustained                 | Add read replica; route analytics to replica |
| Redis latency > 5 ms                   | Move to cluster mode                         |
| Nginx 502 storms                       | Increase backend keepalive; check timeouts   |

---

## 10. Post-Deployment Verification

After each deploy:

1. `GET /api/health` and `/api/ready` return 200 from each replica
2. `GET /api/version` reports the expected git SHA
3. Smoke test: login → list cases → open one → add note → log out
4. SLA monitor job has logged a recent run (`audit_logs` or `bullmq` UI)
5. Error rate (5xx) is within baseline on dashboards

---

## 11. Rollback

- All containers tagged by git SHA in CI. Re-deploy the previous SHA:
  ```bash
  docker compose set-image backend=ghcr.io/<org>/orm-backend:<prev-sha>
  docker compose up -d
  ```
- **Schema rollback**: avoid. Prefer forward-fixing with a compensating migration. Restore from snapshot only as a last resort.
