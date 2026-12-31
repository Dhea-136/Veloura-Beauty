# Review Veloura

Kumpulan jawaban review, disusun per topik (bukan per minggu). Draft jawaban - silakan diedit dengan bahasamu sendiri.

## Migration, Model & Eloquent (CRUD dasar)

**1. Apa fungsi Migration?**
Migration mendefinisikan dan mengelola struktur tabel database lewat kode PHP, bukan membuat tabel manual di phpMyAdmin.
Perubahan struktur tercatat di repo dan bisa dijalankan ulang dengan `php artisan migrate`.
Di Veloura: tabel `categories` dan `products`.

**2. Apa fungsi Model?**
Model merepresentasikan satu tabel dalam bentuk class. `Product` mewakili tabel `products`,
berisi `$fillable` (kolom yang boleh diisi) dan relasi ke `Category`.

**3. Apa fungsi Eloquent?**
Eloquent adalah ORM Laravel: data database diakses sebagai object lewat Model,
tanpa menulis query SQL manual seperti `SELECT * FROM products`.

**4. Apa perbedaan `Product::all()` dan `Product::find(1)`?**
`Product::all()` mengambil semua baris dan mengembalikan banyak object (collection).
`Product::find(1)` mengambil satu baris berdasarkan id dan mengembalikan satu object (atau `null` jika tidak ada).

**5. Apa yang dimaksud CRUD?**
Create (tambah data), Read (tampilkan data), Update (ubah data), Delete (hapus data).
Di Veloura: tambah produk, lihat daftar produk, edit produk, hapus produk.

**Pertanyaan utama: apa yang berubah ketika Veloura mulai menggunakan database?**
Data tidak lagi di-hardcode di file (seperti `products.json` atau array di PHP).
Data tersimpan di database, dibaca oleh Laravel lewat Eloquent, lalu ditampilkan lewat View.
Menambah, mengubah, atau menghapus produk langsung mengubah isi halaman tanpa edit kode.

## Controller, Routing & Validation

**1. Apa fungsi Controller?**
Controller menerima request, mengatur prosesnya (memanggil Model, menjalankan validasi), lalu menghasilkan response berupa view atau JSON.
Di Veloura: `ProductController` mengatur CRUD produk.

**2. Apa fungsi Route?**
Route menghubungkan URL + HTTP method ke Controller dan method yang akan dijalankan,
misalnya `GET /products` -> `ProductController@index`.

**3. Apa yang diterima Controller?**
Object `Request` yang berisi input pengguna (form, query string, JSON body), misalnya `$request->name` atau `$request->validate(...)`.

**4. Mengapa validation dilakukan?**
Agar hanya data yang memenuhi aturan yang masuk database: mencegah data kosong atau salah format,
menjaga integritas data, dan memberi pesan error yang jelas. Contoh: nama produk wajib diisi dan maksimal 100 karakter, harga harus angka.

**5. Apa perbedaan HTML response dan JSON response?**
HTML response adalah halaman jadi (View/Blade) untuk dibaca manusia di browser. JSON response adalah data terstruktur
yang dipakai aplikasi lain (frontend, mobile, Postman). Di Veloura: backend hanya melayani JSON (`/api/products`); tampilan HTML dibuat oleh frontend.

**6. Apa fungsi HTTP method?**
Menentukan jenis operasi: GET (membaca), POST (membuat), PUT/PATCH (mengubah), DELETE (menghapus).

**7. Apa arti status 200, 201, 404, dan 422?**
200 = request berhasil. 201 = data berhasil dibuat. 404 = data/resource tidak ditemukan. 422 = data tidak lolos validasi.

**8. Bagaimana alur request sampai database?**
User mengirim request -> Route mencocokkan URL -> Controller menerima Request -> Validation memeriksa data ->
Model -> Eloquent -> Database menyimpan/mengambil -> Response (view atau JSON) dikirim ke user.

**Pertanyaan utama: apa yang berubah ketika CRUD Veloura mulai memiliki Controller, Routing, dan Validation?**
Logika tidak lagi ditulis langsung di route. Route hanya mengarahkan ke Controller, Controller mengatur proses,
dan Validation menyaring input sebelum masuk database. Hasilnya aplikasi lebih terstruktur, lebih aman dari data tidak valid,
mudah dirawat, dan siap dipakai sebagai REST API.

## JWT Authentication

**1. Apa itu authentication?**
Proses memastikan identitas pengguna ("siapa kamu?") sebelum ia boleh mengakses resource tertentu, misalnya lewat email dan password.

**2. Apa perbedaan session dan token?**
Session menyimpan status login di server (client hanya membawa ID session), sehingga server harus mengingat setiap pengguna.
Token (JWT) membawa informasi identitas di dalam token itu sendiri dan dikirim client di setiap request, jadi server tidak perlu menyimpan session (stateless). Untuk REST API dipakai token.

