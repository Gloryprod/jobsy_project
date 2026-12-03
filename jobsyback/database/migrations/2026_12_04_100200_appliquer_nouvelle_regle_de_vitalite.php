<?php

use App\Services\VitaliteService;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Passage à la règle du lot J3 (décidé le 04/12/2026) : chaque vitalité est recalculée selon la seule dernière
 * activité, avec la nouvelle règle (aucune baisse avant le 15e jour). Les baisses de l'ancienne règle
 * (−15 après 48 heures, au chargement du profil) s'effacent.
 */
return new class extends Migration
{
    public function up(): void
    {
        $vitalite = app(VitaliteService::class);

        DB::table('candidats')->orderBy('id')->chunkById(500, function ($candidats) use ($vitalite) {
            foreach ($candidats as $candidat) {
                DB::table('candidats')->where('id', $candidat->id)
                    ->update(['vitality' => $vitalite->selonAbsence($candidat->last_activity_at)]);
            }
        });
    }

    public function down(): void
    {
        // Rien à défaire : les anciennes valeurs ne sont pas conservées.
    }
};
