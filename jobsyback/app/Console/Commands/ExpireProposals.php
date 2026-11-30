<?php

namespace App\Console\Commands;

use App\Models\MissionProposal;
use Illuminate\Console\Command;

class ExpireProposals extends Command
{
    protected $signature = 'app:expire-proposals';

    protected $description = 'Passe au statut « expired » les invitations restées sans réponse plus de 7 jours';

    /**
     * Planifiée toutes les heures (routes/console.php). Les listes et les réponses le vérifient aussi au moment de la demande :
     * la tâche garde seulement la base à jour pour tout le reste (suggestions, statistiques).
     */
    public function handle(): int
    {
        $nombre = MissionProposal::aExpirer()->update(['status' => 'expired']);
        $this->info("{$nombre} invitation(s) expirée(s).");

        return self::SUCCESS;
    }
}
