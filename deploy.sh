#!/usr/bin/env bash
set -euo pipefail

echo "🚀 Desplegando salon-frontend (salon.tedelpa.com + atenea.tedelpa.com)..."
git pull origin main

echo "🐳 Reconstruyendo y levantando contenedor..."
docker compose up -d --build

echo "🧹 Limpiando imágenes huérfanas..."
docker image prune -f >/dev/null 2>&1 || true

echo "✅ Frontend desplegado correctamente:"
docker compose ps
