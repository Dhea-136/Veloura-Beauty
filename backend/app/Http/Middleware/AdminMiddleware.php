<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Alias "admin": hanya user ber-role admin yang boleh lewat (dipasang setelah "jwt"). */
class AdminMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->user()?->isAdmin()) {
            return response()->json(['message' => 'Forbidden. Hanya admin.'], 403);
        }

        return $next($request);
    }
}
