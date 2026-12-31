<?php

namespace Tests;

use App\Models\User;
use App\Support\Jwt;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** Buat user lalu kembalikan header Authorization: Bearer <JWT> untuk dipakai di request API. */
    protected function authHeaders(string $role = User::ROLE_ADMIN, array $attributes = []): array
    {
        $user = User::create($attributes + [
            'name'     => ucfirst($role) . ' Test',
            'email'    => $role . uniqid() . '@test.local',
            'password' => 'secret123',
            'role'     => $role,
        ]);

        return ['Authorization' => 'Bearer ' . Jwt::encode(['sub' => $user->id, 'role' => $user->role])];
    }
}
