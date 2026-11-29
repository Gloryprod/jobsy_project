<?php

namespace Tests\Feature;

use App\Models\{Candidat, Entreprise, Mission, User};
use App\Notifications\CandidateReminderNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * Constat du lot 8d : le bouton « Relancer manuellement » du suivi des offres (administration) ne faisait rien.
 * Il renvoie au candidat le rappel de l'offre, seulement tant qu'elle attend une réponse dans son délai.
 */
class AdminRelanceOffreTest extends TestCase
{
    use RefreshDatabase;

    private Candidat $candidat;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        $this->candidat = Candidat::factory()->create();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function relancer(array $offre, ?User $qui = null)
    {
        $o = $this->makeOffer(Mission::factory()->create(), $this->candidat, $offre);

        return $this->withHeaders($this->bearerFor($qui ?? User::factory()->create(['role' => 'ADMIN'])))
            ->postJson("/api/mission-offers/{$o->id}/remind");
    }

    public function test_l_admin_relance_une_offre_en_attente(): void
    {
        $this->relancer(['status' => null, 'expires_at' => now()->addDay()])
            ->assertOk()->assertJsonPath('message', 'Rappel envoyé au candidat.');

        Notification::assertSentTo($this->candidat->user, CandidateReminderNotification::class);
    }

    public function test_pas_de_relance_apres_une_reponse_ou_apres_le_delai(): void
    {
        $this->relancer(['status' => 'accepted', 'accepted_at' => now(), 'expires_at' => now()->addDay()])->assertStatus(409);
        $this->relancer(['status' => 'declined', 'declined_at' => now(), 'expires_at' => now()->addDay()])->assertStatus(409);
        $this->relancer(['status' => null, 'expires_at' => now()->subHour()])->assertStatus(410);

        Notification::assertNothingSent();
    }

    public function test_seul_un_admin_peut_relancer(): void
    {
        $entreprise = Entreprise::factory()->create();

        $this->relancer(['status' => null, 'expires_at' => now()->addDay()], $entreprise->user)->assertForbidden();
        $this->relancer(['status' => null, 'expires_at' => now()->addDay()], $this->candidat->user)->assertForbidden();

        Notification::assertNothingSent();
    }

    public function test_l_e_mail_donne_un_nombre_entier_d_heures(): void
    {
        Carbon::setTestNow('2026-12-01 08:00:00');
        $offre = $this->makeOffer(Mission::factory()->create(), $this->candidat, ['status' => null, 'expires_at' => now()->addMinutes(23 * 60 + 40)]);

        $mail = (new CandidateReminderNotification($offre->fresh('application.mission')))->toMail($this->candidat->user);

        $this->assertContains('Il ne vous reste que **23 heures** pour confirmer ou décliner l\'offre avant qu\'elle n\'expire.', $mail->introLines);
    }
}
