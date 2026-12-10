#!/usr/bin/env bash
# Zero-downtime-ish release: build next to the live build, swap, restart, health-check, roll back on failure.
set -euo pipefail
cd "$(dirname "$0")/.."

SERVICE="${SERVICE:-pickarena}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3070/}"

echo "→ Installing dependencies"
pnpm install --frozen-lockfile
echo "→ Applying database migrations"
pnpm prisma migrate deploy
echo "→ Building into .next-release (live site keeps running)"
rm -rf .next-release
NEXT_DIST_DIR=.next-release pnpm build

echo "→ Swapping builds and restarting $SERVICE"
rm -rf .next-prev
[ -d .next ] && mv .next .next-prev
mv .next-release .next
systemctl --user restart "$SERVICE"

for _ in $(seq 1 30); do
  if curl -fsS -o /dev/null "$HEALTH_URL"; then
    echo "✓ Released — $SERVICE is healthy"
    exit 0
  fi
  sleep 1
done

echo "✗ Health check failed — rolling back" >&2
if [ -d .next-prev ]; then
  rm -rf .next-failed && mv .next .next-failed && mv .next-prev .next
  systemctl --user restart "$SERVICE"
fi
exit 1
