<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * D43 : quand l'API est servie sous le domaine du front, chaque requête passe aussi par Vercel, dont les adresses
 * ne sont pas publiées. Vercel ajoute à chaque requête relayée un en-tête secret (jobsyfront/vercel.json, variable
 * RELAIS_SECRET) et met lui-même l'adresse du visiteur dans x-real-ip. Si le secret correspond, cette adresse devient
 * celle du visiteur ; sinon (appel direct à Render, secret absent ou faux), rien ne change.
 */
class RelaisVercel
{
    public function handle(Request $request, Closure $next): Response
    {
        $secret = (string) config('services.relais_vercel.secret');
        $adresse = (string) $request->headers->get('x-real-ip');

        if ($secret !== ''
            && hash_equals($secret, (string) $request->headers->get('x-jobsy-relais'))
            && filter_var($adresse, FILTER_VALIDATE_IP)) {
            // Seule adresse retenue : celle que Vercel a vue ; TrustProxies fait confiance au proxy qui appelle l'API
            $request->headers->set('X-Forwarded-For', $adresse);
        }

        // Le secret ne va pas plus loin que ce contrôle
        $request->headers->remove('x-jobsy-relais');

        return $next($request);
    }
}
