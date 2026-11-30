<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Entreprise;
use App\Models\MissionOffers;
use App\Notifications\CandidateReminderNotification;
use Illuminate\Http\Request;

class CompanyController extends Controller
{
    public function index(Request $request){
        $entreprises = Entreprise::with('user', 'contact_entreprise')->get();
        return apiResponse(
            $entreprises,
            'Entreprises récupérées avec succès',
            'success',
            200
        );
    }

    public function getMissionsEntreprise($id) {
        $entreprise = Entreprise::with([
            'missions.applications.mission_offers', // Charge l'offre liée à la candidature
            'missions.applications.candidat.user'  // Descend de candidature -> candidat -> user
        ])->find($id);

        if (!$entreprise) {
            return apiResponse(null, 'Entreprise non trouvée', 'error', 404);
        }

        return apiResponse($entreprise->missions, 'Missions de l\'entreprise récupérées avec succès', 'success', 200);
    }

    /**
     * « Relancer manuellement » (suivi des offres d'une mission) : le candidat reçoit de nouveau le rappel de l'offre,
     * par e-mail et dans l'application. Seulement pour une offre encore sans réponse et dans son délai.
     * La relance automatique (app:remind-pending-candidates) n'est pas touchée : elle part quand même avant l'échéance.
     */
    public function relancerOffre(MissionOffers $offer)
    {
        if ($offer->accepted_at || $offer->declined_at) {
            return apiResponse(null, 'Le candidat a déjà répondu à cette offre.', 'error', 409);
        }

        if (!$offer->expires_at || $offer->expires_at->isPast()) {
            return apiResponse(null, 'Le délai de réponse de cette offre est dépassé : une relance ne servirait plus.', 'error', 410);
        }

        $offer->loadMissing('application.mission', 'application.candidat.user');
        $candidat = $offer->application?->candidat?->user;
        if (!$candidat) {
            return apiResponse(null, 'Candidat introuvable.', 'error', 404);
        }

        $candidat->notify(new CandidateReminderNotification($offer));

        return apiResponse(null, 'Rappel envoyé au candidat.', 'success', 200);
    }
}
