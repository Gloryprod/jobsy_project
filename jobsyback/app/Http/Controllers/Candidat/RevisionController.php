<?php

namespace App\Http\Controllers\Candidat;

use App\Http\Controllers\Controller;
use App\Models\Candidat;
use App\Models\QuizQuestion;
use App\Models\Revision;
use App\Services\JetonService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Révision (lot J3) : 5 questions payées en jetons, qui remettent la vitalité à 100 dès 3 bonnes réponses.
 * 3 questions viennent des formations de base (savoir-être), 2 des formations suivies par le candidat.
 * Une révision ratée se refait une fois sans payer. Réglages : config/jetons.php.
 */
class RevisionController extends Controller
{
    public function __construct(private JetonService $jetons)
    {
    }

    /**
     * État de la révision du candidat connecté. Route : GET /api/candidat/revision
     */
    public function etat(Request $request): JsonResponse
    {
        $candidat = $request->user()->candidat;
        if (!$candidat) {
            return apiResponse(null, 'Profil candidat introuvable.', 'error', 404);
        }

        $enCours = $this->enCours($candidat);

        return apiResponse([
            'vitalite' => (int) $candidat->vitality,
            'cout' => (int) config('jetons.revision.cout'),
            'seuil' => (int) config('jetons.revision.seuil'),
            'solde' => $this->jetons->solde($candidat->id),
            'disponible' => $this->disponible(),
            'reprise_gratuite' => $this->repriseGratuite($candidat),
            'revision' => $enCours ? $this->presenter($enCours) : null,
        ], 'État de la révision');
    }

    /**
     * Commence une révision : payée, ou reprise gratuite après un échec. Une révision déjà en cours est renvoyée telle quelle.
     * Route : POST /api/candidat/revision
     */
    public function commencer(Request $request): JsonResponse
    {
        $candidat = $request->user()->candidat;
        if (!$candidat) {
            return apiResponse(null, 'Profil candidat introuvable.', 'error', 404);
        }
        if (!$this->disponible()) {
            return apiResponse(null, 'La révision arrive bientôt : les formations de base sont en préparation.', 'error', 503);
        }

        $cout = (int) config('jetons.revision.cout');

        // Verrou sur le candidat : deux clics simultanés ne créent qu'une révision et ne débitent qu'une fois
        $resultat = DB::transaction(function () use ($candidat, $cout) {
            $candidat = Candidat::whereKey($candidat->id)->lockForUpdate()->first();

            if ($enCours = $this->enCours($candidat)) {
                return $enCours;
            }
            if ((int) $candidat->vitality >= 100) {
                return 'vitalite';
            }

            $gratuite = $this->repriseGratuite($candidat);
            $revision = Revision::create([
                'candidat_id' => $candidat->id,
                'tentative' => $gratuite ? 2 : 1,
                'questions' => $this->tirer($candidat),
                'statut' => Revision::EN_COURS,
            ]);

            if (!$gratuite && !$this->jetons->debiter($candidat->id, $cout, 'revision', "revision:{$revision->id}")) {
                $revision->delete();

                return 'solde';
            }

            return $revision;
        });

        if ($resultat === 'vitalite') {
            return apiResponse(null, 'Ta vitalité est déjà au maximum : pas besoin de révision.', 'error', 422);
        }
        if ($resultat === 'solde') {
            $solde = $this->jetons->solde($candidat->id);

            return apiResponse(['cout' => $cout, 'solde' => $solde], "Il te faut {$cout} jetons pour une révision : tu en as {$solde}.", 'error', 422);
        }

        return apiResponse($this->presenter($resultat), 'Révision en cours');
    }

