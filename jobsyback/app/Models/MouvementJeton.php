<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Mouvement du journal des jetons d'un candidat (lot J1). Écrit par App\Services\JetonService.
 */
class MouvementJeton extends Model
{
    protected $table = 'mouvements_jetons';

    protected $fillable = ['candidat_id', 'montant', 'motif', 'reference'];

    protected $casts = ['montant' => 'integer'];

    public function candidat()
    {
        return $this->belongsTo(Candidat::class);
    }
}
