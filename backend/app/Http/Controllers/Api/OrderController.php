<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * POST   /api/orders                  checkout dari storefront              [login]
 * GET    /api/my-orders               riwayat pesanan milik sendiri         [login]
 * GET    /api/my-orders/{id}          detail pesanan milik sendiri          [login]
 * GET    /api/orders                  semua pesanan (?status= ?q=)          [admin]
 * GET    /api/orders/{id}             detail + item                         [admin]
 * PATCH  /api/orders/{id}/status      ubah status                           [admin]
 * DELETE /api/orders/{id}             hapus                                 [admin]
 */
class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $status = (string) $request->query('status', '');
        $q      = trim((string) $request->query('q', ''));

        $orders = Order::withSum('items as items_count', 'qty')
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->when($q !== '', fn ($query) => $query->where(
                fn ($w) => $w->where('code', 'like', "%$q%")->orWhere('customer_name', 'like', "%$q%")
            ))
            ->orderByDesc('id')
            ->get();

        return $this->ok($orders->map(fn ($o) => $this->summary($o)));
    }

    public function show(int $id): JsonResponse
    {
        $order = Order::with('items')->find($id);

        return $order ? $this->ok($order) : $this->notFound('Pesanan');
    }

    /** Checkout. Harga dihitung ulang di server, bukan percaya angka dari klien. */
    public function store(Request $request): JsonResponse
    {
        $items = $request->input('items');

        if (! is_array($items) || ! $items) {
            return $this->fail('Data tidak valid.', 422, ['items' => ['Keranjang kosong.']]);
        }

        $delivery = $request->input('delivery_method') === 'delivery';
        if ($delivery && ! CheckoutController::shipping($request->user(), 0)) {
            return $this->fail('Alamat kamu atau lokasi toko belum diisi.', 422);
        }

        $order = DB::transaction(function () use ($items, $request, $delivery) {
            $total = 0;
            $subtotal = 0;
            $lines = [];
            $used = [];

            foreach ($items as $item) {
                $product = Product::lockForUpdate()->find((int) ($item['id'] ?? 0));
                $qty     = max(1, (int) ($item['qty'] ?? 1));

                if (! $product) {
                    abort(response()->json(['message' => 'Produk tidak ditemukan.', 'errors' => ['items' => ['Produk tidak ditemukan.']]], 422));
                }

                $used[$product->id] = ($used[$product->id] ?? 0) + $qty;

                if ($product->stock < $used[$product->id]) {
                    $msg = "Stok {$product->name} tersisa {$product->stock}.";
                    abort(response()->json(['message' => "Stok {$product->name} tidak cukup.", 'errors' => ['items' => [$msg]]], 422));
                }

                // Harga varian diambil dari database, bukan dari browser
                $variants = json_decode($product->variants ?? '[]', true) ?: [];
                $label = '';
                $priced = $product;
                if ($variants) {
                    $v = collect($variants)->firstWhere('name', $item['variant'] ?? null);
                    if (! $v) {
                        abort(response()->json(['message' => "Pilih varian {$product->name} dulu.", 'errors' => ['items' => ["Pilih varian {$product->name} dulu."]]], 422));
                    }
                    $label = ' - '.$v['name'];
                    $priced = (clone $product)->forceFill(['price' => $v['price']]);
                }
                $price  = $priced->finalPrice();
                $total += $price * $qty;
                $lines[] = [$product, $price, $qty, $label];
            }

            $subtotal = $total;

            // Diskon dihitung di server dari pengaturan admin
            $code    = strtoupper(trim((string) $request->input('promo_code')));
            $active  = strtoupper((string) (\App\Models\Setting::map()['promo_code'] ?? ''));
            $percent = (int) (\App\Models\Setting::map()['discount_percent'] ?? 0);

            if ($code !== '' && $code === $active && $percent > 0) {
                $total -= (int) round($total * $percent / 100);
            }

            $fee = $delivery ? CheckoutController::shipping($request->user(), $subtotal)['fee'] : 0;
            $total += $fee;

            $order = Order::create([
                'code'          => Order::nextCode(),
                'user_id'       => $request->user()->id,
                'customer_name' => $request->user()->name,
                'total'         => $total,
                'status'        => 'pending',
            ]);

            $order->forceFill([
                'delivery_method'  => $delivery ? 'delivery' : 'pickup',
                'shipping_address' => $delivery ? $request->user()->address : null,
                'shipping_fee'     => $fee,
            ])->save();

            foreach ($lines as [$product, $price, $qty, $label]) {
                $order->items()->create([
                    'product_id' => $product->id,
                    'name'       => $product->name.$label,
                    'price'      => $price,
                    'qty'        => $qty,
                ]);
                $product->decrement('stock', $qty);
            }

            return $order;
        });

        return $this->ok($order, 'Pesanan dibuat.', 201);
    }

    public function myOrders(Request $request): JsonResponse
    {
        $orders = Order::with('items')
            ->withSum('items as items_count', 'qty')
            ->where('user_id', $request->user()->id)
            ->orderByDesc('id')
            ->get();

        return $this->ok($orders->map(fn ($o) => $this->summary($o) + $o->only(['delivery_method', 'shipping_address', 'shipping_fee', 'payment_status']) + ['items' => $o->items]));
    }

    public function myOrder(Request $request, int $id): JsonResponse
    {
        $order = Order::with('items')->where('user_id', $request->user()->id)->find($id);

        return $order ? $this->ok($order) : $this->notFound('Pesanan');
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $order = Order::find($id);

        if (! $order) {
            return $this->notFound('Pesanan');
        }

        $data = $request->validate([
            'status' => ['required', Rule::in(Order::STATUSES)],
        ], ['required' => 'Status wajib diisi.', 'in' => 'Status tidak valid.']);

        DB::transaction(function () use ($id, $data) {
            $order = Order::with('items')->lockForUpdate()->findOrFail($id);
            $wasCancelled = $order->status === 'cancelled';
            $cancel = $data['status'] === 'cancelled';

            // Dibatalkan: stok kembali. Batal dibatalkan: stok dipotong lagi.
            if ($cancel !== $wasCancelled) {
                $this->adjustStock($order, $cancel ? 1 : -1);
            }

            $order->update($data);
        });

        return $this->ok($order->fresh(), 'Status diperbarui.');
    }

    public function destroy(int $id): JsonResponse
    {
        $order = Order::find($id);

        if (! $order) {
            return $this->notFound('Pesanan');
        }

        DB::transaction(function () use ($id) {
            $order = Order::with('items')->lockForUpdate()->findOrFail($id);

            // Pesanan yang belum dikirim/diambil: stoknya dikembalikan
            if (in_array($order->status, ['pending', 'processing'], true)) {
                $this->adjustStock($order, 1);
            }

            $order->delete();
        });

        return $this->ok(null, 'Pesanan dihapus.');
    }

    /** $direction 1 = kembalikan stok, -1 = potong stok. */
    private function adjustStock(Order $order, int $direction): void
    {
        foreach ($order->items as $item) {
            $product = Product::lockForUpdate()->find($item->product_id);

            if (! $product) {
                continue;
            }

            if ($direction < 0 && $product->stock < $item->qty) {
                abort(response()->json(['message' => "Stok {$product->name} tidak cukup."], 422));
            }

            $direction > 0
                ? $product->increment('stock', $item->qty)
                : $product->decrement('stock', $item->qty);
        }
    }

    /** Baris ringkas pesanan: kolom order + items_count sebagai angka. */
    private function summary(Order $order): array
    {
        return $order->only(['id', 'code', 'user_id', 'customer_name', 'total', 'status', 'delivery_method', 'payment_status', 'created_at', 'updated_at'])
            + ['items_count' => (int) $order->items_count];
    }
}
