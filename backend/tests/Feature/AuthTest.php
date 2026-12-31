<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(array $extra = []): User
    {
        return User::create($extra + ['name' => 'Sarah', 'email' => 'sarah@mail.com', 'password' => 'password123', 'role' => 'customer']);
    }

    public function test_login_berhasil_mengembalikan_jwt_dan_data_user(): void
    {
        $this->makeUser();

        $res = $this->postJson('/api/auth/login', ['email' => 'sarah@mail.com', 'password' => 'password123'])
            ->assertOk()
            ->assertJsonPath('data.user.email', 'sarah@mail.com')
            ->assertJsonPath('data.user.role', 'customer')
            ->assertJsonMissingPath('data.user.password');

        $this->assertCount(3, explode('.', $res->json('data.token')));   // header.payload.signature
    }

    public function test_login_salah_401_dan_input_kosong_422(): void
    {
        $this->makeUser();

        $this->postJson('/api/auth/login', ['email' => 'sarah@mail.com', 'password' => 'salah'])
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Email atau password salah.');

        $this->postJson('/api/auth/login', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_akun_nonaktif_tidak_bisa_login(): void
    {
        $this->makeUser(['active' => false]);

        $this->postJson('/api/auth/login', ['email' => 'sarah@mail.com', 'password' => 'password123'])
            ->assertForbidden();
    }

    public function test_register_membuat_customer_dan_email_tidak_boleh_dobel(): void
    {
        $this->postJson('/api/auth/register', ['name' => 'Rina', 'email' => 'rina@mail.com', 'password' => 'abcdef'])
            ->assertCreated()
            ->assertJsonPath('data.user.role', 'customer');

        $this->postJson('/api/auth/register', ['name' => 'Rina 2', 'email' => 'rina@mail.com', 'password' => 'abcdef'])
            ->assertStatus(422)
            ->assertJsonPath('errors.email.0', 'Email sudah terdaftar.');
    }

    public function test_me_butuh_token_valid(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/auth/me', ['Authorization' => 'Bearer abc.def.ghi'])->assertUnauthorized();

        $this->getJson('/api/auth/me', $this->authHeaders('customer'))
            ->assertOk()
            ->assertJsonPath('data.role', 'customer');
    }

    public function test_logout_mencabut_token(): void
    {
        $this->makeUser();

        $token = $this->postJson('/api/auth/login', ['email' => 'sarah@mail.com', 'password' => 'password123'])->json('data.token');
        $h     = ['Authorization' => "Bearer $token"];

        $this->getJson('/api/auth/me', $h)->assertOk();
        $this->postJson('/api/auth/logout', [], $h)->assertOk();
        $this->getJson('/api/auth/me', $h)->assertUnauthorized();   // token yang sama sudah tidak berlaku
    }

    public function test_ganti_password(): void
    {
        $this->makeUser();
        $h = ['Authorization' => 'Bearer ' . $this->postJson('/api/auth/login', ['email' => 'sarah@mail.com', 'password' => 'password123'])->json('data.token')];

        $this->postJson('/api/auth/change-password', ['current_password' => 'salah', 'new_password' => 'barubaru'], $h)->assertStatus(422);
        $this->postJson('/api/auth/change-password', ['current_password' => 'password123', 'new_password' => 'barubaru'], $h)->assertOk();
        $this->postJson('/api/auth/login', ['email' => 'sarah@mail.com', 'password' => 'barubaru'])->assertOk();
    }
}