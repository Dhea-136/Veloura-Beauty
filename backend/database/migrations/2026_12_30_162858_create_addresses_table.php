<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('addresses', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name', 100);
            $t->string('phone', 30);
            $t->string('street', 200);
            $t->string('district', 100);
            $t->string('city', 100);
            $t->decimal('lat', 10, 7);
            $t->decimal('lng', 10, 7);
            $t->boolean('is_primary')->default(false);
        });

        // Pindahkan alamat lama agar tidak hilang
        foreach (DB::table('users')->whereNotNull('address')->whereNotNull('lat')->get() as $u) {
            DB::table('addresses')->insert([
                'user_id' => $u->id, 'name' => $u->name, 'phone' => $u->phone ?? '-',
                'street' => mb_substr($u->address, 0, 200), 'district' => '-', 'city' => '-',
                'lat' => $u->lat, 'lng' => $u->lng, 'is_primary' => true,
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('addresses');
    }
};
