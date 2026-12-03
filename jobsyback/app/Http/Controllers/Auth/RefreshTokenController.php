<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Services\AuthServices;
use App\Support\AuthCookies;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;

class RefreshTokenController extends Controller
{
    public function refresh(Request $request, AuthServices $authService)
    {
        // Cookie httpOnly en priorité (front), en-tête Bearer pour les autres clients
        $plainTextToken = $request->cookie(AuthCookies::REFRESH) ?: $request->bearerToken();

        if (! $plainTextToken) {
            return apiResponse(
                null,
                'Refresh token manquant',
                'error',
                401
            );
        }

        $refreshToken = PersonalAccessToken::findToken($plainTextToken);

        if (
            ! $refreshToken ||
            $refreshToken->type !== 'refresh' ||
            ($refreshToken->expires_at && $refreshToken->expires_at->isPast())
        ) {
            return apiResponse(
                null,
                'Refresh token expiré ou invalide',
                'error',
                401
            );
        }

        $user = $refreshToken->tokenable;

        // Rotation : le refresh token utilisé n'est plus valable que GRACE_SECONDS. Les autres appareils
        // et les access tokens encore valides ne sont pas touchés (ils expirent d'eux-mêmes en 30 minutes).
        $finDeGrace = now()->addSeconds(AuthCookies::GRACE_SECONDS);
        if (! $refreshToken->expires_at || $refreshToken->expires_at->gt($finDeGrace)) {
            $refreshToken->forceFill(['expires_at' => $finDeGrace])->save();
        }
        $user->tokens()->where('expires_at', '<', now())->delete();

        // Nouveau couple de tokens pour la même session ; un ancien token, d'avant les sessions, en ouvre une
        $session = str_starts_with($refreshToken->name, 'session:') ? $refreshToken->name : null;
        $tokens = $authService->issueTokens($user, $session);

        return apiResponse(
            null,
            'Token rafraîchi avec succès'
        )
            ->withCookie(AuthCookies::access($tokens['access']))
            ->withCookie(AuthCookies::refresh($tokens['refresh']));
    }
}
