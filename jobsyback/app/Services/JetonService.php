<?php

namespace App\Services;

use App\Models\Candidat;
use App\Models\MouvementJeton;
use InvalidArgumentException;

/**
 * Jetons d'un candidat (lot J1). Le solde est la somme du journal `mouvements_jetons` ;
 * les gains suivent le barème de config/jetons.php.
 */
class JetonService
{
    /**
     * Crédite un gain du barème, une seule fois par référence : un appel rejoué est sans effet.
     * Références : bienvenue:{candidat}, mission_offer:{offre}, enrollment:{inscription}
     * (les mêmes que la migration de rattrapage).
     */
    public function crediter(int $candidatId, string $motif, string $reference): void
    {
        $montant = config("jetons.gains.{$motif}");
        if ($montant === null) {
            throw new InvalidArgumentException("Gain de jetons inconnu : {$motif}");
        }
        if ($montant <= 0) {
            return;
        }

        MouvementJeton::insertOrIgnore([
            'candidat_id' => $candidatId,
            'montant' => $montant,
            'motif' => $motif,
            'reference' => $reference,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Crédite un pack acheté (lot J2), une seule fois par transaction KkiaPay (référence kkiapay:{transaction}).
     */
    public function crediterAchat(int $candidatId, int $jetons, string $reference): void
    {
        MouvementJeton::insertOrIgnore([
            'candidat_id' => $candidatId,
            'montant' => $jetons,
            'motif' => 'achat',
            'reference' => $reference,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    }

    /**
     * Dépense des jetons (révision, lot J3). Faux si le solde ne suffit pas, et rien n'est débité.
     * À appeler dans une transaction : le verrou sur le candidat empêche deux dépenses simultanées du même solde.
     */
    public function debiter(int $candidatId, int $montant, string $motif, string $reference): bool
    {
        Candidat::whereKey($candidatId)->lockForUpdate()->first();

        if ($this->solde($candidatId) < $montant) {
            return false;
        }

        MouvementJeton::create([
            'candidat_id' => $candidatId,
            'montant' => -$montant,
            'motif' => $motif,
            'reference' => $reference,
        ]);

        return true;
    }

    public function solde(int $candidatId): int
    {
        return (int) MouvementJeton::where('candidat_id', $candidatId)->sum('montant');
    }
}
