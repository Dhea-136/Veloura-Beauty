<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('addresses', function (Blueprint $t) {
            $t->string('detail', 150)->nullable();
            $t->string('label', 10)->default('Rumah');
        });
    }

    public function down(): void
    {
        Schema::table('addresses', fn (Blueprint $t) => $t->dropColumn(['detail', 'label']));
    }
};
