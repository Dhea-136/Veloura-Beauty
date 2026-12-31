# Dokumentasi Endpoint API Veloura

Base URL lokal: `http://localhost:8000/api` · Format: JSON · Auth: `Authorization: Bearer <token JWT>`
Respons sukses: `{ "message": "...", "data": ... }` · Error validasi: `422` + `{ "message", "errors": { field: [pesan] } }`

## CORS
Frontend berada di origin berbeda (mis. `http://localhost:5501`), jadi Laravel mengirim header CORS untuk origin yang terdaftar di
`CORS_ALLOWED_ORIGINS` (`backend/.env`, aturan di `backend/config/cors.php`). Request ber-header `Authorization` memicu preflight `OPTIONS`,
yang dijawab otomatis (204). Origin yang tidak terdaftar tidak menerima header `Access-Control-Allow-Origin`, sehingga browser memblokir pembacaan respons.

## Endpoint
| Method | Endpoint | Auth | Role | Deskripsi |
|---|---|---|---|---|
| POST | /auth/register | Tidak | - | Daftar akun baru (role `customer`), mengembalikan token |
| POST | /auth/login | Tidak | - | Login (maks. 10x/menit), mengembalikan `data.token` + `data.user` |
| GET | /auth/me | Bearer | Semua | Profil pengguna aktif |
| POST | /auth/logout | Bearer | Semua | Mencabut token di server (blacklist `jti`) |
| POST | /auth/change-password | Bearer | Semua | Ganti password `{ current_password, new_password }` |
| GET | /products | Tidak | - | Daftar produk (`?q=`, `?category=<nama>`) |
| GET | /products/{id} | Tidak | - | Detail produk (404 bila tidak ada) |
| POST | /products | Bearer | admin | Tambah produk, `multipart/form-data`, field `image` **wajib** (image, maks 2 MB) → 201 |
| PUT/PATCH | /products/{id} | Bearer | admin | Ubah produk (JSON). Dengan file: kirim `POST` + field `_method=PATCH`; `image` opsional |
| DELETE | /products/{id} | Bearer | admin | Hapus produk beserta file gambar uploadnya |
| GET | /categories | Tidak | - | Daftar kategori + `products_count` |
| POST | /categories | Bearer | admin | Tambah kategori |
| PATCH | /categories/{id} | Bearer | admin | Ubah kategori |
| DELETE | /categories/{id} | Bearer | admin | Hapus kategori |
| POST | /orders | Bearer | Semua | Checkout `{ items: [{ id, qty }] }`; harga dihitung server, stok dikurangi |
| GET | /my-orders | Bearer | Semua | Riwayat pesanan milik sendiri + item |
| GET | /my-orders/{id} | Bearer | Semua | Detail pesanan milik sendiri |
| GET | /orders | Bearer | admin | Daftar pesanan (`?status=`, `?q=`) |
| GET | /orders/{id} | Bearer | admin | Detail pesanan + item |
| PATCH | /orders/{id}/status | Bearer | admin | pending, processing, shipped, completed, cancelled |
| DELETE | /orders/{id} | Bearer | admin | Hapus pesanan |
| GET | /customers | Bearer | admin | Daftar pelanggan (`?q=`) |
| GET | /customers/{id} | Bearer | admin | Detail + riwayat pesanan |
| PATCH | /customers/{id} | Bearer | admin | Ubah nama, telepon, status aktif |
| DELETE | /customers/{id} | Bearer | admin | Hapus pelanggan |
| GET | /admin/dashboard | Bearer | admin | Statistik, grafik penjualan, kategori, produk terlaris, pesanan terbaru, stok menipis (`?period=7\|30\|90\|180\|365`) |
| GET | /admin/settings | Bearer | admin | Pengaturan toko |
| PATCH | /admin/settings | Bearer | admin | Simpan pengaturan toko |

## Bentuk JSON produk
```json
{ "id": 1, "name": "Hydration Glow Serum", "category": "Skincare", "category_id": 1, "subtitle": "...", "desc": "...",
  "price": 135000, "discount": 15, "stock": 40, "rating": 4.9, "reviewCount": 240,
  "benefits": ["Plumping Moisture"], "image": "images/skincare.jpg" }
```
`image`: `images/...` = gambar bawaan (dimuat dari folder `frontend/images`); selain itu URL absolut ke `{APP_URL}/storage/products/xxx.jpg`.

Status HTTP: `200/201` sukses · `401` belum login/token tidak valid/sudah logout · `403` bukan admin/akun nonaktif · `404` tidak ditemukan · `422` validasi gagal · `429` terlalu banyak percobaan login.