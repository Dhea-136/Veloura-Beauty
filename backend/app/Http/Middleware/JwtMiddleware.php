<?php

namespace App\Http\Middleware;

use App\Models\RevokedToken;
use App\Models\User;
use App\Support\Jwt;
use Closure;
use Illuminate\Http\Request;
use InvalidArgumentException;
use Symfony\Component\HttpFoundation\Response;

/**
 * JWT Middleware (alias: "jwt")
 *   Tanpa token        -> 401 "Unauthenticated."
 *   Token tidak sah    -> 401 "Token is invalid." / "Token has expired."
 *   Token sudah logout -> 401
 *   Token valid        -> request diteruskan ke Controller
 */
class JwtMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        $token = $request->bearerToken();   // dari header "Authorization: Bearer <token>"

        if (! $token) {
            return response()->json(['message' => 'Unauthenticated. Silakan login.'], 401);
        }

        try {
            $claims = Jwt::decode($token);
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 401);
        }

        if (RevokedToken::isRevoked((string) ($claims['jti'] ?? ''))) {
            return response()->json(['message' => 'Token has been revoked.'], 401);
        }

        $user = User::find($claims['sub'] ?? 0);

        if (! $user || ! $user->active) {
            return response()->json(['message' => 'Akun tidak ditemukan atau nonaktif.'], 401);
        }

        // Jadikan user ini sebagai user yang sedang login pada request
        $request->setUserResolver(fn () => $user);
        $request->attributes->set('jwt_claims', $claims);

        return $next($request);
    }
}