**3. Apa itu JWT?**
JSON Web Token: token berbentuk `header.payload.signature`. Header berisi algoritma (HS256), payload berisi data seperti id user dan waktu kedaluwarsa,
signature adalah tanda tangan HMAC dengan kunci rahasia server agar token tidak bisa dipalsukan.

**4. Mengapa JWT digunakan pada REST API?**
REST API bersifat stateless dan dipakai banyak client (web, mobile, Postman). JWT memungkinkan setiap request membuktikan identitasnya sendiri tanpa session di server,
dan API bisa dilindungi dari akses sembarang orang.

**5. Dari mana JWT diperoleh?**
Dari endpoint login: `POST /api/auth/login` dengan email dan password yang benar. Server memverifikasi credential, membuat JWT, lalu mengirimnya sebagai `access_token` di response JSON (di Veloura: `data.token`).

**6. Bagaimana client mengirim JWT?**
Lewat header HTTP pada setiap request: `Authorization: Bearer <token>`.

**7. Apa fungsi middleware?**
Middleware adalah penjaga di antara Route dan Controller. `JwtMiddleware` memeriksa token pada setiap request ke protected route;
jika valid request diteruskan ke Controller, jika tidak langsung ditolak dengan 401.

**8. Apa yang terjadi jika token tidak valid?**
Request ditolak dengan status 401 Unauthorized dan pesan JSON (`Token is invalid.` atau `Token has expired.`); Controller tidak dijalankan dan database tidak disentuh.

**9. Apa hubungan JWT dengan protected route?**
Protected route adalah route yang hanya bisa diakses jika JWT valid. JWT adalah "tiket masuk"-nya, middleware adalah petugas yang memeriksa tiket itu.
Di Veloura: menambah/mengubah/menghapus produk (`POST/PUT/DELETE /api/products`) hanya bisa dengan token admin; membaca katalog (`GET`) tetap publik agar toko bisa dilihat tanpa login.

**10. Bagaimana alur login sampai API dapat diakses?**
User login (email + password) -> Laravel memverifikasi credential di database -> server membuat JWT -> JWT dikirim ke client ->
client mengirim JWT di header `Authorization: Bearer` -> Middleware memverifikasi -> Controller -> Model -> Database -> response JSON.

**Pertanyaan utama: apa yang berubah ketika REST API Veloura mulai menggunakan JWT authentication?**
Sebelumnya siapa pun bisa mengubah data lewat `/api/products`. Sekarang pengguna harus login lebih dulu, mendapat token, dan mengirimnya di setiap request.
Request tanpa token atau dengan token salah ditolak (401), sedangkan token valid dapat mengakses API. Data produk jadi lebih aman.

## File Storage & File Upload

**1. Apa itu file upload?**
Proses mengirim file (gambar, PDF, dokumen) dari client/browser ke server melalui HTTP request. Memilih file di browser belum berarti tersimpan;
file baru ada di server setelah request diterima dan proses penyimpanan berhasil.

**2. Apa fungsi file storage?**
Mengelola lokasi dan penyimpanan file fisik. Di Laravel, file disimpan pada *disk* (mis. `public` -> `storage/app/public`), sehingga file terpisah dari kode dan data program.

**3. Bagaimana Laravel menerima file?**
Melalui HTTP request dari form yang memakai `enctype="multipart/form-data"`. File lalu dibaca di controller lewat objek `Request`.

**4. Apa fungsi `file()`?**
`$request->file('image')` mengambil file dari input bernama `image` pada request dan mengembalikannya sebagai objek `UploadedFile` yang bisa divalidasi dan disimpan.

**5. Apa fungsi `store()`?**
Menyimpan file ke disk tertentu dalam folder tertentu dengan nama acak unik, lalu mengembalikan path relatifnya.
Contoh: `$request->file('image')->store('products', 'public')` menghasilkan `products/abc123.jpg`.

**6. Mengapa file harus divalidasi?**
Agar hanya file yang sesuai yang diterima: ada, jenisnya benar, ukurannya wajar. Ini melindungi aplikasi dari file yang tidak sesuai (mis. PDF atau file berbahaya yang menyamar),
mengurangi error, dan menjaga penggunaan storage. Validasi dilakukan **sebelum** file disimpan.

**7. Apa fungsi rule `image`?**
Memastikan file yang dikirim dikenali sebagai gambar (JPG, PNG, GIF, WEBP, dll.). Jika yang dikirim PDF atau dokumen lain, request ditolak.

**8. Apa fungsi `max:2048`?**
Membatasi ukuran file maksimal 2048 KB (2 MB). Untuk file, angka pada `max` dihitung dalam kilobyte, bukan jumlah karakter.

