# orm-platform Helm chart

A minimal, production-grade chart for deploying the ORM Platform.

## What it deploys

- `backend` Deployment (HPA enabled by default) + Service
- `worker` Deployment (BullMQ workers)
- `frontend` Deployment + Service
- Ingress (path-based: `/api → backend`, `/ → frontend`)
- ConfigMap with non-secret runtime config
- Optional Secret (or use `existingSecret`)
- PodDisruptionBudget on the backend
- Pre-install/upgrade Helm hook Job running `prisma migrate deploy`
- ServiceAccount

## What it does NOT deploy

MySQL and Redis. Use the cloud provider's managed offerings (AWS RDS / Cloud SQL / Memorystore / ElastiCache) and wire the connection strings via the `database.existingSecret` and `redis.existingSecret` values.

## Quick start

```bash
# 1. Create the external dependency secrets
kubectl create secret generic orm-db-secret \
  --from-literal=DATABASE_URL="mysql://user:pass@host:3306/orm_platform"
kubectl create secret generic orm-redis-secret \
  --from-literal=REDIS_URL="redis://:password@host:6379"

# 2. Create the app secrets (or set secrets.create=true via values)
kubectl create secret generic orm-app-secrets \
  --from-literal=JWT_SECRET=$(openssl rand -hex 32) \
  --from-literal=REFRESH_TOKEN_PEPPER=$(openssl rand -hex 16) \
  --from-literal=SMTP_PASS=""

# 3. Install
helm install orm ./deploy/helm/orm-platform \
  --set image.registry=ghcr.io/your-org \
  --set image.backend.tag=sha-<your-sha> \
  --set image.frontend.tag=sha-<your-sha> \
  --set ingress.host=app.example.com
```

Upgrade with the same command using `helm upgrade --install orm ...`.

## Values worth knowing

| Key | Default | Purpose |
| --- | --- | --- |
| `backend.replicas` | 3 | Ignored when `hpa.enabled=true` |
| `hpa.targetCPUUtilizationPercentage` | 70 | HPA scaling target |
| `ingress.host` | `app.example.com` | The single host name |
| `database.existingSecret` | `orm-db-secret` | Must contain `DATABASE_URL` |
| `redis.existingSecret` | `orm-redis-secret` | Must contain `REDIS_URL` |
| `secrets.existingSecret` | `orm-app-secrets` | Must contain `JWT_SECRET`, `REFRESH_TOKEN_PEPPER` |
| `migrations.enabled` | `true` | Runs `prisma migrate deploy` as a Helm hook |
| `config.connectors.mode` | `mock` | Set to `live` once real connectors land |

## Operational notes

- Prometheus pods scrape the backend on `/metrics` (annotations are set automatically)
- Backend readiness probes hit `/api/ready` (DB + Redis), liveness hits `/api/health`
- The `backend-uploads` volume is currently `emptyDir`; switch to a PVC or to the S3 storage driver before going to production
