<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

/** CRUD produk lewat REST API: GET / POST / PUT / DELETE + upload gambar + proteksi JWT. */
class ProductApiTest extends TestCase
{
    use RefreshDatabase;

    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->category = Category::create(['name' => 'Skincare']);
    }

    private function payload(array $extra = []): array
    {
        return $extra + [
            'name' => 'Glow Serum', 'category_id' => $this->category->id, 'subtitle' => 'Niacinamide',
            'description' => 'Serum pencerah.', 'price' => 100000, 'discount' => 10, 'stock' => 25,
            'benefits' => 'Brightening, Vegan',
            'image' => UploadedFile::fake()->image('serum.jpg', 300, 300),
        ];
    }

    private function seedProduct(array $extra = []): Product
    {
        return Product::create($extra + [
            'category_id' => $this->category->id, 'name' => 'Old Cream', 'subtitle' => 's', 'description' => 'd',
            'price' => 50000, 'discount' => 0, 'stock' => 5, 'benefits' => ['A'], 'image' => 'images/skincare.jpg',
        ]);
    }

    // ---------- READ (publik) ----------

    public function test_get_daftar_produk_publik_dengan_bentuk_json_yang_dipakai_frontend(): void
    {
        $this->seedProduct();

        $this->getJson('/api/products')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Old Cream')
            ->assertJsonPath('data.0.category', 'Skincare')
            ->assertJsonPath('data.0.image', 'images/skincare.jpg')   // gambar bawaan: path relatif
            ->assertJsonStructure(['data' => [['id', 'name', 'category', 'subtitle', 'desc', 'price', 'discount', 'stock', 'rating', 'reviewCount', 'benefits', 'image']]]);
    }

    public function test_filter_pencarian_dan_kategori(): void
    {
        $this->seedProduct(['name' => 'Rose Lotion']);
        $this->seedProduct(['name' => 'Mint Shampoo']);

        $this->getJson('/api/products?q=rose')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/products?category=Skincare')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/products?category=Makeup')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_get_detail_dan_404(): void
    {
        $p = $this->seedProduct();

        $this->getJson("/api/products/{$p->id}")->assertOk()->assertJsonPath('data.id', $p->id);
        $this->getJson('/api/products/9999')->assertNotFound();
    }

    // ---------- CREATE ----------

    public function test_create_butuh_login_dan_role_admin(): void
    {
        $this->postJson('/api/products', $this->payload())->assertUnauthorized();
        $this->postJson('/api/products', $this->payload(), $this->authHeaders('customer'))->assertForbidden();
    }

    public function test_admin_membuat_produk_dengan_upload_gambar(): void
    {
        $res = $this->postJson('/api/products', $this->payload(), $this->authHeaders())
            ->assertCreated()
            ->assertJsonPath('data.name', 'Glow Serum')
            ->assertJsonPath('data.benefits', ['Brightening', 'Vegan'])
            ->assertJsonPath('message', 'Produk berhasil ditambahkan.');

        $path = Product::first()->image;

        $this->assertStringStartsWith('products/', $path);
        Storage::disk('public')->assertExists($path);                  // file fisik tersimpan
        $this->assertStringEndsWith("/media/$path", $res->json('data.image'));   // URL absolut ke backend
    }

    public function test_validasi_gambar_wajib_harus_image_dan_maks_2mb(): void
    {
        $h = $this->authHeaders();

        $this->postJson('/api/products', $this->payload(['image' => null]), $h)
            ->assertStatus(422)->assertJsonPath('errors.image.0', 'Gambar wajib diunggah. Pilih sebuah file gambar.');

        $this->post('/api/products', $this->payload(['image' => UploadedFile::fake()->create('katalog.pdf', 100, 'application/pdf')]), $h + ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonValidationErrors('image');

        $this->post('/api/products', $this->payload(['image' => UploadedFile::fake()->image('besar.jpg')->size(3000)]), $h + ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonPath('errors.image.0', 'Ukuran gambar terlalu besar. Maksimal 2 MB (2048 KB).');

        $this->assertSame(0, Product::count());
    }

    public function test_validasi_field_teks_mengembalikan_422_dengan_errors_per_field(): void
    {
        $this->postJson('/api/products', ['name' => ''], $this->authHeaders())
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'category_id', 'description', 'price', 'image'])
            ->assertJsonStructure(['message', 'errors']);
    }

    // ---------- UPDATE ----------

    public function test_update_tanpa_gambar_mempertahankan_gambar_lama(): void
    {
        $p = $this->seedProduct();

        $this->putJson("/api/products/{$p->id}", $this->payload(['name' => 'New Cream', 'image' => null]), $this->authHeaders())
            ->assertOk()->assertJsonPath('data.name', 'New Cream');

        $this->assertSame('images/skincare.jpg', $p->fresh()->image);
    }

    public function test_update_dengan_gambar_baru_menghapus_file_lama(): void
    {
        $h = $this->authHeaders();
        $this->postJson('/api/products', $this->payload(), $h)->assertCreated();
        $p   = Product::first();
        $old = $p->image;

        // Cara frontend: multipart POST + _method=PATCH
        $this->post("/api/products/{$p->id}", $this->payload(['_method' => 'PATCH', 'name' => 'Edited']), $h + ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.name', 'Edited');

        $this->assertNotSame($old, $p->fresh()->image);
        Storage::disk('public')->assertMissing($old);
        Storage::disk('public')->assertExists($p->fresh()->image);
    }

    public function test_update_produk_tidak_ada_404(): void
    {
        $this->putJson('/api/products/9999', $this->payload(['image' => null]), $this->authHeaders())->assertNotFound();
    }

    // ---------- DELETE ----------

    public function test_delete_menghapus_produk_dan_file_upload_tapi_tidak_gambar_bawaan(): void
    {
        $h = $this->authHeaders();
        $this->postJson('/api/products', $this->payload(), $h)->assertCreated();
        $uploaded = Product::first();
        $path     = $uploaded->image;
        $bundled  = $this->seedProduct();

        $this->deleteJson("/api/products/{$uploaded->id}", [], $h)->assertOk();
        $this->deleteJson("/api/products/{$bundled->id}", [], $h)->assertOk();

        $this->assertSame(0, Product::count());
        Storage::disk('public')->assertMissing($path);
        $this->deleteJson('/api/products/9999', [], $h)->assertNotFound();
    }
}
