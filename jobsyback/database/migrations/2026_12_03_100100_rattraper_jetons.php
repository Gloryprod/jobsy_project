<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Rattrapage unique du lot J1 (décidé le 03/12/2026) : chaque candidat reçoit les jetons qu'il aurait gagnés
 * avant leur création (CV analysé, missions validées, formations certifiées), datés du gain d'origine.
 * Mêmes références que JetonService : rejouable, et rien n'est jamais crédité deux fois.
 */
return new class extends Migration
{
    public function up(): void
    {
        $lignes = [];
        $ajouter = function ($candidatId, string $motif, string $reference, $date) use (&$lignes) {
            $montant = (int) config("jetons.gains.{$motif}");
            if ($montant > 0) {
                $lignes[] = [
                    'candidat_id' => $candidatId,
                    'montant' => $montant,
                    'motif' => $motif,
                    'reference' => $reference,
                    'created_at' => $date ?? now(),
                    'updated_at' => now(),
                ];
            }
        };

        foreach (DB::table('cv_datas')->whereNotNull('candidat_id')->get(['candidat_id', 'created_at']) as $cv) {
            $ajouter($cv->candidat_id, 'bienvenue', "bienvenue:{$cv->candidat_id}", $cv->created_at);
        }

        $offres = DB::table('mission_offers')
            ->join('applications', 'applications.id', '=', 'mission_offers.application_id')
            ->where('mission_offers.status', 'validated')
            ->get(['mission_offers.id', 'applications.candidat_id', 'mission_offers.validated_at']);
        foreach ($offres as $offre) {
            $ajouter($offre->candidat_id, 'mission_validee', "mission_offer:{$offre->id}", $offre->validated_at);
        }

        foreach (DB::table('enrollments')->where('status', 'certified')->get(['id', 'candidat_id', 'certified_at']) as $inscription) {
            $ajouter($inscription->candidat_id, 'formation_terminee', "enrollment:{$inscription->id}", $inscription->certified_at);
        }

        foreach (array_chunk($lignes, 500) as $paquet) {
            DB::table('mouvements_jetons')->insertOrIgnore($paquet);
        }
    }

    public function down(): void
    {
        // Rien à défaire ici : la table et ses mouvements disparaissent avec la migration précédente.
    }
};
