<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class CheckoutController extends Controller
{
    /** Ongkir = jarak garis lurus (km, dibulatkan ke atas) x tarif. null = lokasi belum lengkap. */
    public static function shipping($user, int $subtotal): ?array
    {
        $s = Setting::map();
        if ($user->lat === null || ($s['store_lat'] ?? '') === '' || ($s['store_lng'] ?? '') === '') {
            return null;
        }
        $lat1 = deg2rad((float) $s['store_lat']);
        $lat2 = deg2rad((float) $user->lat);
        $dLng = deg2rad((float) $user->lng - (float) $s['store_lng']);
        $a = sin(($lat2 - $lat1) / 2) ** 2 + cos($lat1) * cos($lat2) * sin($dLng / 2) ** 2;
        $km = 6371 * 2 * asin(min(1, sqrt($a)));
        $free = (int) ($s['free_shipping_threshold'] ?? 0);
        $fee = (int) ceil($km) * (int) ($s['shipping_per_km'] ?? 2000);

        return ['km' => round($km, 1), 'fee' => $free > 0 && $subtotal >= $free ? 0 : $fee];
    }

    public function address(Request $request): JsonResponse
    {
        $u = $request->user();

        return $this->ok([
            'address' => $u->address, 'lat' => $u->lat, 'lng' => $u->lng,
            'shipping' => self::shipping($u, (int) $request->query('subtotal')),
        ]);
    }

    public function saveAddress(Request $request): JsonResponse
    {
        $data = $request->validate([
            'address' => ['required', 'string', 'max:300'],
            'lat' => ['required', 'numeric', 'between:-90,90'],
            'lng' => ['required', 'numeric', 'between:-180,180'],
        ], ['required' => 'Alamat dan titik peta wajib diisi.']);
        $request->user()->forceFill($data)->save();

        return $this->ok($data, 'Alamat disimpan.');
    }

    /** Pelanggan mengunggah bukti bayar QRIS. File disimpan privat (tidak punya URL publik). */
    public function proof(Request $request, int $id): JsonResponse
    {
        $order = Order::where('user_id', $request->user()->id)->find($id);
        if (! $order) {
            return $this->notFound('Pesanan');
        }
        if ($order->payment_status === 'paid') {
            return $this->fail('Pesanan ini sudah lunas.', 422);
        }
        $request->validate(['proof' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048']], [
            'required' => 'Pilih foto bukti bayar.', 'image' => 'Bukti harus berupa gambar.',
            'mimes' => 'Format harus JPG, PNG, atau WEBP.', 'max' => 'Maksimal 2 MB.', 'uploaded' => 'Unggah gagal (maksimal 2 MB).',
        ]);
        $order->forceFill([
            'payment_ref' => $request->file('proof')->store('proofs', 'local'),
            'payment_status' => 'review',
        ])->save();

        return $this->ok($order, 'Bukti terkirim.');
    }

    /** Admin: lihat bukti bayar. */
    public function showProof(int $id): JsonResponse
    {
        $path = Order::find($id)?->payment_ref;
        $disk = Storage::disk('local');
        if (! $path || ! $disk->exists($path)) {
            return $this->notFound('Bukti bayar');
        }

        $image = $disk->get($path);
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->buffer($image);

        return $this->ok(['image' => 'data:'.$mime.';base64,'.base64_encode($image)]);
    }

    /** Admin: konfirmasi uang sudah masuk. */
    public function confirm(int $id): JsonResponse
    {
        $order = Order::find($id);
        if (! $order) {
            return $this->notFound('Pesanan');
        }
        $order->forceFill(['payment_status' => 'paid', 'status' => 'processing'])->save();

        return $this->ok($order, 'Pembayaran dikonfirmasi.');
    }
}
