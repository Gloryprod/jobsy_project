<?php

namespace Tests\Feature;

use App\Models\{Application, Candidat, Entreprise, Mission, MissionProposal};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

/**
 * Constat du lot 2c : une invitation sans réponse restait « en attente » pour toujours.
 * Elle expire au bout de 7 jours : la tâche planifiée la marque, et les réponses comme les listes le vérifient d'elles-mêmes.
 */
class InvitationsExpirationTest extends TestCase
{
    use RefreshDatabase;

    private Entreprise $entreprise;
    private Mission $mission;
    private Candidat $candidat;

    protected function setUp(): void
    {
        parent::setUp();

        Notification::fake();
        $this->entreprise = Entreprise::factory()->create();
        $this->mission = Mission::factory()->create(['entreprise_id' => $this->entreprise->id]);
        $this->candidat = Candidat::factory()->create();
    }

    private function invitation(int $joursDepuisEnvoi, string $statut = 'pending', ?Candidat $candidat = null): MissionProposal
    {
        return MissionProposal::create([
            'mission_id' => $this->mission->id, 'candidat_id' => ($candidat ?? $this->candidat)->id, 'entreprise_id' => $this->entreprise->id,
            'subject' => 'Une mission pour toi', 'message' => 'Ton profil correspond.', 'status' => $statut, 'sent_at' => now()->subDays($joursDepuisEnvoi),
        ]);
    }

    public function test_une_invitation_de_plus_de_7_jours_ne_s_accepte_plus(): void
    {
        $ancienne = $this->invitation(8);

        $this->withHeaders($this->bearerFor($this->candidat->user))
            ->postJson("/api/candidat/proposals/{$ancienne->id}/accept")
            ->assertStatus(410)
            ->assertJsonPath('message', 'Cette invitation a expiré : elle restait valable 7 jours sans réponse.');

        $this->assertSame('pending', $ancienne->fresh()->status);
        $this->assertSame(0, Application::count());
        Notification::assertNothingSent();
    }

    public function test_une_invitation_de_6_jours_s_accepte_encore(): void
    {
        $recente = $this->invitation(6);

        $this->withHeaders($this->bearerFor($this->candidat->user))
            ->postJson("/api/candidat/proposals/{$recente->id}/accept")
            ->assertOk();

        $this->assertSame('accepted', $recente->fresh()->status);
    }

    public function test_la_tache_planifiee_n_expire_que_les_invitations_en_attente_trop_anciennes(): void
    {
        $ancienne = $this->invitation(8);
        $recente = $this->invitation(6, 'pending', Candidat::factory()->create());
        $acceptee = $this->invitation(30, 'accepted', Candidat::factory()->create());
        $declinee = $this->invitation(30, 'declined', Candidat::factory()->create());

        $this->artisan('app:expire-proposals')->expectsOutput('1 invitation(s) expirée(s).')->assertSuccessful();

        $this->assertSame('expired', $ancienne->fresh()->status);
        $this->assertSame('pending', $recente->fresh()->status);
        $this->assertSame('accepted', $acceptee->fresh()->status);
        $this->assertSame('declined', $declinee->fresh()->status);
    }

    public function test_les_listes_montrent_l_invitation_expiree_sans_attendre_la_tache(): void
    {
        $ancienne = $this->invitation(8);
        $recente = $this->invitation(2, 'pending', $autre = Candidat::factory()->create());

        $this->withHeaders($this->bearerFor($this->candidat->user))->getJson('/api/candidat/proposals')
            ->assertOk()->assertJsonPath('data.0.status', 'expired');

        $this->withHeaders($this->bearerFor($autre->user))->getJson('/api/candidat/proposals')
            ->assertOk()->assertJsonPath('data.0.status', 'pending')
            ->assertJsonPath('data.0.expires_at', $recente->sent_at->copy()->addDays(7)->toIso8601String());

        $statuts = $this->withHeaders($this->bearerFor($this->entreprise->user))->getJson("/api/missions/{$this->mission->id}/proposals")
            ->assertOk()->json('data.*.status');
        $this->assertEqualsCanonicalizing(['expired', 'pending'], $statuts);
        $this->assertSame('expired', $ancienne->fresh()->status);
    }

    public function test_le_lien_de_l_e_mail_annonce_l_expiration(): void
    {
        $ancienne = $this->invitation(8);

        $this->get(URL::signedRoute('proposals.accept', ['proposal' => $ancienne->id]))
            ->assertOk()->assertSee('Proposition expirée')->assertDontSee('Oui, j&#039;accepte', false);
        $this->post(URL::signedRoute('proposals.accept.store', ['proposal' => $ancienne->id]))
            ->assertOk()->assertSee('Proposition expirée');

        $this->assertSame('pending', $ancienne->fresh()->status);
        $this->assertSame(0, Application::count());
    }
}
