<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ProductResource;
use App\Models\Product;
use App\Support\ProductImage;
use App\Support\ProductRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * RESTful Product API (response JSON + HTTP status code)
 *
 * GET    /api/products        -> 200  daftar produk (?q= cari, ?category= nama kategori)   [publik]
 * GET    /api/products/{id}   -> 200 / 404                                                 [publik]
 * POST   /api/products        -> 201 / 422  buat produk + upload gambar (multipart)        [admin]
 * PUT    /api/products/{id}   -> 200 / 404 / 422  ubah produk, gambar opsional             [admin]
 * DELETE /api/products/{id}   -> 200 / 404  hapus produk + file gambarnya                  [admin]
 *
 * Catatan: PHP tidak membaca multipart/form-data pada method PUT/PATCH. Untuk mengubah produk
 * SAMBIL mengganti gambar, kirim POST /api/products/{id} dengan field tambahan _method=PUT.
 */
class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q        = trim((string) $request->query('q', ''));
        $category = trim((string) $request->query('category', ''));

        $products = Product::with('category')
            ->when($q !== '', fn ($query) => $query->where(
                fn ($w) => $w->where('name', 'like', "%$q%")->orWhere('description', 'like', "%$q%")
            ))
            ->when($category !== '', fn ($query) => $query->whereHas('category', fn ($c) => $c->where('name', $category)))
            ->orderByDesc('id')
            ->get();

        return ProductResource::collection($products)->response();
    }

    public function show(int $id): JsonResponse
    {
        $product = Product::with('category')->find($id);

        return $product
            ? (new ProductResource($product))->response()
            : $this->notFound('Produk');
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(
            ProductRules::rules(imageRequired: true),
            ProductRules::messages(),
            ProductRules::attributes()
        );

        $product = Product::create($this->payload($data) + [
            'image' => $request->file('image')->store(ProductImage::DIRECTORY, ProductImage::DISK),
        ]);

        return (new ProductResource($product->load('category')))
            ->additional(['message' => 'Produk berhasil ditambahkan.'])
            ->response()->setStatusCode(201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $product = Product::find($id);

        if (! $product) {
            return $this->notFound('Produk');
        }

        $data = $request->validate(
            ProductRules::rules(imageRequired: false),
            ProductRules::messages(),
            ProductRules::attributes()
        );

        $values  = $this->payload($data);
        $oldPath = $product->image;

        if ($request->hasFile('image')) {
            $values['image'] = $request->file('image')->store(ProductImage::DIRECTORY, ProductImage::DISK);
        }

        $product->update($values);

        // File lama baru dihapus SETELAH data baru tersimpan.
        if ($request->hasFile('image')) {
            ProductImage::delete($oldPath);
        }

        return (new ProductResource($product->fresh('category')))
            ->additional(['message' => 'Produk berhasil diperbarui.'])
            ->response();
    }

    public function destroy(int $id): JsonResponse
    {
        $product = Product::find($id);

        if (! $product) {
            return $this->notFound('Produk');
        }

        $path = $product->image;

        $product->delete();
        ProductImage::delete($path);

        return $this->ok(null, 'Produk berhasil dihapus.');
    }

    /** Rapikan hasil validasi menjadi kolom tabel: buang field file, ubah benefits "a, b" -> ['a','b']. */
    private function payload(array $data): array
    {
        unset($data['image']);

        $data['subtitle'] = $data['subtitle'] ?? '';
        $data['discount'] = (int) ($data['discount'] ?? 0);
        $data['stock']    = (int) ($data['stock'] ?? 0);
        $data['benefits'] = array_values(array_filter(array_map('trim', explode(',', (string) ($data['benefits'] ?? '')))));

        return $data;
    }
}
