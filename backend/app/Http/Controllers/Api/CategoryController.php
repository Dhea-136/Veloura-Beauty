<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * GET    /api/categories        daftar kategori + jumlah produk   [publik]
 * POST   /api/categories        tambah                            [admin]
 * PATCH  /api/categories/{id}   ubah                              [admin]
 * DELETE /api/categories/{id}   hapus (produk jadi tanpa kategori) [admin]
 */
class CategoryController extends Controller
{
    public function index(): JsonResponse
    {
        return $this->ok(Category::withCount('products')->orderBy('id')->get());
    }

    public function store(Request $request): JsonResponse
    {
        return $this->ok(Category::create($this->payload($request)), 'Kategori dibuat.', 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $category = Category::find($id);

        if (! $category) {
            return $this->notFound('Kategori');
        }

        $old = $category->image;
        $category->update($this->payload($request, $id));
        if ($request->hasFile('image') && $old) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($old);
        }

        return $this->ok($category->fresh(), 'Kategori diperbarui.');
    }

    public function destroy(int $id): JsonResponse
    {
        $category = Category::find($id);

        if (! $category) {
            return $this->notFound('Kategori');
        }

        $category->delete();

        return $this->ok(null, 'Kategori dihapus.');
    }

    private function payload(Request $request, ?int $ignoreId = null): array
    {
        $data = $request->validate([
            'image'       => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'name'        => ['required', 'string', 'max:60', Rule::unique('categories', 'name')->ignore($ignoreId)],
            'description' => ['nullable', 'string', 'max:200'],
        ], [
            'required'    => ':attribute wajib diisi.',
            'max'         => ':attribute maksimal :max karakter.',
            'name.unique' => 'Nama kategori sudah ada.',
            'image'       => 'File harus berupa gambar.',
            'mimes'       => 'Foto harus JPG, PNG, atau WEBP.',
            'uploaded'    => 'Foto gagal diunggah (maksimal 2 MB).',
        ], ['name' => 'Nama kategori', 'description' => 'Deskripsi']);

        unset($data['image']);
        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')->store('categories', 'public');
        }

        return $data;
    }
}
