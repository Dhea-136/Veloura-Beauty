#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
composer install --no-interaction || composer update --no-interaction
[ -f .env ] || cp .env.example .env
[ -f database/database.sqlite ] || touch database/database.sqlite
php artisan key:generate --force
php artisan migrate:fresh --seed --force
php artisan storage:link --force
echo "Selesai. Jalankan API: php artisan serve   |  Admin: admin@veloura.com / admin123"
