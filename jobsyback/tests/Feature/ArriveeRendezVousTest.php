<?php

namespace Tests\Feature;

use App\Models\{Candidat, Mission};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

/**
 * Constat du lot 2c : le candidat pouvait signaler son arrivée plusieurs jours avant le rendez-vous.
 * L'arrivée se signale à partir du jour du rendez-vous, compté à l'heure du Bénin.
 */
class ArriveeRendezVousTest extends TestCase
{
    use RefreshDatabase;

    private function signaler(string $jourDuRendezVous): array
    {
        $candidat = Candidat::factory()->create();
        $offre = $this->makeOffer(Mission::factory()->create(), $candidat, ['start_date' => $jourDuRendezVous, 'accepted_at' => now()]);

        $reponse = $this->withHeaders($this->bearerFor($candidat->user))
            ->postJson("/api/mission-offers/{$offre->id}/update-status", ['status' => 'service_started']);

        return [$reponse, $offre->fresh()];
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    public function test_avant_le_jour_du_rendez_vous_l_arrivee_est_refusee(): void
    {
        Carbon::setTestNow('2026-12-01 10:00:00');

        [$reponse, $offre] = $this->signaler('2026-12-03');

        $reponse->assertStatus(422)->assertJsonPath('message', 'Tu pourras signaler ton arrivée le jour du rendez-vous, jeudi 3 décembre.');
        $this->assertSame('accepted', $offre->status);
        $this->assertNull($offre->notified_presence_at);
    }

    public function test_le_jour_du_rendez_vous_l_arrivee_est_enregistree(): void
    {
        Carbon::setTestNow('2026-12-03 07:45:00');

        [$reponse, $offre] = $this->signaler('2026-12-03');

        $reponse->assertOk();
        $this->assertSame('service_started', $offre->status);
        $this->assertNotNull($offre->notified_presence_at);
    }

    public function test_le_jour_se_compte_a_l_heure_du_benin(): void
    {
        // 23 h 30 UTC le 2 décembre = 0 h 30 le 3 décembre à Cotonou
        Carbon::setTestNow('2026-12-02 23:30:00');

        [$reponse, $offre] = $this->signaler('2026-12-03');

        $reponse->assertOk();
        $this->assertSame('service_started', $offre->status);
    }

    public function test_apres_le_jour_du_rendez_vous_l_arrivee_reste_possible(): void
    {
        // Sinon l'entreprise ne pourrait jamais démarrer la mission (elle attend l'arrivée signalée)
        Carbon::setTestNow('2026-12-05 09:00:00');

        [$reponse, $offre] = $this->signaler('2026-12-03');

        $reponse->assertOk();
        $this->assertSame('service_started', $offre->status);
    }
}
