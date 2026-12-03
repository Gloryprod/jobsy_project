<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * Révision du lot J3 : 5 questions qui remettent la vitalité à 100. Tentative 1 : payée en jetons ;
 * tentative 2 : reprise gratuite après un échec.
 */
class Revision extends Model
{
    public const EN_COURS = 'en_cours';
    public const REUSSIE = 'reussie';
    public const RATEE = 'ratee';

    protected $fillable = ['candidat_id', 'tentative', 'questions', 'statut', 'bonnes_reponses', 'terminee_at'];

    protected $casts = [
        'questions' => 'array',
        'tentative' => 'integer',
        'terminee_at' => 'datetime',
    ];

    public function candidat()
    {
        return $this->belongsTo(Candidat::class);
    }
}
