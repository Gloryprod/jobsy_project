<?php

namespace App\Services;

use App\Models\MissionOffers;
use Carbon\Carbon;

/**
 * Vitalité d'un candidat (décision D3, lot J3) : 100 jusqu'au 14e jour d'absence, puis −5 par jour, jamais sous 20.
 * Elle ne remonte que par une révision réussie, et ne bloque rien : elle sert à l'affichage et aux rappels.
 */
class VitaliteService
{
    /**
     * Vitalité que vaut une absence depuis cette dernière activité, en jours comptés à l'heure du Bénin.
     */
    public function selonAbsence(mixed $derniereActivite): int
    {
        if (!$derniereActivite) {
            return 100;
        }

        $regle = config('jetons.vitalite');
        $jours = (int) Carbon::parse($derniereActivite)->setTimezone(MissionOffers::FUSEAU)->startOfDay()
            ->diffInDays(now(MissionOffers::FUSEAU)->startOfDay());

        return max($regle['plancher'], 100 - $regle['baisse_par_jour'] * max(0, $jours - $regle['jours_sans_baisse']));
    }
}
