<?php

use Illuminate\Support\Facades\Route;

// Backend ini hanya REST API. Halaman toko ada di folder frontend/.
Route::get('/', fn () => response()->json([
    'app'      => config('app.name'),
    'message'  => 'Veloura REST API berjalan.',
    'api'      => url('/api'),
    'products' => url('/api/products'),
]));

// Foto produk & kategori (bukti bayar TIDAK ikut: tersimpan di disk privat)
Route::get('media/{folder}/{file}', function (string $folder, string $file) {
    $path = "$folder/$file";
    $disk = \Illuminate\Support\Facades\Storage::disk('public');
    abort_unless($disk->exists($path), 404);

    return response()->file($disk->path($path));
})->where(['folder' => 'products|categories', 'file' => '[A-Za-z0-9_-]+\.[A-Za-z0-9]+']);
