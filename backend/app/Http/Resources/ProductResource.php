<?php

namespace App\Http\Resources;

use App\Support\ProductImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk JSON produk yang dibaca frontend (storefront & admin).
 * Nama field sengaja mengikuti yang dipakai JavaScript: desc, reviewCount, benefits[], image.
 *
 * @mixin \App\Models\Product
 */
class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'          => $this->id,
            'name'        => $this->name,
            'category'    => $this->category?->name,
            'category_id' => $this->category_id,
            'subtitle'    => (string) $this->subtitle,
            'desc'        => (string) $this->description,
            'price'       => (int) $this->price,
            'discount'    => (int) $this->discount,
            'stock'       => (int) $this->stock,
            'rating'      => (float) $this->rating,
            'reviewCount' => (int) $this->review_count,
            'benefits'    => $this->benefits ?? [],
            'image'       => ProductImage::url($this->image),
        ];
    }
}
