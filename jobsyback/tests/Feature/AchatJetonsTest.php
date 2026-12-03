<?php

namespace Tests\Feature;

use App\Models\Candidat;
use App\Models\Entreprise;
use App\Models\PaymentIntent;
use App\Models\Wallet;
use App\Services\JetonService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/**
 * Lot J2 : achat de packs de jetons par KkiaPay. Fermé par défaut ; une fois ouvert, les jetons du pack ne sont crédités
 * qu'au webhook, après vérification du paiement auprès de KkiaPay, et une seule fois par transaction.
 */
class AchatJetonsTest extends TestCase
{
    use RefreshDatabase;

    private Candidat $candidat;

    protected function setUp(): void
    {
        parent::setUp();
        config(['services.kkiapay.webhook_secret' => null, 'jetons.achat.actif' => true]);
        $this->candidat = Candidat::factory()->create();
    }

    private function acheter(string $pack)
    {
        return $this->withHeaders($this->bearerFor($this->candidat->user))->postJson('/api/candidat/jetons/achats', ['pack' => $pack]);
    }

    private function webhook(string $transactionId, string $intent)
    {
        return $this->postJson('/api/webhooks/kkiapay', [
            'transactionId' => $transactionId,
            'isPaymentSucces' => true,
            'stateData' => json_encode(['intent' => $intent]),
        ]);
    }

    /** Simule l'API de vérification KkiaPay : transactionId => réponse ; 404 pour une transaction inconnue. */
    private function fakeKkiapay(array $transactions): void
    {
        Http::fake(function (HttpRequest $request) use ($transactions) {
            $tx = $transactions[$request['transactionId'] ?? ''] ?? null;

            return $tx ? Http::response($tx + ['transactionId' => $request['transactionId']]) : Http::response(['status' => 'NOT_FOUND'], 404);
        });
    }

    private function solde(): int
    {
        return app(JetonService::class)->solde($this->candidat->id);
    }

    public function test_l_achat_est_ferme_par_defaut(): void
    {
        config(['jetons.achat.actif' => false]);

        $this->acheter('aventurier')->assertForbidden();
        $this->assertSame(0, PaymentIntent::count());

        $this->withHeaders($this->bearerFor($this->candidat->user))->getJson('/api/candidat/jetons')
            ->assertOk()
            ->assertJsonPath('data.achat.actif', false)
            ->assertJsonPath('data.achat.packs.1.pack', 'aventurier')
            ->assertJsonPath('data.achat.packs.1.prix', 500);
    }

    public function test_un_pack_inconnu_est_refuse(): void
    {
        $this->acheter('diamant')->assertUnprocessable();
        $this->assertSame(0, PaymentIntent::count());
    }

    public function test_le_paiement_verifie_credite_les_jetons_du_pack_une_seule_fois(): void
    {
        $intent = $this->acheter('aventurier')->assertOk()->assertJsonPath('data.amount', 500)->json('data.intent');
        $this->fakeKkiapay(['TX-1' => ['status' => 'SUCCESS', 'amount' => 500]]);

        $this->webhook('TX-1', $intent)->assertOk();
        $this->webhook('TX-1', $intent)->assertOk(); // rejeu

        $this->assertSame(30, $this->solde());
        $this->assertDatabaseHas('mouvements_jetons', ['candidat_id' => $this->candidat->id, 'motif' => 'achat', 'reference' => 'kkiapay:TX-1']);
        $this->assertSame('paid', PaymentIntent::where('uuid', $intent)->value('status'));
        $this->assertSame(0, Wallet::count()); // aucun wallet d'entreprise touché
    }

    public function test_un_paiement_insuffisant_ou_refuse_ne_credite_rien(): void
    {
        $intent = $this->acheter('champion')->assertOk()->json('data.intent');
        $this->fakeKkiapay([
            'TX-COURT' => ['status' => 'SUCCESS', 'amount' => 200],
            'TX-ECHEC' => ['status' => 'FAILED', 'amount' => 1000],
        ]);

        $this->webhook('TX-COURT', $intent)->assertOk();
        $this->webhook('TX-ECHEC', $intent)->assertOk();

        $this->assertSame(0, $this->solde());
        $this->assertSame('pending', PaymentIntent::where('uuid', $intent)->value('status'));
    }

    public function test_les_jetons_sont_figes_a_la_creation_de_l_intention(): void
    {
        $intent = $this->acheter('eclaireur')->assertOk()->json('data.intent');
        config(['jetons.achat.packs.eclaireur.jetons' => 1000]);
        $this->fakeKkiapay(['TX-1' => ['status' => 'SUCCESS', 'amount' => 200]]);

        $this->webhook('TX-1', $intent)->assertOk();

        $this->assertSame(10, $this->solde());
    }

    public function test_les_recharges_des_entreprises_restent_inchangees(): void
    {
        $entreprise = Entreprise::factory()->create();
        $intent = PaymentIntent::create(['entreprise_id' => $entreprise->id, 'purpose' => PaymentIntent::PURPOSE_WALLET_TOPUP, 'amount' => 5000]);
        $this->fakeKkiapay(['TX-E' => ['status' => 'SUCCESS', 'amount' => 5000]]);

        $this->webhook('TX-E', $intent->uuid)->assertOk();

        $this->assertSame(5000.0, (float) Wallet::where('entreprise_id', $entreprise->id)->value('balance'));
        $this->assertSame(0, $this->solde());
    }
}
