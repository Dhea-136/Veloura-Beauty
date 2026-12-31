<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Product extends Model
{
    // 'image' wajib ada di $fillable supaya path gambar bisa disimpan lewat create()/update().
    protected $fillable = [
        'category_id',
        'name',
        'subtitle',
        'description',
        'price',
        'discount',
        'stock',
        'rating',
        'review_count',
        'benefits',
        'image',
    ];

    protected function casts(): array
    {
        return [
            'price'        => 'integer',
            'discount'     => 'integer',
            'stock'        => 'integer',
            'rating'       => 'float',
            'review_count' => 'integer',
            'benefits'     => 'array',
        ];
    }

    // Setiap produk milik satu kategori.
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /** Harga setelah diskon, dibulatkan ke ribuan (dipakai saat checkout). */
    public function finalPrice(): int
    {
        return (int) (round($this->price * (1 - $this->discount / 100) / 1000) * 1000);
    }
}
