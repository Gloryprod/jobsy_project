<?php

namespace App\Http\Controllers\Candidat;

use App\Http\Controllers\Controller;
use App\Services\RankService;
use Illuminate\Http\Request;
use App\Models\CvDatas;
use App\Models\Rank;

class ProfileController extends Controller
{
    public function setProfileElements(Request $request, RankService $rankService){
        $candidat = $request->user()->candidat;

        if (!$candidat) {
            return apiResponse(null, 'Profil candidat introuvable.', 'error', 404);
        }

        // --- SÉRIE ET DERNIÈRE ACTIVITÉ À CHAQUE CHARGEMENT DU PROFIL ---
        // La vitalité ne change plus ici (lot J3) : la tâche quotidienne app:vitalite la baisse après 14 jours
        // d'absence, et seule une révision réussie la remonte.
        $now = \Carbon\Carbon::now();
        $lastActivity = $candidat->last_activity_at ? \Carbon\Carbon::parse($candidat->last_activity_at) : null;

        $streakCount = $candidat->streak_count ?? 1;

        if (!$lastActivity) {
            // Première activité enregistrée
            $streakCount = 1;
        } elseif ($lastActivity->isYesterday()) {
            // Activité hier -> On incrémente le streak d'un jour
            $streakCount += 1;
        } elseif ($lastActivity->isToday()) {
            // Déjà actif aujourd'hui, on ne change rien au streak
        } else {
            // Plus d'un jour sans activité : la série repart de 1
            $streakCount = 1;
        }

        $candidat->update([
            'streak_count' => $streakCount,
            'last_activity_at' => $now,
        ]);

        // Profil pas encore validé par un admin : le rang du diplôme attend la validation
        if (!$candidat->is_validate) {
            if (!$candidat->rank) {
                // Sans rang : celui que l'XP atteint (E au minimum). L'XP déjà gagnée n'est jamais remise à zéro.
                $rangDeDepart = $rankService->rankFromScore((int) $candidat->score) ?? Rank::where('rank', 'E')->first();

                if ($rangDeDepart) {
                    $candidat->update(['rank_id' => $rangDeDepart->id]);
                }
            }

            return apiResponse(
                $candidat->with('rank', 'skills')->find($candidat->id),
                'Profil mis à jour avec le rang',
                'success'
            );
        }

        // Profil validé : rang déduit du dernier diplôme du CV (uniquement à la hausse). Sans analyse de CV
        // (CV pas encore lu ou analyse en échec), le profil garde son rang au lieu de bloquer le tableau de bord.
        if (CvDatas::where('candidat_id', $candidat->id)->exists()) {
            $rankService->applyCvRank($candidat);
        }

        return apiResponse(
            $candidat->with('rank', 'skills')->find($candidat->id),
            'Profil mis à jour avec le rang ' ,
            'success'
        );
    }

}
