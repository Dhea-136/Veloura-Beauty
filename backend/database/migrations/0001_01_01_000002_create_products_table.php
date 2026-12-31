<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->string('name');
            $table->string('subtitle')->nullable();
            $table->text('description');
            $table->unsignedInteger('price');
            $table->unsignedTinyInteger('discount')->default(0);
            $table->unsignedInteger('stock')->default(0);
            $table->decimal('rating', 2, 1)->default(4.8);
            $table->unsignedInteger('review_count')->default(0);
            $table->json('benefits')->nullable();

            // Kolom ini hanya menyimpan PATH gambar, bukan isi file-nya.
            //   images/skincare.jpg   -> gambar bawaan seeder (file ada di frontend/images)
            //   products/abc123.jpg   -> hasil upload (file fisik di storage/app/public/products)
            $table->string('image')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
