<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\RevokedToken;
use App\Models\User;
use App\Support\Jwt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

/**
 * Autentikasi JWT
 *
 * POST /api/auth/register         daftar customer baru           -> 201 + token
 * POST /api/auth/login            login                          -> 200 + token | 401 | 403 | 422
 * GET  /api/auth/me               profil user dari token         (Bearer)
 * POST /api/auth/logout           cabut token (blacklist jti)    (Bearer)
 * POST /api/auth/change-password  ganti password                 (Bearer)
 */
class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        // Samakan format email: "Sarah@Mail.com" dan "sarah@mail.com" adalah akun yang sama
        $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);

        $data = $request->validate([
            'name'     => ['required', 'string', 'max:100'],
            'email'    => ['required', 'email:rfc', 'regex:/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/', function ($attribute, $value, $fail) {
                if (User::whereRaw('LOWER(email) = ?', [$value])->exists()) {
                    $fail('Email sudah terdaftar.');
                }
            }],
            'password' => ['required', 'string', 'min:6'],
        ], [
            'required'     => ':attribute wajib diisi.',
            'email.email'  => 'Format email tidak valid.',
            'min'          => ':attribute minimal :min karakter.',
            'max'          => ':attribute maksimal :max karakter.',
        ], ['name' => 'Nama', 'email' => 'Email', 'password' => 'Password']);

        $user = User::create($data + ['role' => User::ROLE_CUSTOMER]);

        return $this->ok($this->issueToken($user), 'Registrasi berhasil.', 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email'    => ['required', 'email'],
            'password' => ['required', 'string'],
        ], [
            'required'    => ':attribute wajib diisi.',
            'email.email' => 'Format email tidak valid.',
        ], ['email' => 'Email', 'password' => 'Password']);

        $user = User::whereRaw('LOWER(email) = ?', [strtolower($data['email'])])->first();

        // Pesan sengaja sama untuk "user tidak ada" dan "password salah"
        // supaya penyerang tidak bisa menebak email mana yang terdaftar.
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            return $this->fail('Email atau password salah.', 401);
        }

        if (! $user->active) {
            return $this->fail('Akun dinonaktifkan.', 403);
        }

        return $this->ok($this->issueToken($user), 'Login berhasil.');
    }

    public function googleConfig(): JsonResponse
    {
        return $this->ok(['client_id' => config('services.google.client_id')]);
    }

    /** Masuk/daftar dengan Google. Token dari browser diperiksa dulu ke server Google. */
    public function google(Request $request): JsonResponse
    {
        $request->validate(['credential' => ['required', 'string']]);

        $res = \Illuminate\Support\Facades\Http::get('https://oauth2.googleapis.com/tokeninfo', [
            'id_token' => $request->input('credential'),
        ]);
        $clientId = config('services.google.client_id');

        if (! $res->ok() || ! $clientId || $res->json('aud') !== $clientId || $res->json('email_verified') !== 'true') {
            return $this->fail('Login Google gagal diverifikasi.', 401);
        }

        $email = strtolower($res->json('email'));
        $user = User::whereRaw('LOWER(email) = ?', [$email])->first()
            ?? User::create([
                'name' => $res->json('name') ?: strstr($email, '@', true),
                'email' => $email,
                'password' => \Illuminate\Support\Str::random(40),
                'role' => User::ROLE_CUSTOMER,
                'active' => true,
            ]);

        if ($user->role !== User::ROLE_CUSTOMER) {
            return $this->fail('Akun admin harus masuk dengan kata sandi.', 403);
        }
        if (! $user->active) {
            return $this->fail('Akun dinonaktifkan.', 403);
        }

        return $this->ok($this->issueToken($user), 'Login berhasil.');
    }

    public function me(Request $request): JsonResponse
    {
        return $this->ok($request->user()->toSafeArray());
    }

    public function updateProfile(Request $request): JsonResponse
    {
        // Hanya nama & telepon. Email sengaja tidak bisa diubah (identitas akun).
        $data = $request->validate([
            'name'  => ['required', 'string', 'max:100'],
            'phone' => ['nullable', 'string', 'max:30', 'regex:/^\+?[0-9\s-]{8,}$/'],
        ], [
            'email.regex' => 'Format email tidak valid. Contoh: nama@gmail.com',
            'email.email' => 'Format email tidak valid.',
            'required' => ':attribute wajib diisi.',
            'max'      => ':attribute maksimal :max karakter.',
            'regex'    => 'Format :attribute tidak valid.',
        ], ['name' => 'Nama', 'phone' => 'Nomor telepon']);

        $request->user()->update($data);

        return $this->ok($request->user()->toSafeArray(), 'Profil diperbarui.');
    }

    public function logout(Request $request): JsonResponse
    {
        $claims = $request->attributes->get('jwt_claims', []);

        RevokedToken::revoke((string) $claims['jti'], (int) $claims['exp']);

        return $this->ok(null, 'Logout berhasil.');
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'string'],
            'new_password'     => ['required', 'string', 'min:6'],
        ], [
            'required' => ':attribute wajib diisi.',
            'min'      => ':attribute minimal :min karakter.',
        ], ['current_password' => 'Password saat ini', 'new_password' => 'Password baru']);

        $user = $request->user();

        if (! Hash::check($data['current_password'], $user->password)) {
            return $this->fail('Data tidak valid.', 422, ['current_password' => ['Password saat ini salah.']]);
        }

        $user->update(['password' => $data['new_password']]); // di-hash otomatis oleh cast "hashed"

        return $this->ok(null, 'Password diperbarui.');
    }

    /** Buat JWT + bungkus bersama data user. */
    private function issueToken(User $user): array
    {
        $ttl = (int) config('jwt.ttl', 7200);

        return [
            'user'       => $user->toSafeArray(),
            'token'      => Jwt::encode(['sub' => $user->id, 'role' => $user->role], $ttl),
            'expires_in' => $ttl,
        ];
    }
}
