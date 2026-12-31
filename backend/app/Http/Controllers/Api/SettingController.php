<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * GET   /api/admin/settings   pengaturan toko   [admin]
 * PATCH /api/admin/settings   simpan            [admin]
 */
class SettingController extends Controller
{
    public function index(): JsonResponse
    {
        return $this->ok(array_merge(Setting::map(), ['store_email' => self::adminEmail()]));
    }

    private static function adminEmail(): string
    {
        return (string) \App\Models\User::where('role', 'admin')->value('email');
    }

    /** Publik: hanya data promo & ongkir. */
    public function store(): JsonResponse
    {
        $all = Setting::map();

        return $this->ok([
            'store_email'             => self::adminEmail(),
            'store_name'              => (string) ($all['store_name'] ?? 'Veloura'),
            'store_phone'             => (string) ($all['store_phone'] ?? ''),
            'store_address'           => (string) ($all['store_address'] ?? ''),
            'store_lat'               => (string) ($all['store_lat'] ?? ''),
            'store_lng'               => (string) ($all['store_lng'] ?? ''),
            'promo_code'              => (string) ($all['promo_code'] ?? ''),
            'discount_percent'        => (int) ($all['discount_percent'] ?? 0),
            'free_shipping_threshold' => (int) ($all['free_shipping_threshold'] ?? 0),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'store_name'              => ['required', 'string', 'max:80'],
            'store_phone'             => ['nullable', 'string', 'max:30'],
            'store_address'           => ['nullable', 'string', 'max:200'],
            'free_shipping_threshold' => ['required', 'integer', 'min:0'],
            'promo_code'              => ['nullable', 'string', 'max:30'],
            'store_lat'               => ['required', 'numeric', 'between:-90,90'],
            'store_lng'               => ['required', 'numeric', 'between:-180,180'],
            'shipping_per_km'         => ['required', 'integer', 'min:0'],
            'discount_percent'        => ['required', 'integer', 'min:0', 'max:90'],
        ], [
            'required'    => ':attribute wajib diisi.',
            'email'       => 'Format email tidak valid.',
            'integer'     => ':attribute harus berupa angka bulat.',
            'min'         => ':attribute minimal :min.',
            'max'         => ':attribute maksimal :max karakter.',
        ], [
            'store_name' => 'Nama toko', 'store_email' => 'Email toko', 'store_phone' => 'Telepon',
            'store_address' => 'Alamat', 'free_shipping_threshold' => 'Batas gratis ongkir', 'promo_code' => 'Kode promo', 'discount_percent' => 'Diskon', 'store_lat' => 'Lokasi toko', 'store_lng' => 'Lokasi toko', 'shipping_per_km' => 'Ongkir per km',
        ]);

        foreach ($data as $key => $value) {
            Setting::put($key, (string) ($value ?? ''));
        }

        return $this->ok(Setting::map(), 'Pengaturan disimpan.');
    }
}
