# =====================================================================
# Multi-stage build for the ORM backend (API + worker share image).
# Stage 1: install deps and build TS.
# Stage 2: minimal runtime image.
# =====================================================================

FROM node:20-alpine AS builder
WORKDIR /app

# Install OS deps that node-gyp / canvas etc. may need (kept minimal).
RUN apk add --no-cache python3 make g++ libc6-compat openssl

# Copy manifest first for layer caching
COPY package*.json ./
COPY tsconfig.json ./
COPY prisma ./prisma

# Prefer `npm ci` for reproducibility, fall back to `npm install` on first
# build when no lockfile is committed yet. Once `make bootstrap` has been
# run locally and the lockfile is committed, this always takes the ci path.
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# Copy source and build
COPY src ./src
RUN npx prisma generate \
 && npm run build

# Prune devDependencies for runtime
RUN npm prune --omit=dev

# ---------------------------------------------------------------------
FROM node:20-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=4000

RUN apk add --no-cache openssl wget tini \
 && addgroup -g 1001 -S orm \
 && adduser  -u 1001 -S -G orm orm

COPY --from=builder --chown=orm:orm /app/node_modules ./node_modules
COPY --from=builder --chown=orm:orm /app/dist         ./dist
COPY --from=builder --chown=orm:orm /app/prisma       ./prisma
COPY --from=builder --chown=orm:orm /app/package.json ./

USER orm
EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
  CMD wget -qO- http://localhost:4000/api/health || exit 1

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/server.js"]
