<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('products', function (Blueprint $t) {
            $t->text('how_to_use')->nullable();
            $t->text('ingredients')->nullable();
            $t->text('gallery')->nullable();
            $t->text('variants')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('products', fn (Blueprint $t) => $t->dropColumn(['how_to_use', 'ingredients', 'gallery', 'variants']));
    }
};
