<?php

namespace Tests\Feature;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

/**
 * En production, l'API est derrière le proxy de Render : l'adresse du visiteur et le https arrivent
 * dans les en-têtes X-Forwarded-*. Les limites par IP et les liens signés en dépendent.
 */
class ProxyDeConfianceTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        Route::get('/_test/proxy', fn (Request $request) => [
            'ip' => $request->ip(),
            'https' => $request->secure(),
            'lien' => url('/storage/cv.pdf'),
        ]);
    }

    private function viaLeProxy(array $entetes)
    {
        return $this->withServerVariables(['REMOTE_ADDR' => '10.0.0.5'])->withHeaders($entetes)->getJson('/_test/proxy');
    }

    public function test_l_adresse_du_visiteur_et_le_https_viennent_du_proxy(): void
    {
        $this->viaLeProxy(['X-Forwarded-For' => '203.0.113.7', 'X-Forwarded-Proto' => 'https'])
            ->assertOk()
            ->assertExactJson(['ip' => '203.0.113.7', 'https' => true, 'lien' => 'https://localhost/storage/cv.pdf']);
    }

    public function test_une_adresse_ajoutee_par_le_visiteur_est_ignoree(): void
    {
        // Le proxy ajoute la vraie adresse à la fin : celle que le visiteur a mise devant ne compte pas
        $this->viaLeProxy(['X-Forwarded-For' => '198.51.100.1, 203.0.113.7'])
            ->assertJsonPath('ip', '203.0.113.7');
    }

    public function test_l_adresse_du_visiteur_traverse_cloudflare_puis_render(): void
    {
        // Cloudflare ajoute l'adresse du visiteur, puis le proxy de Render celle du relais Cloudflare
        $this->viaLeProxy(['X-Forwarded-For' => '41.85.160.10, 172.70.1.2'])
            ->assertJsonPath('ip', '41.85.160.10');
        $this->viaLeProxy(['X-Forwarded-For' => '2c0f:f0f8::1, 2a06:98c1::2'])
            ->assertJsonPath('ip', '2c0f:f0f8::1');
    }

    public function test_une_adresse_cloudflare_inventee_par_le_visiteur_est_ignoree(): void
    {
        // Le visiteur met lui-même des adresses devant la sienne : seules comptent celles ajoutées par les relais
        $this->viaLeProxy(['X-Forwarded-For' => '172.70.9.9, 10.1.1.1, 41.85.160.10, 172.70.1.2'])
            ->assertJsonPath('ip', '41.85.160.10');
    }

    public function test_le_domaine_des_liens_ne_vient_pas_de_x_forwarded_host(): void
    {
        $this->viaLeProxy(['X-Forwarded-Proto' => 'https', 'X-Forwarded-Host' => 'pirate.example'])
            ->assertJsonPath('lien', 'https://localhost/storage/cv.pdf');
    }
}
