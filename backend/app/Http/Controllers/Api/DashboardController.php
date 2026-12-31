<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use App\Models\OrderItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/** GET /api/admin/dashboard?period=30  [admin] statistik, grafik penjualan, kategori, produk terlaris, pesanan terbaru, stok menipis. */
class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $period = in_array((int) $request->query('period'), [7, 30, 90, 180, 365], true) ? (int) $request->query('period') : 30;
        $from   = now()->subDays($period - 1)->startOfDay();
        $paid = fn () => Order::query()->where('status', '!=', 'cancelled');

        return $this->ok([
            'stats' => [
                'products'  => $this->stat(Product::query(), fn (Builder $q) => $q->count()),
                'orders'    => $this->stat(Order::query(), fn (Builder $q) => $q->count()),
                'customers' => $this->stat(User::where('role', User::ROLE_CUSTOMER), fn (Builder $q) => $q->count()),
                'revenue'   => $this->stat($paid(), fn (Builder $q) => (int) $q->sum('total')),
            ],
            'period'        => $period,
            'sales'         => $this->sales($from, $period),
            'category_sales' => $this->categorySales($from),
            'top_products'  => $this->topProducts($from),
            'recent_orders' => Order::orderByDesc('id')->limit(5)
                ->get(['id', 'code', 'customer_name', 'total', 'status', 'created_at']),
            'low_stock' => Product::where('stock', '<=', 30)->orderBy('stock')->limit(5)
                ->get(['id', 'name', 'stock']),
        ]);
    }

    /**
     * Nilai total + persentase pertumbuhan bulan ini dibanding bulan lalu
     * (growth = null bila bulan lalu 0).
     */
    private function stat(Builder $base, callable $measure): array
    {
        $thisMonth = now()->startOfMonth();
        $lastMonth = now()->subMonthNoOverflow()->startOfMonth();

        $current  = $measure((clone $base)->where('created_at', '>=', $thisMonth));
        $previous = $measure((clone $base)->where('created_at', '>=', $lastMonth)->where('created_at', '<', $thisMonth));

        return [
            'value'  => $measure(clone $base),
            'growth' => $previous > 0 ? (int) round(($current - $previous) / $previous * 100) : null,
        ];
    }

    /** Pendapatan & jumlah pesanan (tanpa yang dibatalkan) dibagi 8 bagian waktu sama panjang. */
    private function sales(\Carbon\CarbonInterface $from, int $period): array    {
        $buckets = 8;
        $step    = $period / $buckets;
        $orders  = Order::where('status', '!=', 'cancelled')->where('created_at', '>=', $from)->get(['total', 'created_at']);
        $out     = [];

        for ($i = 0; $i < $buckets; $i++) {
            $start = $from->copy()->addSeconds((int) ($i * $step * 86400));
            $end   = $from->copy()->addSeconds((int) (($i + 1) * $step * 86400));
            $slice = $orders->filter(fn ($o) => $o->created_at >= $start && $o->created_at < $end);

            $out[] = ['label' => $start->locale('id')->translatedFormat('j M'), 'revenue' => (int) $slice->sum('total'), 'orders' => $slice->count()];
        }

        return $out;
    }

    private function categorySales(\Carbon\CarbonInterface $from): array    {
        return OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->leftJoin('products', 'products.id', '=', 'order_items.product_id')
            ->leftJoin('categories', 'categories.id', '=', 'products.category_id')
            ->where('orders.status', '!=', 'cancelled')->where('orders.created_at', '>=', $from)
            ->groupBy('categories.name')
            ->select(DB::raw("COALESCE(categories.name, 'Lainnya') as name"), DB::raw('SUM(order_items.price * order_items.qty) as revenue'))
            ->orderByDesc('revenue')->get()
            ->map(fn ($r) => ['name' => $r->name, 'revenue' => (int) $r->revenue])->all();
    }

    private function topProducts(\Carbon\CarbonInterface $from): array    {
        return OrderItem::query()
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->leftJoin('products', 'products.id', '=', 'order_items.product_id')
            ->leftJoin('categories', 'categories.id', '=', 'products.category_id')
            ->where('orders.status', '!=', 'cancelled')->where('orders.created_at', '>=', $from)
            ->groupBy('order_items.name', 'categories.name', 'products.image')
            ->select('order_items.name', 'categories.name as category', 'products.image',
                DB::raw('SUM(order_items.qty) as sold'), DB::raw('SUM(order_items.price * order_items.qty) as revenue'))
            ->orderByDesc('sold')->limit(3)->get()
            ->map(fn ($r) => ['name' => $r->name, 'category' => $r->category, 'image' => \App\Support\ProductImage::url($r->image),
                'sold' => (int) $r->sold, 'revenue' => (int) $r->revenue])->all();
    }
}
