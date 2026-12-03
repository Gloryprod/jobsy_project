<?php

namespace App\Http\Controllers\Candidat;

use App\Http\Controllers\Controller;
use App\Models\PaymentIntent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AchatJetonController extends Controller
{
    /**
     * Prépare l'achat d'un pack de jetons (lot J2) : une intention de paiement pour le widget KkiaPay.
     * Les jetons ne sont crédités qu'au webhook, après vérification du paiement auprès de KkiaPay.
     * Fermé tant que JETONS_ACHAT_ACTIF n'est pas activé. Route : POST /api/candidat/jetons/achats
     */
    public function store(Request $request): JsonResponse
    {
        if (!config('jetons.achat.actif')) {
            return apiResponse(null, "L'achat de jetons ouvrira bientôt.", 'error', 403);
        }

        $candidat = $request->user()->candidat;
        if (!$candidat) {
            return apiResponse(null, 'Profil candidat introuvable.', 'error', 404);
        }

        $packs = config('jetons.achat.packs');
        $cle = $request->validate(['pack' => ['required', 'string', Rule::in(array_keys($packs))]])['pack'];

        // Prix et nombre de jetons figés dans l'intention : un changement de barème ne touche pas un paiement en cours
        $intent = PaymentIntent::create([
            'candidat_id' => $candidat->id,
            'purpose' => PaymentIntent::PURPOSE_JETONS,
            'pack' => $cle,
            'jetons' => $packs[$cle]['jetons'],
            'amount' => $packs[$cle]['prix'],
        ]);

        return apiResponse([
            'intent' => $intent->uuid,
            'pack' => $cle,
            'jetons' => $intent->jetons,
            'amount' => $intent->amount,
            'public_key' => config('services.kkiapay.public_key'),
            'sandbox' => (bool) config('services.kkiapay.sandbox'),
        ], 'Achat de jetons initialisé');
    }
}
