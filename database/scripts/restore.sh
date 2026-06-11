#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# Restore the ORM MySQL database from a gzipped dump.
#
# Usage:
#   ./restore.sh <path-to-backup.sql.gz>
#
# WARNING: Destructive. Drops and recreates the target database.
# Requires an interactive "YES" confirmation unless FORCE=1 is set.
# -----------------------------------------------------------------------------
set -euo pipefail

FILE="${1:?path to .sql.gz required}"
[ -f "$FILE" ] || { echo "File not found: $FILE" >&2; exit 1; }

HOST="${MYSQL_HOST:-mysql}"
PORT="${MYSQL_PORT:-3306}"
ROOT_USER="${MYSQL_ROOT_USER:-root}"
ROOT_PASS="${MYSQL_ROOT_PASSWORD:?MYSQL_ROOT_PASSWORD must be set for restore}"
DB="${MYSQL_DATABASE:-orm_platform}"

if [ "${FORCE:-0}" != "1" ]; then
  echo "About to DROP and recreate database '${DB}' on ${HOST}:${PORT}."
  read -rp "Type YES to continue: " CONFIRM
  [ "$CONFIRM" = "YES" ] || { echo "Aborted."; exit 1; }
fi

echo "Recreating database ${DB}..."
mysql --host="$HOST" --port="$PORT" --user="$ROOT_USER" --password="$ROOT_PASS" \
  -e "DROP DATABASE IF EXISTS \`${DB}\`; CREATE DATABASE \`${DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

echo "Restoring from ${FILE}..."
gunzip -c "$FILE" | mysql --host="$HOST" --port="$PORT" --user="$ROOT_USER" --password="$ROOT_PASS" "$DB"

echo "Restore complete. Remember to run prisma migrate deploy if the dump pre-dates the current migration history."
