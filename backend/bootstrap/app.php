<?php

use App\Http\Middleware\AdminMiddleware;
use App\Http\Middleware\JwtMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        // Nama pendek untuk middleware yang dipakai di routes/api.php
        $middleware->alias([
            'jwt'   => JwtMiddleware::class,
            'admin' => AdminMiddleware::class,
        ]);

        // CORS: Laravel sudah memasang HandleCors secara global. Aturannya ada di config/cors.php.
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Validasi gagal (422): "message" = pesan error pertama, "errors" = pesan per field.
        // Frontend menampilkan "errors" di bawah input yang bersangkutan.
        $exceptions->render(function (ValidationException $e, Request $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => $e->validator->errors()->first(),
                    'errors'  => $e->errors(),
                ], 422);
            }
        });

        // Error pada /api/* selalu berbentuk JSON (404, 429, 500, dst.)
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request, Throwable $e) => $request->is('api/*') || $request->expectsJson()
        );
    })->create();
