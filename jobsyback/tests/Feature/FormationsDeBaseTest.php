<?php

namespace Tests\Feature;

use App\Models\Candidat;
use App\Models\Course;
use App\Models\FinalExamQuestion;
use App\Models\MouvementJeton;
use App\Models\QuizQuestion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Lot C1 : la migration crée trois formations de base, inactives, complètes (leçons, quiz, examen final).
 * Une fois activées par l'équipe, elles ouvrent la révision du lot J3.
 */
class FormationsDeBaseTest extends TestCase
{
    use RefreshDatabase;

    private function formations()
    {
        return Course::where('formation_de_base', true)->with('modules.lessons', 'modules.quiz_questions')->get();
    }

    public function test_trois_formations_de_base_completes_et_inactives(): void
    {
        $formations = $this->formations();

        $this->assertCount(3, $formations);
        foreach ($formations as $formation) {
            $this->assertFalse((bool) $formation->is_active, $formation->title);
            $this->assertSame('A', $formation->validation_mode);
            $this->assertCount(3, $formation->modules);
            foreach ($formation->modules as $module) {
                $this->assertGreaterThanOrEqual(1, $module->lessons->count());
                $this->assertCount(5, $module->quiz_questions);
                $this->assertSame('text', $module->lessons->first()->type);
                $this->assertStringContainsString('<p>', $module->lessons->first()->content);
            }
            $this->assertSame(8, FinalExamQuestion::where('course_id', $formation->id)->count());
        }
    }

    public function test_chaque_bonne_reponse_fait_partie_des_choix_et_change_de_place(): void
    {
        $questions = QuizQuestion::whereIn('module_id', $this->formations()->pluck('modules')->flatten()->pluck('id'))->get()
            ->concat(FinalExamQuestion::whereIn('course_id', $this->formations()->pluck('id'))->get());
        $enTete = 0;

        foreach ($questions as $question) {
            $this->assertCount(1, $question->correct_answers);
            $this->assertContains($question->correct_answers[0], $question->options, $question->question_text);
            $this->assertSame(count($question->options), count(array_unique($question->options)), $question->question_text);
            $enTete += $question->options[0] === $question->correct_answers[0] ? 1 : 0;
        }

        $this->assertSame(69, $questions->count());
        $this->assertLessThan($questions->count() / 2, $enTete);
    }

    public function test_la_migration_rejouee_ne_cree_pas_de_doublon(): void
    {
        (require database_path('migrations/2026_12_06_100000_creer_formations_de_base.php'))->up();

        $this->assertCount(3, $this->formations());
    }

    public function test_une_fois_activees_elles_ouvrent_la_revision(): void
    {
        $candidat = Candidat::factory()->create();
        $candidat->update(['vitality' => 60]);
        MouvementJeton::create(['candidat_id' => $candidat->id, 'montant' => 10, 'motif' => 'bienvenue', 'reference' => "bienvenue:{$candidat->id}"]);
        $entetes = $this->bearerFor($candidat->user);

        $this->withHeaders($entetes)->getJson('/api/candidat/revision')->assertJsonPath('data.disponible', false);

        Course::where('formation_de_base', true)->update(['is_active' => true]);

        $this->withHeaders($entetes)->getJson('/api/candidat/revision')->assertJsonPath('data.disponible', true);
        $this->withHeaders($entetes)->postJson('/api/candidat/revision')->assertOk()->assertJsonCount(5, 'data.questions');
    }
}
