<?php

namespace App\Console\Commands;

use App\Models\Candidat;
use App\Services\VitaliteService;
use Illuminate\Console\Command;

/**
 * Tâche quotidienne du lot J3 (routes/console.php) : baisse la vitalité des candidats absents depuis plus de 14 jours.
 * Elle calcule la vitalité due à l'absence au lieu de retrancher 5 à chaque passage : rejouée, elle ne change rien.
 */
class AppliquerVitalite extends Command
{
    protected $signature = 'app:vitalite';

    protected $description = 'Baisse la vitalité des candidats absents depuis plus de 14 jours (−5 par jour, jamais sous 20)';

    public function handle(VitaliteService $vitalite): void
    {
        $regle = config('jetons.vitalite');
        $baisses = 0;

        Candidat::whereNotNull('last_activity_at')
            ->where('last_activity_at', '<', now()->subDays($regle['jours_sans_baisse']))
            ->where('vitality', '>', $regle['plancher'])
            ->chunkById(500, function ($candidats) use ($vitalite, &$baisses) {
                foreach ($candidats as $candidat) {
                    $due = $vitalite->selonAbsence($candidat->last_activity_at);
                    // Jamais de hausse ici : seule une révision réussie remonte la vitalité
                    if ($due < (int) $candidat->vitality) {
                        $candidat->update(['vitality' => $due]);
                        $baisses++;
                    }
                }
            });

        $this->info("Vitalité baissée pour {$baisses} candidat(s).");
    }
}
