<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;

class MissionProposal extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'mission_id',
        'candidat_id',
        'entreprise_id',
        'subject',
        'message',
        'status',
        'sent_at',
        'responded_at',
    ];

    protected $casts = [
        'sent_at' => 'datetime',
        'responded_at' => 'datetime',
    ];

    /** Une invitation sans réponse expire au bout de 7 jours (décision du 30/11/2026, constat du lot 2c). */
    public const DUREE_VALIDITE_JOURS = 7;

    /** Invitations encore « en attente » mais envoyées il y a plus de 7 jours : à passer au statut « expired ». */
    public function scopeAExpirer($query)
    {
        $limite = now()->subDays(self::DUREE_VALIDITE_JOURS);

        return $query->where('status', 'pending')->where(fn ($q) => $q->where('sent_at', '<=', $limite)
            ->orWhere(fn ($q) => $q->whereNull('sent_at')->where('created_at', '<=', $limite)));
    }

    /** Date de fin de validité : 7 jours après l'envoi. */
    public function expireLe(): ?\Illuminate\Support\Carbon
    {
        return ($this->sent_at ?? $this->created_at)?->copy()->addDays(self::DUREE_VALIDITE_JOURS);
    }

    /** Expirée, même si la tâche planifiée n'est pas encore passée. */
    public function estExpiree(): bool
    {
        return $this->status === 'expired' || ($this->status === 'pending' && $this->expireLe()?->lte(now()));
    }

    public function mission()
    {
        return $this->belongsTo(Mission::class);
    }

    public function candidat()
    {
        return $this->belongsTo(Candidat::class);
    }

    public function entreprise()
    {
        return $this->belongsTo(Entreprise::class);
    }

    /**
     * Relation vers la candidature du candidat pour la MÊME mission avec source 'invited'
     */
    public function application()
    {
        return $this->hasOne(Application::class, 'candidat_id', 'candidat_id')
                    // ->where('mission_id', $this->mission_id)
                    ->where('source', 'invited');
    }
}
