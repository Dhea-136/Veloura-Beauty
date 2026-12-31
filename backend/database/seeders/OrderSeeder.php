<?php

namespace Database\Seeders;

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

/** Pesanan contoh supaya dashboard admin & halaman My Orders langsung berisi data. */
class OrderSeeder extends Seeder
{
    public function run(): void
    {
        if (Order::exists()) {
            return;
        }

        $products = Product::orderBy('id')->get()->values();
        $user     = fn (string $email) => User::where('email', $email)->first();

        // [nomor, email, status, hari lalu, [[urutan produk, qty], ...]]
        $orders = [
            [120, 'sarah@mail.com',   'completed',  36, [[1, 1], [3, 1]]],
            [121, 'amanda@mail.com',  'completed',  30, [[5, 2]]],
            [122, 'jessica@mail.com', 'completed',  21, [[2, 1]]],
            [123, 'sarah@mail.com',   'shipped',     8, [[7, 1], [8, 1]]],
            [124, 'putri@mail.com',   'completed',   5, [[4, 2]]],
            [125, 'amanda@mail.com',  'cancelled',   4, [[6, 1]]],
            [126, 'jessica@mail.com', 'shipped',     2, [[7, 2]]],
            [127, 'amanda@mail.com',  'processing',  1, [[1, 1], [2, 1], [3, 1]]],
            [128, 'sarah@mail.com',   'completed',   0, [[1, 1], [8, 1]]],
        ];

        foreach ($orders as [$number, $email, $status, $daysAgo, $items]) {
            $customer = $user($email);
            $total    = 0;
            $lines    = [];

            foreach ($items as [$position, $qty]) {
                $product = $products[$position - 1];
                $price   = $product->finalPrice();
                $total  += $price * $qty;
                $lines[] = ['product_id' => $product->id, 'name' => $product->name, 'price' => $price, 'qty' => $qty];
            }

            $order = Order::create([
                'code'          => 'VL' . str_pad((string) $number, 5, '0', STR_PAD_LEFT),
                'user_id'       => $customer->id,
                'customer_name' => $customer->name,
                'total'         => $total,
                'status'        => $status,
            ]);

            $order->items()->createMany($lines);
            $order->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
        }
    }
}
