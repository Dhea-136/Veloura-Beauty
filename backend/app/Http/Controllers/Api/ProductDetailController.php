<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Support\ProductImage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProductDetailController extends Controller
{
    public function show(int $id): JsonResponse
    {
        $p = Product::find($id);

        return $p ? $this->ok($this->data($p)) : $this->notFound('Produk');
    }

    public function save(Request $request, int $id): JsonResponse
    {
        $p = Product::find($id);
        if (! $p) {
            return $this->notFound('Produk');
        }
        $data = $request->validate([
            'how_to_use' => ['nullable', 'string', 'max:5000'],
            'ingredients' => ['nullable', 'string', 'max:5000'],
            'variants' => ['nullable', 'json'],
            'photos' => ['nullable', 'array', 'max:6'],
            'photos.*' => ['image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove' => ['nullable', 'array'],
        ], ['image' => 'File harus gambar.', 'mimes' => 'Foto harus JPG, PNG, atau WEBP.', 'max' => 'Maksimal 6 foto, masing-masing 2 MB.', 'uploaded' => 'Foto gagal diunggah (maksimal 2 MB).']);

        // remove berisi nomor foto tambahan yang dihapus (0 = foto tambahan pertama)
        $gallery = json_decode($p->gallery ?? '[]', true) ?: [];
        foreach ($data['remove'] ?? [] as $i) {
            if (isset($gallery[$i])) {
                Storage::disk('public')->delete($gallery[$i]);
                unset($gallery[$i]);
            }
        }
        foreach ($request->file('photos', []) as $file) {
            $gallery[] = $file->store('products', 'public');
        }

        $variants = [];
        foreach (json_decode($data['variants'] ?? '[]', true) ?: [] as $v) {
            $name = trim((string) ($v['name'] ?? ''));
            $price = (int) ($v['price'] ?? 0);
            if ($name === '' || $price < 1) {
                return $this->fail('Setiap varian wajib punya nama dan harga.', 422);
            }
            $variants[] = ['name' => mb_substr($name, 0, 60), 'price' => $price, 'photo' => max(0, (int) ($v['photo'] ?? 0))];
        }

        $p->forceFill([
            'how_to_use' => $data['how_to_use'] ?? null,
            'ingredients' => $data['ingredients'] ?? null,
            'gallery' => json_encode(array_values($gallery)),
            'variants' => json_encode($variants),
        ])->save();

        return $this->ok($this->data($p), 'Detail produk disimpan.');
    }

    private function data(Product $p): array
    {
        return [
            'how_to_use' => (string) $p->how_to_use,
            'ingredients' => (string) $p->ingredients,
            'photos' => array_map(fn ($path) => ProductImage::url($path), json_decode($p->gallery ?? '[]', true) ?: []),
            'variants' => json_decode($p->variants ?? '[]', true) ?: [],
        ];
    }
}
