# =====================================================================
# Multi-stage build for the ORM frontend.
# Stage 1: build the Vite bundle.
# Stage 2: serve static files from nginx.
# =====================================================================

FROM node:20-alpine AS builder
WORKDIR /app

ARG VITE_API_BASE_URL
ARG VITE_APP_NAME
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_APP_NAME=${VITE_APP_NAME}

COPY package*.json ./
# Prefer `npm ci` for reproducibility, fall back to `npm install` on first
# build when no lockfile is committed yet. Once `make bootstrap` has been
# run locally and the lockfile is committed, this always takes the ci path.
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY tsconfig*.json vite.config.ts index.html ./
COPY public ./public
COPY src    ./src
RUN npm run build

# ---------------------------------------------------------------------
FROM nginx:1.27-alpine AS runtime
COPY --from=builder /app/dist /usr/share/nginx/html
COPY default.conf  /etc/nginx/conf.d/default.conf

# Non-root user is built into the nginx-alpine image as nginx (uid 101).
EXPOSE 80
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
