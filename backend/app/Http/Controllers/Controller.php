<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;

/**
 * Controller dasar. Semua respons API Veloura memakai bentuk yang sama:
 *   sukses : { "message": "...", "data": ... }
 *   gagal  : { "message": "...", "errors": { field: [pesan] } }   (422)
 */
abstract class Controller
{
    protected function ok(mixed $data = null, ?string $message = null, int $status = 200): JsonResponse
    {
        return response()->json(array_filter([
            'message' => $message,
            'data'    => $data,
        ], fn ($v, $k) => $k === 'data' || $v !== null, ARRAY_FILTER_USE_BOTH), $status);
    }

    protected function fail(string $message, int $status, array $errors = []): JsonResponse
    {
        return response()->json(
            $errors ? ['message' => $message, 'errors' => $errors] : ['message' => $message],
            $status
        );
    }

    protected function notFound(string $what): JsonResponse
    {
        return $this->fail("$what tidak ditemukan.", 404);
    }
}
