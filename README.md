# Veloura Beauty

### Discover Your Beauty, Embrace Your Glow.

Veloura Beauty adalah platform e-commerce berbasis web yang berfokus pada penjualan produk kecantikan dan kosmetik. Aplikasi ini dikembangkan untuk memudahkan pelanggan menemukan, memilih, dan membeli produk kecantikan secara online melalui tampilan yang praktis dan mudah digunakan.

Veloura juga menyediakan dashboard administrator untuk membantu pengelolaan produk, kategori, pelanggan, pesanan, dan informasi toko dalam satu sistem terintegrasi.

---

## Tentang Veloura

### Latar Belakang

Dalam kegiatan penjualan produk kosmetik, pengelolaan produk dan stok yang kurang terorganisir dapat menyulitkan pemilik toko dalam memantau ketersediaan barang. Di sisi pelanggan, pencarian produk dan informasi mengenai produk yang tersedia juga perlu dibuat lebih mudah dan terstruktur.

### Solusi

Veloura Beauty dikembangkan sebagai solusi toko kosmetik online yang menyediakan katalog produk, pencarian, filter, keranjang belanja, wishlist, dan pemesanan secara digital.

Melalui dashboard administrator, pemilik toko dapat mengelola informasi produk, kategori, pelanggan, dan pesanan sehingga aktivitas pengelolaan toko menjadi lebih terpusat.

### Target Pengguna

- **Customer:** Pengguna yang ingin mencari dan membeli produk kecantikan secara online.
- **Administrator:** Pengelola toko yang bertanggung jawab terhadap pengelolaan produk, kategori, pelanggan, dan pesanan.

---
## Fitur Utama

### 1. Customer

- Registrasi akun dan login.
- Melihat katalog produk kecantikan.
- Melihat detail dan informasi produk.
- Pencarian produk.
- Filter produk berdasarkan kategori dan harga.
- Pengurutan produk.
- Menambahkan produk ke keranjang belanja.
- Mengelola wishlist.
- Melakukan checkout dan pemesanan.
- Melihat riwayat dan detail pesanan.
- Mengelola profil serta alamat pengguna.

### 2. Administrator

- Login administrator.
- Melihat ringkasan statistik melalui dashboard.
- Mengelola produk (Create, Read, Update, Delete).
- Mengelola kategori produk.
- Mengelola pesanan pelanggan.
- Memperbarui status pesanan.
- Melihat dan mengelola data pelanggan.
- Mengelola pengaturan toko.
- Mengunggah dan mengelola gambar produk.

---

## Tech Stack

| Komponen | Teknologi |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| CSS Framework | Tailwind CSS 4 |
| Backend | PHP 8.2+, Laravel 12 |
| Arsitektur | REST API |
| Database Utama | MySQL |
| Database Alternatif | SQLite |
| Autentikasi | JWT (JSON Web Token) |
| Komunikasi API | JavaScript Fetch API |
| Pengujian | PHPUnit dan Postman |
| Development Environment | Laragon, Composer, Node.js, NPM |

---

## Akun Demo

Aplikasi menyediakan akun demo untuk mencoba fitur berdasarkan hak akses masing-masing pengguna.

| Role | Email | Password |
|---|---|---|
| Administrator | admin@veloura.com | admin123 |
| Customer | sarah@mail.com | password123 |

**Petunjuk:** Jalankan migrasi dan seeder terlebih dahulu agar akun demo tersedia di database.

---

## Struktur Proyek

```text
Veloura/
├── backend/
│   ├── app/
│   │   ├── Http/
│   │   │   ├── Controllers/Api/
│   │   │   ├── Middleware/
│   │   │   └── Resources/
│   │   ├── Models/
│   │   └── Support/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   │   ├── migrations/
│   │   └── seeders/
│   ├── public/
│   ├── routes/
│   ├── storage/
│   ├── tests/
│   ├── .env.example
│   ├── composer.json
│   └── artisan
│
├── frontend/
│   ├── admin/
│   ├── assets/
│   │   ├── css/
│   │   └── js/
│   ├── images/
│   ├── src/
│   ├── index.html
│   ├── shop.html
│   ├── product.html
│   ├── login.html
│   ├── register.html
│   ├── cart.html
│   └── orders.html
│
├── docs/
│   ├── API.md
│   ├── REVIEW.md
│   └── Veloura.postman_collection.json
│
├── .gitignore
└── README.md
```

---

## Instalasi dan Menjalankan Aplikasi

### Persyaratan Sistem

Pastikan perangkat telah memiliki:

- PHP versi 8.2 atau lebih baru.
- Composer.
- MySQL atau SQLite.
- Node.js dan NPM.
- Laragon atau lingkungan PHP lainnya.
- Web browser.

### 1. Clone Repository

```bash
git clone https://github.com/Dhea-136/Veloura-Beauty.git
cd Veloura
```

### 2. Menjalankan Backend

Masuk ke direktori backend:

```bash
cd backend
```

Instal dependency:

