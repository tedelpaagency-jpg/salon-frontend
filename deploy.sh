#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -d "$SCRIPT_DIR/backend" ] && [ -d "$SCRIPT_DIR/frontend" ]; then
  ROOT_DIR="$SCRIPT_DIR"
elif [ -d "$SCRIPT_DIR/../backend" ] && [ -d "$SCRIPT_DIR/../frontend" ]; then
  ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
else
  ROOT_DIR="/var/www/salon"
fi

echo "=========================================="
echo " Deploy Salon / Atenea (Backend + Frontend)"
echo "=========================================="

# 1. Actualizar repositorios (si aplica)
if [ "${1:-}" != "--no-pull" ]; then
  echo "[1/4] Actualizando codigo desde Git..."
  if [ -d "$ROOT_DIR/backend/.git" ]; then
    git -C "$ROOT_DIR/backend" pull --ff-only
  fi
  if [ -d "$ROOT_DIR/frontend/.git" ]; then
    git -C "$ROOT_DIR/frontend" pull --ff-only
  fi
fi

# 2. Rebuild y arranque del Backend
echo "[2/4] Reconstruyendo y levantando backend..."
cd "$ROOT_DIR/backend"
docker compose up -d --build

# 3. Ejecutar migraciones y limpiar caches en el contenedor del backend
echo "[3/4] Ejecutando migraciones automaticas en salon_backend..."
docker exec salon_backend php artisan migrate --force
docker exec salon_backend php artisan optimize:clear
docker exec salon_backend php artisan config:cache
docker exec salon_backend php artisan route:cache
docker exec salon_backend php artisan view:cache

# 4. Rebuild y arranque del Frontend
echo "[4/4] Reconstruyendo y levantando frontend..."
cd "$ROOT_DIR/frontend"
docker compose up -d --build

echo "=========================================="
echo " Deploy y migraciones completados!"
echo "=========================================="
