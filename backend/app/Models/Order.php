<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    public const STATUSES = ['pending', 'processing', 'shipped', 'completed', 'cancelled'];

    protected $fillable = ['code', 'user_id', 'customer_name', 'total', 'status'];

    protected function casts(): array
    {
        return ['total' => 'integer'];
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /** Kode pesanan berikutnya: VL00120, VL00121, ... (angka 5 digit, jadi urutan teks = urutan angka). */
    public static function nextCode(): string
    {
        $last = (int) substr((string) static::query()->max('code'), 2);

        return 'VL' . str_pad((string) (max($last, 119) + 1), 5, '0', STR_PAD_LEFT);
    }
}