```bash
composer install
```

Salin file konfigurasi:

```bash
cp .env.example .env
```

Untuk Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

### 3. Konfigurasi Database MySQL

Buat database baru melalui phpMyAdmin atau MySQL dengan nama:

```text
veloura
```

Sesuaikan konfigurasi `.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=veloura
DB_USERNAME=root
DB_PASSWORD=
```

Sesuaikan username dan password dengan konfigurasi MySQL pada perangkat masing-masing.

### 4. Menyiapkan Aplikasi

Jalankan perintah:

```bash
php artisan key:generate
php artisan migrate:fresh --seed
php artisan storage:link
```

Perintah migrasi dan seeder digunakan untuk membuat tabel serta mengisi data awal aplikasi.

### 5. Menjalankan Backend

```bash
php artisan serve
```

Backend berjalan pada:

```text
http://localhost:8000
```

Base URL REST API:

```text
http://localhost:8000/api
```

### 6. Menjalankan Frontend

Buka terminal baru dan masuk ke folder frontend:

```bash
cd frontend
```

Jalankan server frontend:

```bash
php -S localhost:5501 -t .
```

Buka browser dan akses:

```text
http://localhost:5501
```

Pastikan backend dan frontend berjalan bersamaan agar seluruh fitur aplikasi dapat digunakan.

---

## Database dan Data Awal

Veloura menggunakan MySQL sebagai database utama pada lingkungan pengembangan lokal.

Database alternatif SQLite juga disediakan untuk mendukung proses eksekusi otomatis pada lingkungan yang membutuhkan SQLite Auto-DB.

Data awal aplikasi diisi melalui `DatabaseSeeder.php`, yang memanggil:

- `UserSeeder.php`
- `CategorySeeder.php`
- `ProductSeeder.php`
- `OrderSeeder.php`
- `SettingSeeder.php`

Data demo mencakup akun administrator, pelanggan, kategori, produk, transaksi pesanan, dan pengaturan toko.

### Kompatibilitas SQLite

Untuk menjalankan aplikasi menggunakan SQLite, ubah konfigurasi database pada `.env`:

```env
DB_CONNECTION=sqlite
```

Pastikan file berikut tersedia:

```text
database/database.sqlite
```

Kemudian jalankan:

```bash
php artisan migrate:fresh --seed
```

---

## Autentikasi dan Hak Akses

Veloura menggunakan JWT (JSON Web Token) untuk mengelola autentikasi pengguna.

Alur autentikasi:

1. Pengguna melakukan registrasi atau login.
2. Backend melakukan validasi data pengguna.
3. Backend menghasilkan token JWT setelah autentikasi berhasil.
4. Frontend menyimpan token pada sessionStorage.
5. Token digunakan untuk mengakses endpoint yang memerlukan autentikasi.
6. Pengguna dapat melakukan logout untuk mengakhiri sesi.

Pembagian hak akses dilakukan berdasarkan role Customer dan Administrator.

---

## Dokumentasi API

Veloura menggunakan REST API untuk komunikasi antara frontend dan backend.

Dokumentasi endpoint tersedia pada:

```text
docs/API.md
```

Koleksi pengujian API tersedia pada:

```text
docs/Veloura.postman_collection.json
```

Pengujian endpoint dapat dilakukan menggunakan aplikasi Postman.

---

## Pengujian Aplikasi

Pengujian dilakukan untuk memastikan fitur dan fungsi aplikasi berjalan sesuai kebutuhan.

Beberapa skenario pengujian meliputi:

| No. | Pengujian | Hasil yang Diharapkan |
|---|---|---|
| 1 | Registrasi pengguna | Akun berhasil dibuat |
| 2 | Login pengguna | Berhasil masuk ke aplikasi |
| 3 | Login dengan data salah | Pesan kesalahan ditampilkan |
| 4 | Menampilkan produk | Katalog berhasil ditampilkan |
| 5 | Pencarian produk | Produk sesuai kata kunci ditampilkan |
| 6 | Filter produk | Produk sesuai filter ditampilkan |
| 7 | Menambahkan produk ke keranjang | Produk masuk ke keranjang |
| 8 | Checkout | Pesanan berhasil dibuat |
| 9 | Melihat riwayat pesanan | Data pesanan ditampilkan |
| 10 | CRUD produk oleh admin | Data produk berhasil dikelola |
| 11 | Pengelolaan kategori | Kategori berhasil dikelola |
| 12 | Pengelolaan pesanan | Status pesanan berhasil diperbarui |
| 13 | Akses halaman admin oleh customer | Akses ditolak |

Pengujian otomatis backend dapat dilakukan menggunakan:

```bash
php artisan test
```

---
## Video Marketing dan Publikasi

Instagram (Publik): https://www.instagram.com/reel/DhN0xOrS1N1RMwFWdywSy9hB8E0qBgUjA0hDLU0/?cnvx=czBwd2t2bzc0YnBn
---


**Veloura Beauty**

*Discover Your Beauty, Embrace Your Glow.*