    /**
     * Corrige la révision : une question est juste si les réponses cochées sont exactement les bonnes.
     * Route : POST /api/candidat/revision/{revision}/reponses
     */
    public function repondre(Request $request, Revision $revision): JsonResponse
    {
        $candidat = $request->user()->candidat;
        if (!$candidat || $revision->candidat_id !== $candidat->id) {
            return apiResponse(null, "Cette révision n'est pas la tienne.", 'error', 403);
        }
        if ($revision->statut !== Revision::EN_COURS) {
            return apiResponse(null, 'Cette révision est déjà terminée.', 'error', 409);
        }

        $donnees = $request->validate([
            'reponses' => 'present|array',
            'reponses.*' => 'array',
            'reponses.*.*' => 'string|max:500',
        ]);

        $questions = QuizQuestion::whereIn('id', $revision->questions)->get()->keyBy('id');
        $bonnes = 0;
        $resultats = [];
        foreach ($revision->questions as $id) {
            // Question supprimée entre-temps par l'administration : comptée juste, le candidat n'y est pour rien
            $attendu = isset($questions[$id]) ? $this->normaliser($questions[$id]->correct_answers ?? []) : null;
            $juste = $attendu === null || ($attendu !== [] && $this->normaliser($donnees['reponses'][$id] ?? []) === $attendu);
            $bonnes += $juste ? 1 : 0;
            $resultats[] = ['question_id' => $id, 'juste' => $juste];
        }

        $reussie = $bonnes >= (int) config('jetons.revision.seuil');
        DB::transaction(function () use ($revision, $candidat, $bonnes, $reussie) {
            $revision->update([
                'statut' => $reussie ? Revision::REUSSIE : Revision::RATEE,
                'bonnes_reponses' => $bonnes,
                'terminee_at' => now(),
            ]);
            if ($reussie) {
                $candidat->update(['vitality' => 100, 'last_activity_at' => now()]);
            }
        });

        return apiResponse([
            'reussie' => $reussie,
            'bonnes_reponses' => $bonnes,
            'total' => count($revision->questions),
            'seuil' => (int) config('jetons.revision.seuil'),
            'vitalite' => (int) $candidat->fresh()->vitality,
            'reprise_gratuite' => !$reussie && $revision->tentative === 1,
            'resultats' => $resultats,
        ], $reussie ? 'Révision réussie : ta vitalité remonte à 100.' : 'Révision ratée.');
    }

    private function enCours(Candidat $candidat): ?Revision
    {
        return Revision::where('candidat_id', $candidat->id)->where('statut', Revision::EN_COURS)->latest('id')->first();
    }

    /** Reprise gratuite : la dernière révision est une première tentative ratée. */
    private function repriseGratuite(Candidat $candidat): bool
    {
        $derniere = Revision::where('candidat_id', $candidat->id)->latest('id')->first();

        return $derniere !== null && $derniere->statut === Revision::RATEE && $derniere->tentative === 1;
    }

    private function nombreDeQuestions(): int
    {
        return (int) config('jetons.revision.questions_savoir_etre') + (int) config('jetons.revision.questions_parcours');
    }

    /** Disponible dès que les formations de base actives comptent assez de questions pour une révision entière. */
    private function disponible(): bool
    {
        return $this->questionsDeBase()->count() >= $this->nombreDeQuestions();
    }

    private function questionsDeBase(): Builder
    {
        return QuizQuestion::whereHas('module.course', fn ($course) => $course->where('formation_de_base', true)->where('is_active', true));
    }

    /** 2 questions des formations suivies (hors formations de base), complétées et entourées de questions de base. */
    private function tirer(Candidat $candidat): array
    {
        $parcours = QuizQuestion::whereHas('module.course', fn ($course) => $course
            ->where('formation_de_base', false)
            ->whereHas('enrollments', fn ($inscription) => $inscription->where('candidat_id', $candidat->id)))
            ->inRandomOrder()
            ->limit((int) config('jetons.revision.questions_parcours'))
            ->pluck('id');

        $base = $this->questionsDeBase()
            ->inRandomOrder()
            ->limit($this->nombreDeQuestions() - $parcours->count())
            ->pluck('id');

        return $base->merge($parcours)->shuffle()->values()->all();
    }

    /** Les questions sans leurs réponses. */
    private function presenter(Revision $revision): array
    {
        $questions = QuizQuestion::whereIn('id', $revision->questions)->get()->keyBy('id');

        return [
            'id' => $revision->id,
            'tentative' => $revision->tentative,
            'questions' => collect($revision->questions)
                ->filter(fn ($id) => isset($questions[$id]))
                ->map(fn ($id) => [
                    'id' => $id,
                    'question' => $questions[$id]->question_text,
                    'options' => $questions[$id]->options,
                    'plusieurs_reponses' => count($questions[$id]->correct_answers ?? []) > 1,
                ])
                ->values(),
        ];
    }

    private function normaliser(array $reponses): array
    {
        return collect($reponses)->map(fn ($reponse) => trim((string) $reponse))->unique()->sort()->values()->all();
    }
}
