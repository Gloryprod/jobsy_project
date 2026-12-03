<?php

namespace App\Http\Controllers\Candidat;

use App\Http\Controllers\Controller;
use App\Models\MouvementJeton;
use App\Services\JetonService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JetonController extends Controller
{
    /**
     * Solde et 50 derniers mouvements de jetons du candidat connecté (lot J1).
     * Route : GET /api/candidat/jetons
     */
    public function index(Request $request, JetonService $jetons): JsonResponse
    {
        $candidat = $request->user()->candidat;
        if (!$candidat) {
            return apiResponse(null, 'Profil candidat introuvable.', 'error', 404);
        }

        $mouvements = MouvementJeton::where('candidat_id', $candidat->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(50)
            ->get(['id', 'montant', 'motif', 'created_at']);

        return apiResponse(
            [
                'solde' => $jetons->solde($candidat->id),
                'mouvements' => $mouvements,
                // Packs à l'achat (lot J2) : affichés seulement quand l'achat est ouvert
                'achat' => [
                    'actif' => (bool) config('jetons.achat.actif'),
                    'packs' => collect(config('jetons.achat.packs'))
                        ->map(fn (array $pack, string $cle) => ['pack' => $cle] + $pack)
                        ->values(),
                ],
            ],
            'Jetons du candidat',
            'success',
            200
        );
    }
}
