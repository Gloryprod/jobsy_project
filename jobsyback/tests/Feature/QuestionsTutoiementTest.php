<?php

namespace Tests\Feature;

use App\Models\{Application, Candidat, Mission, Rank};
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use Tests\TestCase;

/**
 * L'interface tutoie le candidat : les questions de l'épreuve d'entrée aussi, qu'elles viennent de l'IA
 * ou des questions de secours servies quand l'IA est indisponible.
 */
class QuestionsTutoiementTest extends TestCase
{
    use RefreshDatabase;

    private const VOUVOIEMENT = '/\b(vous|votre|vos)\b/iu';

    private Candidat $candidat;
    private Mission $mission;

    protected function setUp(): void
    {
        parent::setUp();

        Sleep::fake();
        // Rang C sur une mission en CDD : motivation puis questions techniques
        $this->candidat = Candidat::factory()->create(['rank_id' => Rank::where('rank', 'C')->value('id')]);
        $this->mission = Mission::factory()->create(['min_rank_required' => 'E', 'type_contrat' => 'CDD']);
    }

    private function textes(array $questions): string
    {
        return collect($questions)->map(fn ($q) => $q['label'] . ' ' . $q['context_hint'])->implode(' ');
    }

    public function test_les_questions_de_secours_tutoient_le_candidat(): void
    {
        Http::fake(fn () => Http::response('indisponible', 503));
        $headers = $this->bearerFor($this->candidat->user);

        $motivation = $this->withHeaders($headers)
            ->postJson("/api/start_application/{$this->candidat->id}/{$this->mission->id}")
            ->assertOk()
            ->json('data.questions');
        $this->assertCount(3, $motivation);
        $this->assertDoesNotMatchRegularExpression(self::VOUVOIEMENT, $this->textes($motivation));
        $this->assertStringContainsString("Qu'est-ce qui te motive", $motivation[0]['label']);

        $application = Application::firstOrFail();
        $techniques = $this->withHeaders($headers)
            ->postJson("/api/applications/{$application->id}/submit-step-one", ['responses' => ['1' => 'Je suis motivé.', '2' => 'Libre en semaine.', '3' => 'Toujours à l\'heure au club.']])
            ->assertOk()
            ->json('data.next_questions');
        $this->assertCount(3, $techniques);
        $this->assertDoesNotMatchRegularExpression(self::VOUVOIEMENT, $this->textes($techniques));
    }

    public function test_l_ia_recoit_la_consigne_de_tutoyer(): void
    {
        Http::fake(fn () => Http::response(['choices' => [['message' => ['content' => json_encode(['questions' => [['id' => 1, 'label' => 'Pourquoi cette mission ?', 'context_hint' => 'Motivation']]])]]]]));
        $headers = $this->bearerFor($this->candidat->user);

        $this->withHeaders($headers)->postJson("/api/start_application/{$this->candidat->id}/{$this->mission->id}")->assertOk();
        $application = Application::firstOrFail();
        $this->withHeaders($headers)->postJson("/api/applications/{$application->id}/submit-step-one", ['responses' => ['1' => 'Je suis motivé.']])->assertOk();

        // Questions de motivation, puis questions techniques : chaque demande porte la consigne
        Http::assertSentCount(2);
        Http::assertSent(fn (HttpRequest $r) => str_contains($r['messages'][1]['content'], "'Motivation & Sérieux'") && str_contains($r['messages'][1]['content'], 'Tutoie le candidat'));
        Http::assertSent(fn (HttpRequest $r) => str_contains($r['messages'][1]['content'], 'questions techniques FLASH') && str_contains($r['messages'][1]['content'], 'tutoie le candidat'));
    }
}
