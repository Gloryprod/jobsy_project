<?php

use App\Http\Middleware\RoleMiddleware;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Middleware\HandleCors;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {

        // En production, une requête traverse deux relais avant l'API : Cloudflare, puis le proxy de Render.
        // On fait confiance au proxy qui appelle l'API (REMOTE_ADDR), aux réseaux privés et aux adresses publiées par
        // Cloudflare : l'adresse du visiteur est la première qui n'en fait pas partie, en partant de la fin de
        // X-Forwarded-For (une adresse ajoutée par le visiteur, plus à gauche, ne compte pas). Avec le seul proxy de
        // Render, l'API voyait l'adresse du relais Cloudflare : les limites par IP étaient partagées entre visiteurs
        // (constaté le 04/12/2026). X-Forwarded-Host est ignoré : le domaine des liens vient toujours de l'en-tête Host.
        // shortcut: adresses de Cloudflare recopiées le 04/12/2026 de https://www.cloudflare.com/ips, à rafraîchir s'il en publie d'autres.
        // D43 : derrière Vercel, l'adresse du visiteur vient de x-real-ip quand l'en-tête secret correspond
        $middleware->prepend(\App\Http\Middleware\RelaisVercel::class);

        $middleware->trustProxies(
            at: [
                'REMOTE_ADDR', 'PRIVATE_SUBNETS',
                '173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18',
                '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17',
                '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
                '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32',
                '2a06:98c0::/29', '2c0f:f248::/32',
            ],
            headers: \Illuminate\Http\Request::HEADER_X_FORWARDED_FOR
                | \Illuminate\Http\Request::HEADER_X_FORWARDED_PORT
                | \Illuminate\Http\Request::HEADER_X_FORWARDED_PROTO,
        );

        $middleware->priority([
            \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        ]);
        $middleware->append(\Illuminate\Http\Middleware\HandleCors::class);
        // Authentification par cookie httpOnly : le token du cookie devient l'en-tête Authorization
        $middleware->api(prepend: [
            \App\Http\Middleware\CookieFilter::class,
        ]);
        // Tokens opaques déjà aléatoires : pas de chiffrement Laravel (sinon illisibles hors du groupe web)
        $middleware->encryptCookies(except: [
            \App\Support\AuthCookies::ACCESS,
            \App\Support\AuthCookies::REFRESH,
        ]);
        $middleware->alias([
            'role' => RoleMiddleware::class,
            'access.token' => \App\Http\Middleware\EnsureAccessTokenIsValid::class,
        ]);
        $middleware->statefulApi();
        // Limite générale de toutes les routes /api (limiteur « api » défini dans AppServiceProvider)
        $middleware->throttleApi();
        $middleware->validateCsrfTokens(except: [
            'api/webhooks/kkiapay',
            'api/webhooks/kkiapay/payouts',
            'api/webhooks/kkiapay/deposits',
        ]);

    })
    ->withExceptions(function (Exceptions $exceptions): void {
        // Toute erreur sur l'API est rendue en JSON (jamais une page HTML), même sans en-tête Accept.
        // Avec APP_DEBUG=false (obligatoire en production), le message interne et la trace ne sont pas exposés.
        $exceptions->shouldRenderJsonWhen(
            fn (\Illuminate\Http\Request $request) => $request->is('api/*') || $request->expectsJson()
        );
    })
    ->create();
