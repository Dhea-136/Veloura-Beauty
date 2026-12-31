<?php

namespace App\Support;

/**
 * Aturan validasi produk Veloura (CRUD + validasi file gambar).
 *
 * Dipakai oleh Api\ProductController sehingga aturan & pesan error-nya selalu sama,
 * baik untuk tambah (POST) maupun ubah (PUT/PATCH).
 */
class ProductRules
{
    /**
     * @param bool $imageRequired true  = tambah produk (gambar wajib diunggah)
     *                            false = ubah produk (gambar boleh kosong = pakai gambar lama)
     */
    public static function rules(bool $imageRequired = true): array
    {
        return [
            'name'        => ['required', 'string', 'max:100'],
            'category_id' => ['required', 'exists:categories,id'],
            'subtitle'    => ['nullable', 'string', 'max:150'],
            'description' => ['required', 'string', 'max:1000'],
            'price'       => ['required', 'integer', 'min:0'],
            'discount'    => ['nullable', 'integer', 'between:0,100'],
            'stock'       => ['nullable', 'integer', 'min:0'],
            // dikirim frontend sebagai teks dipisah koma: "Brightening, Vegan"
            'benefits'    => ['nullable', 'string', 'max:500'],

            // file wajib ada (saat tambah), harus gambar, maksimal 2048 KB (2 MB)
            'image'       => [$imageRequired ? 'required' : 'nullable', 'image', 'max:2048'],
        ];
    }

    public static function messages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'integer'  => ':attribute harus berupa angka bulat.',
            'min'      => ':attribute minimal :min.',
            'max'      => ':attribute maksimal :max karakter.',
            'between'  => ':attribute harus di antara :min dan :max.',
            'exists'   => ':attribute tidak valid.',

            // Pesan khusus file (rule "max" pada file dihitung dalam KB, bukan karakter)
            'image.required' => 'Gambar wajib diunggah. Pilih sebuah file gambar.',
            'image.image'    => 'File harus berupa gambar (JPG, PNG, GIF, atau WEBP), bukan PDF atau dokumen lain.',
            'image.max'      => 'Ukuran gambar terlalu besar. Maksimal 2 MB (2048 KB).',
            'image.uploaded' => 'Gambar gagal diunggah. Ukuran file mungkin melebihi batas upload server.',
        ];
    }

    public static function attributes(): array
    {
        return [
            'name'        => 'Nama produk',
            'category_id' => 'Kategori',
            'subtitle'    => 'Subjudul',
            'description' => 'Deskripsi',
            'price'       => 'Harga',
            'discount'    => 'Diskon',
            'stock'       => 'Stok',
            'benefits'    => 'Benefits',
            'image'       => 'Gambar',
        ];
    }
}
