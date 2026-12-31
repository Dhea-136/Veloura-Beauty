<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/** Bukti konfigurasi CORS: hanya origin frontend yang terdaftar yang boleh membaca respons API. */
class CorsTest extends TestCase
{
    use RefreshDatabase;

    public function test_origin_frontend_yang_diizinkan_menerima_header_cors(): void
    {
        $this->withHeaders(['Origin' => 'http://localhost:5501'])
            ->getJson('/api/products')
            ->assertOk()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5501');
    }

    public function test_preflight_options_dijawab_untuk_post_dengan_header_authorization(): void
    {
        $this->call('OPTIONS', '/api/products', [], [], [], [
            'HTTP_ORIGIN'                         => 'http://localhost:5501',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD'  => 'POST',
            'HTTP_ACCESS_CONTROL_REQUEST_HEADERS' => 'authorization,content-type',
        ])
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5501')
            ->assertHeader('Access-Control-Allow-Methods', 'POST');
    }

    public function test_origin_asing_tidak_mendapat_izin(): void
    {
        $response = $this->withHeaders(['Origin' => 'http://evil.example.com'])->getJson('/api/products');

        $response->assertOk();
        $this->assertFalse($response->headers->has('Access-Control-Allow-Origin'));
    }

    public function test_cors_bukan_autentikasi_endpoint_terlindungi_tetap_401(): void
    {
        $this->withHeaders(['Origin' => 'http://localhost:5501'])
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }
}
