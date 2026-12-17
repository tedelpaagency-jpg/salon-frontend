#!/usr/bin/env bash
set -euo pipefail

BACKEND_DIR="${BACKEND_DIR:-/var/www/salon/backend}"
FRONTEND_DIR="${FRONTEND_DIR:-/var/www/salon/frontend}"

if [ ! -d "$BACKEND_DIR" ] && [ -d "$(dirname "$0")/../salon-backend" ]; then
  BACKEND_DIR="$(cd "$(dirname "$0")/../salon-backend" && pwd)"
fi
if [ ! -d "$FRONTEND_DIR" ] && [ -d "$(dirname "$0")" ]; then
  FRONTEND_DIR="$(cd "$(dirname "$0")" && pwd)"
fi

echo "========================================="
echo "🚀 1/2 Desplegando Backend ($BACKEND_DIR)"
echo "========================================="
cd "$BACKEND_DIR"
git pull origin main
docker compose up -d --build
sleep 3
docker exec salon_backend php artisan migrate --force || true

echo "========================================="
echo "🎨 2/2 Desplegando Frontend ($FRONTEND_DIR)"
echo "========================================="
cd "$FRONTEND_DIR"
git pull origin main
docker compose up -d --build

echo "🧹 Limpiando imágenes huérfanas..."
docker image prune -f >/dev/null 2>&1 || true

echo "✅ Todo desplegado correctamente (Backend + Frontend):"
docker ps --filter "name=salon_" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
