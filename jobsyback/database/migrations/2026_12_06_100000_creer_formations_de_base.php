<?php

use App\Models\Course;
use App\Models\FinalExamQuestion;
use App\Models\Lesson;
use App\Models\Module;
use App\Models\QuizQuestion;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Formations de base de savoir-être (lot C1, décidé le 06/12/2026), contenu dans database/donnees/formations_de_base.php.
 * Créées inactives : l'équipe les relit et les corrige dans l'administration, puis les active, ce qui ouvre la révision
 * (lot J3). Rejouable : une formation qui porte déjà ce titre, même supprimée, n'est pas recréée.
 */
return new class extends Migration
{
    public function up(): void
    {
        foreach (require database_path('donnees/formations_de_base.php') as $formation) {
            if (Course::withTrashed()->where('title', $formation['titre'])->exists()) {
                continue;
            }

            DB::transaction(function () use ($formation) {
                $course = Course::create([
                    'title' => $formation['titre'],
                    'description' => $formation['description'],
                    'validation_mode' => 'A',
                    'type_contenu' => 'Digital',
                    'delivered_skills' => $formation['competences'],
                    'reward_xp' => $formation['xp'],
                    'is_active' => false,
                    'formation_de_base' => true,
                ]);

                foreach ($formation['modules'] as $i => $donnees) {
                    $module = Module::create([
                        'course_id' => $course->id,
                        'title' => $donnees['titre'],
                        'description' => $donnees['description'],
                        'order' => $i + 1,
                    ]);
                    foreach ($donnees['lecons'] as $j => $lecon) {
                        Lesson::create([
                            'module_id' => $module->id,
                            'title' => $lecon['titre'],
                            'type' => 'text',
                            'content' => sanitizeHtml($lecon['contenu']),
                            'duration_minutes' => $lecon['minutes'],
                            'order' => $j + 1,
                        ]);
                    }
                    foreach ($donnees['quiz'] as $k => [$question, $reponses]) {
                        QuizQuestion::create([
                            'module_id' => $module->id,
                            'question_text' => $question,
                            'options' => $this->melanger($reponses, $k),
                            'correct_answers' => [$reponses[0]],
                            'points' => 1,
                        ]);
                    }
                }

                foreach ($formation['examen'] as $k => [$question, $reponses]) {
                    FinalExamQuestion::create([
                        'course_id' => $course->id,
                        'question_text' => $question,
                        'options' => $this->melanger($reponses, $k + 1),
                        'correct_answers' => [$reponses[0]],
                        'points' => 1,
                    ]);
                }
            });
        }
    }

    /** La bonne réponse est écrite en premier dans les données : on la décale pour qu'elle ne soit pas toujours en tête. */
    private function melanger(array $reponses, int $rang): array
    {
        $decalage = $rang % count($reponses);

        return array_merge(array_slice($reponses, $decalage), array_slice($reponses, 0, $decalage));
    }

    public function down(): void
    {
        // Rien à défaire : l'équipe a pu modifier ces formations dans l'administration.
    }
};
