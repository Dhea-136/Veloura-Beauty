
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->text('address')->nullable();
            $t->decimal('lat', 10, 7)->nullable();
            $t->decimal('lng', 10, 7)->nullable();
        });

        Schema::table('orders', function (Blueprint $t) {
            $t->string('delivery_method', 10)->default('pickup');
            $t->text('shipping_address')->nullable();
            $t->unsignedInteger('shipping_fee')->default(0);
            $t->string('payment_status', 10)->default('unpaid');
            $t->string('payment_ref')->nullable();
            $t->text('qr_url')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $t) {
            $t->dropColumn([
                'delivery_method',
                'shipping_address',
                'shipping_fee',
                'payment_status',
                'payment_ref',
                'qr_url',
            ]);
        });

        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn([
                'address',
                'lat',
                'lng',
            ]);
        });
    }
};
