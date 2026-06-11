#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# Backup the ORM MySQL database.
#
# Usage:
#   ./backup.sh [output_dir]
#
# Env:
#   MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
#   (defaults match the docker-compose service)
#
# Creates: <output_dir>/orm-<UTC-timestamp>.sql.gz
# -----------------------------------------------------------------------------
set -euo pipefail

OUT_DIR="${1:-./backups}"
mkdir -p "$OUT_DIR"

HOST="${MYSQL_HOST:-mysql}"
PORT="${MYSQL_PORT:-3306}"
USER="${MYSQL_USER:-orm_app}"
PASS="${MYSQL_PASSWORD:?MYSQL_PASSWORD must be set}"
DB="${MYSQL_DATABASE:-orm_platform}"

TS="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="${OUT_DIR}/orm-${TS}.sql.gz"

echo "Dumping ${DB} from ${HOST}:${PORT} → ${OUT}"

mysqldump \
  --host="$HOST" --port="$PORT" \
  --user="$USER" --password="$PASS" \
  --single-transaction \
  --routines --triggers --events \
  --set-gtid-purged=OFF \
  --column-statistics=0 \
  --default-character-set=utf8mb4 \
  --hex-blob \
  "$DB" \
  | gzip -9 > "$OUT"

echo "Done. Size: $(du -h "$OUT" | cut -f1)"
