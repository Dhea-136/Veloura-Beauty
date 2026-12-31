<?php

namespace App\Support;

use Illuminate\Support\Facades\Storage;

/**
 * Pengelolaan file gambar produk.
 *
 * Database hanya menyimpan path (products/abc123.jpg); file fisiknya ada di
 * storage/app/public/products. Karena itu, saat produk dihapus atau gambarnya
 * diganti, file lama juga harus dihapus supaya storage tidak penuh file yatim.
 */
final class ProductImage
{
    public const DIRECTORY = 'products';
    public const DISK      = 'public';

    /**
     * Hapus file hasil upload. Gambar bawaan seeder (images/...) dan path
     * di luar folder products/ sengaja tidak pernah disentuh.
     */
    public static function delete(?string $path): void
    {
        if (! $path || ! str_starts_with($path, self::DIRECTORY . '/')) {
            return;
        }

        Storage::disk(self::DISK)->delete($path);
    }

    /**
     * URL yang dikirim ke frontend.
     *  - Gambar bawaan (images/...) tetap relatif: frontend memuatnya dari folder images miliknya sendiri.
     *  - Hasil upload (products/...) menjadi URL absolut ke backend: {APP_URL}/storage/products/xxx.jpg
     */
    public static function url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (str_starts_with($path, 'images/')) {
            return $path;
        }

        return url('media/' . $path);
    }
}
