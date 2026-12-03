<?php

namespace Tests\Feature;

use App\Models\Candidat;
use App\Models\Course;
use App\Models\Enrollment;
use App\Models\Module;
use App\Models\MouvementJeton;
use App\Models\QuizQuestion;
use App\Models\Revision;
use App\Models\User;
use App\Services\JetonService;
use App\Services\VitaliteService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

/**
 * Lot J3 : la vitalité baisse dès le 15e jour d'absence (−5 par jour, plancher 20) et ne remonte que par une
 * révision de 5 questions payée 10 jetons, réussie dès 3 bonnes réponses ; une révision ratée se refait une fois gratis.
 */
class RevisionVitaliteTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Notification::fake();
    }

    /** Formation avec des questions dont la bonne réponse est toujours « Oui ». */
    private function formation(bool $deBase, int $questions): Course
    {
        $formation = Course::create([
            'title' => $deBase ? 'Savoir-être en entreprise' : 'Logistique',
            'description' => 'Formation de test.',
            'validation_mode' => 'A',
            'reward_xp' => 100,
            'is_active' => true,
            'formation_de_base' => $deBase,
        ]);
        $module = Module::create(['course_id' => $formation->id, 'title' => 'Module 1', 'order' => 1]);
        for ($i = 1; $i <= $questions; $i++) {
            QuizQuestion::create([
                'module_id' => $module->id,
                'question_text' => "Question {$i}",
                'options' => ['Oui', 'Non'],
                'points' => 1,
                'correct_answers' => ['Oui'],
            ]);
        }

        return $formation;
    }

    private function candidat(int $vitalite = 60, int $jetons = 10): Candidat
    {
        $candidat = Candidat::factory()->create();
        $candidat->update(['vitality' => $vitalite]);
        if ($jetons > 0) {
            MouvementJeton::create(['candidat_id' => $candidat->id, 'montant' => $jetons, 'motif' => 'bienvenue', 'reference' => "bienvenue:{$candidat->id}"]);
        }

        return $candidat->fresh();
    }

    /** Réponses à une révision : $justes bonnes réponses, les autres fausses. */
    private function reponses(array $revision, int $justes): array
    {
        $reponses = [];
        foreach ($revision['questions'] as $i => $question) {
            $reponses[$question['id']] = [$i < $justes ? 'Oui' : 'Non'];
        }

        return ['reponses' => $reponses];
    }

    private function commencer(Candidat $candidat)
    {
        return $this->withHeaders($this->bearerFor($candidat->user))->postJson('/api/candidat/revision');
    }

    private function repondre(Candidat $candidat, array $revision, int $justes)
    {
        return $this->withHeaders($this->bearerFor($candidat->user))
            ->postJson("/api/candidat/revision/{$revision['id']}/reponses", $this->reponses($revision, $justes));
    }

    public function test_la_vitalite_suit_l_absence(): void
    {
        $vitalite = app(VitaliteService::class);

        $this->assertSame(100, $vitalite->selonAbsence(null));
        $this->assertSame(100, $vitalite->selonAbsence(now()->subDays(14)));
        $this->assertSame(95, $vitalite->selonAbsence(now()->subDays(15)));
        $this->assertSame(70, $vitalite->selonAbsence(now()->subDays(20)));
        $this->assertSame(20, $vitalite->selonAbsence(now()->subDays(90)));
    }

    public function test_la_tache_quotidienne_baisse_sans_jamais_remonter_et_se_rejoue_sans_effet(): void
    {
        $absent = $this->candidat(100, 0);
        $dejaBas = $this->candidat(50, 0);
        $recent = $this->candidat(100, 0);
        $absent->update(['last_activity_at' => now()->subDays(20)]);
        $dejaBas->update(['last_activity_at' => now()->subDays(20)]);
        $recent->update(['last_activity_at' => now()->subDays(5)]);

        $this->artisan('app:vitalite')->assertSuccessful();
        $this->artisan('app:vitalite')->assertSuccessful();

        $this->assertSame(70, (int) $absent->fresh()->vitality);
        $this->assertSame(50, (int) $dejaBas->fresh()->vitality);
        $this->assertSame(100, (int) $recent->fresh()->vitality);
    }

    public function test_le_profil_ne_touche_plus_a_la_vitalite(): void
    {
        $candidat = $this->candidat(60, 0);
        $candidat->update(['last_activity_at' => now()->subDays(3)]);

        $this->withHeaders($this->bearerFor($candidat->user))->getJson('/api/candidat/profile-elements')->assertOk();

        $this->assertSame(60, (int) $candidat->fresh()->vitality);
    }

    public function test_une_revision_coute_10_jetons_et_3_bonnes_reponses_remettent_la_vitalite_a_100(): void
    {
        $this->formation(true, 6);
        $candidat = $this->candidat(60, 10);

        $revision = $this->commencer($candidat)->assertOk()->json('data');

        $this->assertCount(5, $revision['questions']);
        $this->assertArrayNotHasKey('correct_answers', $revision['questions'][0]);
        $this->assertSame(0, app(JetonService::class)->solde($candidat->id));

        $resultat = $this->repondre($candidat, $revision, 3)->assertOk()->json('data');

        $this->assertTrue($resultat['reussie']);
        $this->assertSame(3, $resultat['bonnes_reponses']);
        $this->assertSame(100, (int) $candidat->fresh()->vitality);
    }

    public function test_une_revision_ratee_se_refait_une_fois_gratuitement(): void
    {
        $this->formation(true, 5);
        $candidat = $this->candidat(60, 10);

        $premiere = $this->commencer($candidat)->assertOk()->json('data');
        $echec = $this->repondre($candidat, $premiere, 2)->assertOk()->json('data');
        $this->assertFalse($echec['reussie']);
        $this->assertTrue($echec['reprise_gratuite']);
        $this->assertSame(60, (int) $candidat->fresh()->vitality);

        $reprise = $this->commencer($candidat)->assertOk()->json('data');
        $this->assertSame(2, $reprise['tentative']);
        $this->assertSame(0, app(JetonService::class)->solde($candidat->id));
        $this->assertFalse($this->repondre($candidat, $reprise, 0)->json('data.reprise_gratuite'));

        // Deux échecs : la suivante se paie, et le solde est vide
        $this->commencer($candidat)->assertStatus(422);
    }

    public function test_sans_assez_de_jetons_rien_n_est_cree_ni_debite(): void
    {
        $this->formation(true, 5);
        $candidat = $this->candidat(60, 5);

        $this->commencer($candidat)->assertStatus(422)->assertJsonPath('data.solde', 5);

        $this->assertSame(0, Revision::count());
        $this->assertSame(5, app(JetonService::class)->solde($candidat->id));
    }

    public function test_une_revision_en_cours_n_est_pas_payee_deux_fois(): void
    {
        $this->formation(true, 5);
        $candidat = $this->candidat(60, 20);

        $premiere = $this->commencer($candidat)->assertOk()->json('data.id');
        $seconde = $this->commencer($candidat)->assertOk()->json('data.id');

        $this->assertSame($premiere, $seconde);
        $this->assertSame(10, app(JetonService::class)->solde($candidat->id));
    }

    public function test_sans_formation_de_base_la_revision_n_est_pas_disponible(): void
    {
        $this->formation(false, 10);
        $candidat = $this->candidat(60, 10);

        $this->withHeaders($this->bearerFor($candidat->user))->getJson('/api/candidat/revision')
            ->assertOk()->assertJsonPath('data.disponible', false);
        $this->commencer($candidat)->assertStatus(503);
        $this->assertSame(10, app(JetonService::class)->solde($candidat->id));
    }

    public function test_a_vitalite_pleine_pas_de_revision_ni_de_debit(): void
    {
        $this->formation(true, 5);
        $candidat = $this->candidat(100, 10);

        $this->commencer($candidat)->assertStatus(422);

        $this->assertSame(10, app(JetonService::class)->solde($candidat->id));
    }

    public function test_deux_questions_viennent_des_formations_suivies(): void
    {
        $this->formation(true, 10);
        $suivie = $this->formation(false, 2);
        $this->formation(false, 4); // formation non suivie : jamais tirée
        $candidat = $this->candidat(60, 10);
        Enrollment::create(['candidat_id' => $candidat->id, 'course_id' => $suivie->id, 'status' => 'learning', 'progress_percentage' => 50]);

        $ids = collect($this->commencer($candidat)->assertOk()->json('data.questions'))->pluck('id');

        $formations = QuizQuestion::with('module')->whereIn('id', $ids)->get()->countBy(fn ($q) => $q->module->course_id);
        $this->assertSame(2, $formations[$suivie->id] ?? 0);
        $this->assertSame(5, $ids->count());
    }

    public function test_on_ne_repond_qu_a_sa_revision_et_une_seule_fois(): void
    {
        $this->formation(true, 5);
        $candidat = $this->candidat(60, 10);
        $autre = $this->candidat(60, 0);
        $revision = $this->commencer($candidat)->assertOk()->json('data');

        $this->repondre($autre, $revision, 5)->assertForbidden();
        $this->repondre($candidat, $revision, 5)->assertOk();
        $this->repondre($candidat, $revision, 5)->assertStatus(409);
    }

    public function test_la_migration_applique_la_nouvelle_regle_aux_vitalites_existantes(): void
    {
        $penalise = $this->candidat(25, 0);
        $penalise->update(['last_activity_at' => now()->subDays(3)]);
        $absent = $this->candidat(100, 0);
        $absent->update(['last_activity_at' => now()->subDays(20)]);

        (require database_path('migrations/2026_12_04_100200_appliquer_nouvelle_regle_de_vitalite.php'))->up();

        $this->assertSame(100, (int) $penalise->fresh()->vitality);
        $this->assertSame(70, (int) $absent->fresh()->vitality);
    }

    public function test_l_administration_marque_une_formation_de_base(): void
    {
        $formation = $this->formation(false, 0);
        $admin = User::factory()->create(['role' => 'ADMIN']);

        $this->withHeaders($this->bearerFor($admin))->putJson("/api/courses/{$formation->id}", [
            'title' => $formation->title,
            'description' => $formation->description,
            'validation_mode' => 'A',
            'type_contenu' => 'Digital',
            'delivered_skills' => ['Ponctualité'],
            'reward_xp' => 100,
            'formation_de_base' => true,
        ])->assertOk();

        $this->assertTrue($formation->fresh()->formation_de_base);
    }
}
