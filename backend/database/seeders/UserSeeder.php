<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Akun demo (hanya untuk pengembangan lokal). Password di-hash otomatis oleh cast "hashed".
        $this->make('Administrator', 'admin@veloura.com', 'admin123', User::ROLE_ADMIN, '081200000000', 60);

        foreach ([['Sarah', 'sarah@mail.com', 40], ['Amanda', 'amanda@mail.com', 35], ['Jessica', 'jessica@mail.com', 12], ['Putri', 'putri@mail.com', 3]] as $i => [$name, $email, $daysAgo]) {
            $this->make($name, $email, 'password123', User::ROLE_CUSTOMER, '08130000000' . $i, $daysAgo);
        }
    }

    private function make(string $name, string $email, string $password, string $role, string $phone, int $daysAgo): void
    {
        $user = User::updateOrCreate(
            ['email' => $email],
            ['name' => $name, 'password' => $password, 'role' => $role, 'phone' => $phone, 'active' => true]
        );

        $user->forceFill(['created_at' => now()->subDays($daysAgo)])->save();
    }
}
