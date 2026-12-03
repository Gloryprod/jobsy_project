<?php

namespace Tests\Feature;

use App\Jobs\AnalyzeCVJob;
use App\Models\Candidat;
use App\Models\Course;
use App\Models\CvDatas;
use App\Models\Enrollment;
use App\Models\Entreprise;
use App\Models\Mission;
use App\Models\MouvementJeton;
use App\Services\Cv\CVParserService;
use App\Services\JetonService;
use App\Support\FichiersPrives;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use Tests\TestCase;

/**
 * Lot J1 : les jetons se gagnent par l'activité réelle (barème de config/jetons.php),
 * une seule fois par gain, et le candidat voit son solde et son journal.
 */
class JetonsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
        Mail::fake();
    }

    private function solde(Candidat $candidat): int
    {
        return app(JetonService::class)->solde($candidat->id);
    }

    private function formation(Candidat $candidat): Enrollment
    {
        $formation = Course::create([
            'title' => 'Savoir-être en entreprise',
            'description' => 'Formation de test.',
            'validation_mode' => 'A',
            'reward_xp' => 100,
            'is_active' => true,
        ]);

        return Enrollment::create([
            'candidat_id' => $candidat->id,
            'course_id' => $formation->id,
            'status' => 'evaluation_ready',
            'progress_percentage' => 100,
        ]);
    }

    public function test_un_gain_n_est_credite_qu_une_fois(): void
    {
        $candidat = Candidat::factory()->create();
        $jetons = app(JetonService::class);

        $jetons->crediter($candidat->id, 'mission_validee', 'mission_offer:1');
        $jetons->crediter($candidat->id, 'mission_validee', 'mission_offer:1');
        $jetons->crediter($candidat->id, 'formation_terminee', 'enrollment:1');

        $this->assertSame(15, $this->solde($candidat));
        $this->assertSame(2, MouvementJeton::where('candidat_id', $candidat->id)->count());
    }

    public function test_un_gain_inconnu_est_refuse_et_un_gain_a_zero_ne_credite_rien(): void
    {
        $candidat = Candidat::factory()->create();

        config(['jetons.gains.formation_terminee' => 0]);
        app(JetonService::class)->crediter($candidat->id, 'formation_terminee', 'enrollment:1');
        $this->assertSame(0, MouvementJeton::count());

        $this->expectException(InvalidArgumentException::class);
        app(JetonService::class)->crediter($candidat->id, 'connexion', 'connexion:1');
    }

    public function test_la_validation_d_une_mission_rapporte_10_jetons(): void
    {
        $entreprise = Entreprise::factory()->create();
        $mission = Mission::factory()->create(['entreprise_id' => $entreprise->id, 'reward' => 15000]);
        $candidat = Candidat::factory()->create();
        $offer = $this->makeOffer($mission, $candidat);
        $this->walletFor($entreprise, balance: 50000);
        $headers = $this->bearerFor($entreprise->user);

        $this->withHeaders($headers)->postJson('/api/entreprise/payments/lock_funds', ['offerId' => $offer->id])->assertOk();
        $offer->update(['status' => 'work_finished']);
        $this->withHeaders($headers)
            ->postJson("/api/mission-offers/{$offer->id}/update-status", ['status' => 'validated', 'rating' => 5])
            ->assertOk();

        $this->assertSame(10, $this->solde($candidat));
        $this->assertDatabaseHas('mouvements_jetons', [
            'candidat_id' => $candidat->id, 'motif' => 'mission_validee', 'reference' => "mission_offer:{$offer->id}",
        ]);
    }

    public function test_la_certification_d_une_formation_rapporte_5_jetons_une_seule_fois(): void
    {
        $candidat = Candidat::factory()->create();
        $inscription = $this->formation($candidat);

        $inscription->updateLearnerGlobalScore(true);
        $inscription->fresh()->updateLearnerGlobalScore(true);

        $this->assertSame(5, $this->solde($candidat));
    }

    public function test_l_echec_d_une_formation_ne_rapporte_rien(): void
    {
        $candidat = Candidat::factory()->create();

        $this->formation($candidat)->updateLearnerGlobalScore(false);

        $this->assertSame(0, $this->solde($candidat));
    }

    public function test_l_analyse_du_cv_donne_le_bonus_de_bienvenue_une_seule_fois(): void
    {
        Storage::fake(FichiersPrives::DISQUE);
        Storage::disk(FichiersPrives::DISQUE)->put('cvs/cv.pdf', Pdf::loadHTML(
            '<p>' . str_repeat('Développeuse web à Cotonou, trois ans d\'expérience en PHP et en JavaScript. ', 4) . '</p>'
        )->output());
        $this->mock(CVParserService::class, fn ($mock) => $mock->shouldReceive('parse')->andReturn(['Name' => 'Test', 'Skills' => []]));
        $candidat = Candidat::factory()->create();

        (new AnalyzeCVJob('cvs/cv.pdf', $candidat->id))->handle(app(CVParserService::class));
        (new AnalyzeCVJob('cvs/cv.pdf', $candidat->id))->handle(app(CVParserService::class));

        $this->assertSame(10, $this->solde($candidat));
        $this->assertDatabaseHas('mouvements_jetons', ['candidat_id' => $candidat->id, 'motif' => 'bienvenue']);
    }

    public function test_le_rattrapage_credite_les_gains_passes_sans_doublon(): void
    {
        $avecCv = Candidat::factory()->create();
        CvDatas::create(['candidat_id' => $avecCv->id, 'skills' => [], 'education' => []]);

        $avecMission = Candidat::factory()->create();
        $mission = Mission::factory()->create(['entreprise_id' => Entreprise::factory()->create()->id]);
        $offre = $this->makeOffer($mission, $avecMission, ['status' => 'validated']);

        $certifie = Candidat::factory()->create();
        $inscription = $this->formation($certifie);
        $inscription->update(['status' => 'certified', 'certified_at' => now()->subMonth()]);

        $sansRien = Candidat::factory()->create();

        $rattrapage = require database_path('migrations/2026_12_03_100100_rattraper_jetons.php');
        $rattrapage->up();
        $rattrapage->up();
        // Un gain déjà rattrapé n'est pas recrédité en direct
        app(JetonService::class)->crediter($avecMission->id, 'mission_validee', "mission_offer:{$offre->id}");

        $this->assertSame(10, $this->solde($avecCv));
        $this->assertSame(10, $this->solde($avecMission));
        $this->assertSame(5, $this->solde($certifie));
        $this->assertSame(0, $this->solde($sansRien));
        $this->assertSame(3, MouvementJeton::count());
    }

    public function test_le_candidat_voit_son_solde_et_seulement_ses_mouvements(): void
    {
        $candidat = Candidat::factory()->create();
        $autre = Candidat::factory()->create();
        $jetons = app(JetonService::class);
        $jetons->crediter($candidat->id, 'bienvenue', "bienvenue:{$candidat->id}");
        $jetons->crediter($candidat->id, 'formation_terminee', 'enrollment:7');
        $jetons->crediter($autre->id, 'bienvenue', "bienvenue:{$autre->id}");

        $reponse = $this->withHeaders($this->bearerFor($candidat->user))->getJson('/api/candidat/jetons')->assertOk();

        $reponse->assertJsonPath('data.solde', 15);
        $this->assertCount(2, $reponse->json('data.mouvements'));
        $this->assertEqualsCanonicalizing(['bienvenue', 'formation_terminee'], array_column($reponse->json('data.mouvements'), 'motif'));
    }

    public function test_le_journal_est_reserve_aux_candidats_connectes(): void
    {
        $this->getJson('/api/candidat/jetons')->assertUnauthorized();

        $entreprise = Entreprise::factory()->create();
        $this->withHeaders($this->bearerFor($entreprise->user))->getJson('/api/candidat/jetons')->assertForbidden();
    }
}