**9. Mengapa file tidak disimpan langsung di database?**
Database cocok untuk data terstruktur (id, nama, harga, deskripsi). Menyimpan isi gambar di tabel membuat database cepat membesar dan lambat dibackup/di-query,
sementara file lebih efisien dikelola oleh filesystem/storage. Jadi database hanya menyimpan metadata dan path, file fisiknya ada di storage.

**10. Apa hubungan path dan storage?**
Path adalah alamat relatif yang menunjukkan lokasi file di dalam storage disk. Contoh: file fisik `storage/app/public/products/abc123.jpg`, nilai di database `products/abc123.jpg`.
Aplikasi memakai path itu untuk menemukan file dan membentuk URL (`asset('storage/' . $path)`). Path bukan file itu sendiri; jika file dihapus, path di database menjadi rujukan yang rusak.

**Pertanyaan pengantar: mengapa foto produk tidak ideal disimpan sebagai data biasa di tabel?**
Foto berukuran besar dan berbentuk binary, bukan data teks/angka seperti kolom lain. Menyimpannya di tabel membuat database membengkak dan lambat,
sulit ditampilkan langsung sebagai URL, dan tidak memanfaatkan kemampuan storage untuk mengelola file. Lebih baik file fisik di storage, database hanya mencatat path.

## CORS & API Integration

**1. Apa itu CORS?**
Cross-Origin Resource Sharing: mekanisme browser berbasis *response header* yang memberi tahu browser origin mana yang boleh membaca respons sebuah server. Bukan autentikasi dan bukan firewall server.

**2. Apa yang dimaksud origin?**
Kombinasi protocol + host + port. `http://localhost:5501` (frontend Veloura) dan `http://localhost:8000` (Laravel API) berbeda port, jadi berbeda origin.

**3. Same-origin vs cross-origin?**
Same-origin: protocol, host, dan port sama. Jika salah satu berbeda maka cross-origin dan browser memeriksa izin CORS sebelum JavaScript boleh membaca respons.

**4. Mengapa browser melakukan CORS check?**
Karena kebijakan same-origin: tanpa aturan ini, halaman jahat bisa memakai JavaScript untuk membaca data dari situs lain tempat pengguna sedang login. Server harus secara eksplisit mengizinkan origin tertentu lewat header `Access-Control-Allow-Origin`.

**5. Apa fungsi `fetch()`?**
Mengirim HTTP request dari JavaScript dan mengembalikan Promise. Di Veloura semua request dibungkus `apiFetch()` (`assets/js/api.js`) yang menambahkan header `Authorization` dan menangani error.

**6. Bagaimana frontend menerima JSON?**
`const res = await response.json()` lalu data dipakai untuk merender UI. Contoh: `fetchProducts()` mengambil `res.data` dari `GET /api/products`, lalu `productCardHTML()` membuat kartu produk.

**7. Bagaimana frontend mengirim POST?**
Tentukan `method: 'POST'`, header `Content-Type: application/json` dan `body: JSON.stringify(data)`. Untuk upload gambar, body berupa `FormData` dan header `Content-Type` dibiarkan kosong agar browser mengisi boundary multipart (lihat `admin/products.js`).

**8. Bagaimana JWT digunakan?**
Setelah `POST /api/auth/login` frontend menyimpan token, lalu mengirimnya pada setiap request yang dilindungi: `Authorization: Bearer <token>`. Middleware `jwt` di Laravel memverifikasinya; tanpa token atau token salah -> 401.

**9. Apa hubungan CORS dan API integration?**
Integrasi frontend-backend yang berbeda origin hanya berjalan bila CORS dikonfigurasi. Di Veloura: `backend/config/cors.php` mengizinkan origin frontend (diatur lewat `CORS_ALLOWED_ORIGINS`). Request dengan header `Authorization` memicu *preflight* `OPTIONS` yang juga dijawab Laravel.

**10. Bagaimana frontend dan backend berkomunikasi?**
Frontend mengirim HTTP request ke endpoint REST; Laravel menjalankan route -> middleware -> controller -> validasi -> model -> database, lalu mengembalikan respons JSON dengan status code (200/201/401/403/404/422) yang dibaca frontend.

**Pertanyaan utama: apa yang berubah ketika frontend Veloura terhubung ke Laravel API?**
Data tidak lagi di-hardcode (`products.json`, array di JavaScript). Katalog, pesanan, pelanggan, dan dashboard dibaca dari database lewat API; admin bisa menambah, mengubah, menghapus produk (termasuk upload gambar) dari UI; dan akses dilindungi JWT serta dibatasi CORS. Tes otomatis (`php artisan test`) dan Postman collection membuktikan semuanya.
