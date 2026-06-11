# =====================================================================
# Convenience targets. Wraps `docker compose` and Prisma commands.
# Run `make help` for the full list.
# =====================================================================

SHELL := /bin/bash
.DEFAULT_GOAL := help

DC      := docker compose
DC_PROD := docker compose -f docker-compose.yml -f docker-compose.prod.yml

.PHONY: help
help: ## Show this help.
	@awk 'BEGIN {FS = ":.*##"; printf "Usage: make \033[36m<target>\033[0m\n\nTargets:\n"} \
	     /^[a-zA-Z0-9._-]+:.*##/ { printf "  \033[36m%-22s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

# --- Lifecycle --------------------------------------------------------
.PHONY: bootstrap up down restart ps logs
bootstrap: ## Generate package-lock.json files (run once, then commit them)
	@command -v node >/dev/null 2>&1 || { echo "Node.js is required for bootstrap; install Node 20+ or run 'make up' directly."; exit 1; }
	cd backend  && npm install
	cd frontend && npm install
	@echo "Lockfiles generated. Commit backend/package-lock.json and frontend/package-lock.json."

up: ## Build images and start the stack
	$(DC) up -d --build
down: ## Stop the stack (keeps volumes)
	$(DC) down
restart: ## Restart all services
	$(DC) restart
ps: ## Show running services
	$(DC) ps
logs: ## Tail logs from all services
	$(DC) logs -f --tail=200

# --- Production -------------------------------------------------------
.PHONY: prod-up prod-down prod-logs
prod-up: ## Start with production overlay (pinned images)
	$(DC_PROD) up -d
prod-down: ## Stop production stack
	$(DC_PROD) down
prod-logs: ## Tail production logs
	$(DC_PROD) logs -f --tail=200

# --- Database / seed --------------------------------------------------
.PHONY: migrate generate seed reset
migrate: ## Apply Prisma migrations inside backend container
	$(DC) exec backend npx prisma migrate deploy
generate: ## Regenerate Prisma client
	$(DC) exec backend npx prisma generate
seed: ## Seed reference + demo data
	$(DC) exec backend npm run seed
reset: ## DESTRUCTIVE — drop & recreate DB, re-migrate, re-seed (dev only)
	$(DC) exec backend npx prisma migrate reset --force

# --- Backend dev ------------------------------------------------------
.PHONY: backend-shell backend-test backend-lint
backend-shell: ## Open a shell in the backend container
	$(DC) exec backend sh
backend-test: ## Run backend tests
	$(DC) exec backend npm test -- --ci
backend-lint: ## Lint backend
	$(DC) exec backend npm run lint

# --- Frontend dev -----------------------------------------------------
.PHONY: frontend-shell frontend-test frontend-lint
frontend-shell: ## Open a shell in the frontend container
	$(DC) exec frontend sh
frontend-test: ## Run frontend tests
	cd frontend && npm run test:run
frontend-lint: ## Lint frontend
	cd frontend && npm run lint

# --- Workers / jobs ---------------------------------------------------
.PHONY: ingest sla-sweep failed
ingest: ## Manually run a mention ingestion pass
	$(DC) exec backend npm run job:ingest
sla-sweep: ## Manually run an SLA sweep
	$(DC) exec backend npm run job:sla-monitor
failed: ## List failed jobs across queues
	$(DC) exec backend npm run queue:failed

# --- Ops --------------------------------------------------------------
.PHONY: backup restore health
backup: ## Dump MySQL into ./backups (uses .env credentials)
	./database/scripts/backup.sh ./backups
restore: ## Restore from a dump file: make restore FILE=backups/foo.sql.gz
	./database/scripts/restore.sh "$(FILE)"
health: ## Probe /api/health and /api/ready via the edge
	@curl -fsS http://localhost:8080/api/health && echo
	@curl -fsS http://localhost:8080/api/ready  && echo

# --- Clean ------------------------------------------------------------
.PHONY: clean nuke
clean: ## Remove build artefacts (dist, coverage)
	rm -rf backend/dist backend/coverage frontend/dist frontend/coverage
nuke: ## DESTRUCTIVE — remove containers, networks, and volumes
	$(DC) down -v
