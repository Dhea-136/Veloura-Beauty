<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    protected $fillable = ['name', 'description', 'image'];

    protected $appends = ['image_url'];

    public function getImageUrlAttribute(): ?string
    {
        return \App\Support\ProductImage::url($this->image);
    }

    // Satu kategori punya banyak produk.
    public function products(): HasMany
    {
        return $this->hasMany(Product::class);
    }
}
