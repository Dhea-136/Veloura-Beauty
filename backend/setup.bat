@echo off
setlocal
cd /d "%~dp0"
echo ==================================================
echo   Veloura Backend (Laravel) - setup
echo ==================================================

where php >nul 2>nul || (echo [X] PHP tidak ditemukan. Jalankan dari Laragon Terminal. & exit /b 1)
where composer >nul 2>nul || (echo [X] Composer tidak ditemukan. & exit /b 1)

echo [1/5] Memasang dependency (composer install)...
call composer install --no-interaction
if errorlevel 1 (
  echo Lock file tidak cocok dengan versi PHP ini, memperbarui dependency...
  call composer update --no-interaction || exit /b 1
)

echo [2/5] Menyiapkan .env dan database SQLite...
if not exist .env copy .env.example .env >nul
if not exist database\database.sqlite type nul > database\database.sqlite

echo [3/5] Membuat APP_KEY...
call php artisan key:generate --force || exit /b 1

echo [4/5] Migrasi + data contoh...
call php artisan migrate:fresh --seed --force || exit /b 1

echo [5/5] Link storage untuk gambar upload (jika gagal, jalankan terminal sebagai Administrator)...
call php artisan storage:link --force

echo.
echo Selesai. Jalankan API:   php artisan serve
echo Akun admin: admin@veloura.com / admin123
