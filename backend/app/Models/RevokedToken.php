<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Token JWT yang sudah di-logout. Dicek oleh JwtMiddleware. */
class RevokedToken extends Model
{
    public $timestamps   = false;
    public $incrementing = false;
    protected $primaryKey = 'jti';
    protected $keyType    = 'string';
    protected $fillable   = ['jti', 'exp'];

    public static function revoke(string $jti, int $exp): void
    {
        static::query()->updateOrCreate(['jti' => $jti], ['exp' => $exp]);
        static::query()->where('exp', '<', time())->delete(); // bersihkan token yang memang sudah kedaluwarsa
    }

    public static function isRevoked(string $jti): bool
    {
        return static::query()->whereKey($jti)->exists();
    }
}
