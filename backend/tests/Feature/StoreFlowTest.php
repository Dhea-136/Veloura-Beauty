<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Order;
use App\Models\Product;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Checkout, pesanan, pelanggan, kategori, dashboard, dan pengaturan toko. */
class StoreFlowTest extends TestCase
{
    use RefreshDatabase;

    private function product(array $extra = []): Product
    {
        $cat = Category::firstOrCreate(['name' => 'Makeup']);

        return Product::create($extra + ['category_id' => $cat->id, 'name' => 'Lipstick', 'description' => 'd', 'price' => 100000, 'discount' => 20, 'stock' => 5, 'image' => 'images/makeup.jpg']);
    }

    public function test_checkout_menghitung_harga_di_server_dan_mengurangi_stok(): void
    {
        $p = $this->product();   // 100.000 diskon 20% => 80.000

        $res = $this->postJson('/api/orders', ['items' => [['id' => $p->id, 'qty' => 2, 'price' => 1]]], $this->authHeaders('customer'))
            ->assertCreated();

        $this->assertSame(160000, $res->json('data.total'));   // harga "1" dari klien diabaikan
        $this->assertMatchesRegularExpression('/^VL\d{5}$/', $res->json('data.code'));
        $this->assertSame(3, $p->fresh()->stock);
    }

    public function test_checkout_ditolak_jika_stok_kurang_atau_keranjang_kosong_atau_belum_login(): void
    {
        $p = $this->product(['stock' => 1]);

        $this->postJson('/api/orders', ['items' => [['id' => $p->id, 'qty' => 3]]])->assertUnauthorized();
        $this->postJson('/api/orders', ['items' => []], $this->authHeaders('customer'))->assertStatus(422);
        $this->postJson('/api/orders', ['items' => [['id' => $p->id, 'qty' => 3]]], $this->authHeaders('customer'))
            ->assertStatus(422)->assertJsonPath('errors.items.0', 'Stok Lipstick tersisa 1.');

        $this->assertSame(1, $p->fresh()->stock);
        $this->assertSame(0, Order::count());
    }

    public function test_customer_hanya_melihat_pesanannya_sendiri_dan_admin_melihat_semua(): void
    {
        $p  = $this->product();
        $ha = $this->authHeaders('customer');
        $hb = $this->authHeaders('customer');

        $this->postJson('/api/orders', ['items' => [['id' => $p->id, 'qty' => 1]]], $ha)->assertCreated();

        $this->getJson('/api/my-orders', $ha)->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.items.0.name', 'Lipstick');
        $this->getJson('/api/my-orders', $hb)->assertOk()->assertJsonCount(0, 'data');
        $this->getJson('/api/orders', $ha)->assertForbidden();
        $this->getJson('/api/orders', $this->authHeaders())->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.items_count', 1);
    }

    public function test_admin_mengubah_status_dan_menghapus_pesanan(): void
    {
        $p = $this->product();
        $h = $this->authHeaders();
        $id = $this->postJson('/api/orders', ['items' => [['id' => $p->id, 'qty' => 1]]], $this->authHeaders('customer'))->json('data.id');

        $this->patchJson("/api/orders/$id/status", ['status' => 'ngawur'], $h)->assertStatus(422);
        $this->patchJson("/api/orders/$id/status", ['status' => 'shipped'], $h)->assertOk()->assertJsonPath('data.status', 'shipped');
        $this->deleteJson("/api/orders/$id", [], $h)->assertOk();
        $this->getJson("/api/orders/$id", $h)->assertNotFound();
    }

    public function test_kategori_crud_dan_nama_unik(): void
    {
        $h = $this->authHeaders();

        $id = $this->postJson('/api/categories', ['name' => 'Fragrance'], $h)->assertCreated()->json('data.id');
        $this->postJson('/api/categories', ['name' => 'Fragrance'], $h)->assertStatus(422)->assertJsonPath('errors.name.0', 'Nama kategori sudah ada.');
        $this->patchJson("/api/categories/$id", ['name' => 'Perfume'], $h)->assertOk()->assertJsonPath('data.name', 'Perfume');
        $this->getJson('/api/categories')->assertOk()->assertJsonPath('data.0.products_count', 0);
        $this->deleteJson("/api/categories/$id", [], $h)->assertOk();
    }

    public function test_pelanggan_dikelola_admin(): void
    {
        $h = $this->authHeaders();
        $c = User::create(['name' => 'Putri', 'email' => 'putri@mail.com', 'password' => 'secret123', 'role' => 'customer']);

        $this->getJson('/api/customers?q=putri', $h)->assertOk()->assertJsonPath('data.0.orders_count', 0);
        $this->patchJson("/api/customers/{$c->id}", ['name' => 'Putri A', 'active' => '0'], $h)->assertOk()->assertJsonPath('data.active', false);
        $this->deleteJson("/api/customers/{$c->id}", [], $h)->assertOk();
        $this->getJson('/api/customers', $this->authHeaders('customer'))->assertForbidden();
    }

    public function test_dashboard_dan_pengaturan_toko(): void
    {
        $h = $this->authHeaders();
        $this->product(['stock' => 3]);

        $this->getJson('/api/admin/dashboard', $h)->assertOk()
            ->assertJsonPath('data.stats.products.value', 1)
            ->assertJsonPath('data.low_stock.0.stock', 3)
            ->assertJsonStructure(['data' => ['stats' => ['products', 'orders', 'customers', 'revenue'], 'recent_orders', 'low_stock']]);

        $this->patchJson('/api/admin/settings', ['store_name' => ''], $h)->assertStatus(422);
        $this->patchJson('/api/admin/settings', [
            'store_name' => 'Veloura', 'store_email' => 'hi@veloura.com', 'free_shipping_threshold' => 150000,
        ], $h)->assertOk()->assertJsonPath('data.store_name', 'Veloura');

        $this->assertSame('150000', Setting::map()['free_shipping_threshold']);
        $this->getJson('/api/admin/settings', $this->authHeaders('customer'))->assertForbidden();
    }

    public function test_dashboard_memuat_grafik_kategori_dan_produk_terlaris_dari_pesanan(): void
    {
        $p = $this->product(['stock' => 50]);
        $this->postJson('/api/orders', ['items' => [['id' => $p->id, 'qty' => 2]]], $this->authHeaders('customer'))->assertCreated();

        $this->getJson('/api/admin/dashboard?period=7', $this->authHeaders())->assertOk()
            ->assertJsonPath('data.period', 7)
            ->assertJsonCount(8, 'data.sales')
            ->assertJsonPath('data.category_sales.0.name', 'Makeup')
            ->assertJsonPath('data.category_sales.0.revenue', 160000)
            ->assertJsonPath('data.top_products.0.sold', 2);
    }
}
