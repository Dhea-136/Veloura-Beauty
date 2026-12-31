<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            'store_name'              => 'Veloura Beauty',
            'store_email'             => 'hello@veloura.com',
            'store_phone'             => '+62 812-3456-7890',
            'store_address'           => 'Jakarta, Indonesia',
            'free_shipping_threshold' => '200000',
            'promo_code'              => 'VELOURA15',
        ];

        foreach ($defaults as $key => $value) {
            Setting::firstOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
