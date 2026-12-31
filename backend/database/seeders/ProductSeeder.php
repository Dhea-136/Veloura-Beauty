<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $cat = Category::pluck('id', 'name');

        // Gambar bawaan memakai path relatif "images/..." (file ada di frontend/images).
        $rows = [
            ['Hydration Glow Serum', 'Skincare', 'Hyaluronic Acid & Niacinamide', 'Ultra-hydrating facial serum with hyaluronic acid and niacinamide to restore radiant glow.', 135000, 15, 40, 4.9, 240, ['Plumping Moisture', 'Pore Refining', '100% Vegan'], 'images/skincare.jpg'],
            ['Vitamin C Brightening Cream', 'Skincare', 'Antioxidant Radiance Booster', 'Lightweight moisturizer with stable Vitamin C to brighten dull complexion.', 145000, 10, 32, 4.8, 185, ['Brightening', 'Fades Dark Spots', 'Daily Defense'], 'images/skincare.jpg'],
            ['Velvet Matte Rose Lipstick', 'Makeup', 'Long-Wear Satin Finish', 'Velvety matte lipstick with rich pigmentation and jojoba oil.', 89000, 20, 60, 4.9, 310, ['8h Long Wear', 'Non-Drying', 'Rich Pigment'], 'images/makeup.jpg'],
            ['Radiant Glow Blush Powder', 'Makeup', 'Soft Peach Luminizer', 'Silky powder blush with light-reflecting micro-pearls.', 95000, 0, 45, 4.7, 128, ['Natural Flush', 'Seamless Blend'], 'images/makeup.jpg'],
            ['Botanical Hydrating Shampoo', 'Haircare', 'Argan Oil & Aloe Vera Formula', 'Nourishing shampoo that cleanses and restores shine without harsh sulfates.', 95000, 15, 50, 4.9, 142, ['Sulfate-Free', 'Deep Moisture'], 'images/haircare.jpg'],
            ['Golden Silk Hair Repair Serum', 'Haircare', 'Heat Protectant & Frizz Control', 'Leave-in treatment with keratin and golden argan oil.', 125000, 10, 28, 4.8, 89, ['Frizz Control', 'Heat Protection'], 'images/haircare.jpg'],
            ['Velvet Rose Silky Body Lotion', 'Bodycare', 'Soft & Non-Sticky Hydration', 'Fast-absorbing body lotion with shea butter and rose essence.', 85000, 20, 70, 4.9, 210, ['24h Moisture', 'Fast Absorbing'], 'images/bodycare.jpg'],
            ['Pink Himalayan Salt Body Scrub', 'Bodycare', 'Smooth & Glow Exfoliator', 'Exfoliating scrub with sweet almond oil and coconut blossom.', 99000, 0, 35, 4.7, 76, ['Gentle Exfoliation', 'Radiant Glow'], 'images/bodycare.jpg'],
        ];

        foreach ($rows as $i => [$name, $category, $subtitle, $description, $price, $discount, $stock, $rating, $reviews, $benefits, $image]) {
            $product = Product::updateOrCreate(['name' => $name], [
                'category_id'  => $cat[$category],
                'subtitle'     => $subtitle,
                'description'  => $description,
                'price'        => $price,
                'discount'     => $discount,
                'stock'        => $stock,
                'rating'       => $rating,
                'review_count' => $reviews,
                'benefits'     => $benefits,
                'image'        => $image,
            ]);

            $product->forceFill(['created_at' => now()->subDays($i < 5 ? 10 : 45)])->save();
        }
    }
}
