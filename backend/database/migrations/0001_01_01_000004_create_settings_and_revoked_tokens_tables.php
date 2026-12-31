<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Pengaturan toko (key -> value)
        Schema::create('settings', function (Blueprint $table) {
            $table->string('key')->primary();
            $table->text('value')->nullable();
        });

        // Daftar token JWT yang sudah di-logout (blacklist berdasarkan jti)
        Schema::create('revoked_tokens', function (Blueprint $table) {
            $table->string('jti')->primary();
            $table->unsignedBigInteger('exp');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('revoked_tokens');
        Schema::dropIfExists('settings');
    }
};
