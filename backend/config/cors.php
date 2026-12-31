<?php

/*
|--------------------------------------------------------------------------
| CORS (Cross-Origin Resource Sharing)
|--------------------------------------------------------------------------
| Frontend Veloura (mis. http://localhost:5501) dan API Laravel (http://localhost:8000)
| berbeda PORT, jadi browser menganggapnya cross-origin. Tanpa konfigurasi ini browser
| memblokir JavaScript frontend saat membaca respons API.
|
| Daftar origin frontend yang diizinkan diatur lewat .env:
|     CORS_ALLOWED_ORIGINS=http://localhost:5501,http://127.0.0.1:5501,https://veloura.vercel.app
|
| CORS BUKAN autentikasi. Endpoint yang dilindungi tetap diperiksa JWT oleh middleware "jwt".
*/

return [
    // Hanya URL yang diawali api/ yang dilayani lintas origin.
    'paths' => ['api/*'],

    // Method yang boleh dipakai frontend. '*' = GET, POST, PUT, PATCH, DELETE, OPTIONS.
    'allowed_methods' => ['*'],

    // Origin frontend yang diizinkan (dipisah koma di .env). TIDAK memakai '*'.
    'allowed_origins' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env(
            'CORS_ALLOWED_ORIGINS',
            'http://localhost:3000,http://127.0.0.1:3000,'
            . 'http://localhost:5500,http://127.0.0.1:5500,'
            . 'http://localhost:5501,http://127.0.0.1:5501,'
            . 'http://localhost:5173,http://127.0.0.1:5173'
        ))
    ))),

    'allowed_origins_patterns' => [],

    // Header yang boleh dikirim frontend, termasuk Authorization (Bearer token JWT).
    'allowed_headers' => ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],

    'exposed_headers' => [],

    // Lama (detik) browser boleh menyimpan hasil preflight (OPTIONS).
    'max_age' => 600,

    // JWT dikirim lewat header Authorization, bukan cookie, jadi credentials tidak diperlukan.
    'supports_credentials' => false,
];
