<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Pengaturan toko: tabel key -> value. */
class Setting extends Model
{
    public $timestamps   = false;
    public $incrementing = false;
    protected $primaryKey = 'key';
    protected $keyType    = 'string';
    protected $fillable   = ['key', 'value'];

    /** Semua pengaturan sebagai array asosiatif: ['store_name' => 'Veloura Beauty', ...] */
    public static function map(): array
    {
        return static::query()->pluck('value', 'key')->all();
    }

    public static function put(string $key, ?string $value): void
    {
        static::query()->updateOrCreate(['key' => $key], ['value' => $value]);
    }
}
