<?php

namespace Tests\Feature;

use App\Models\User;
use App\Support\AuthCookies;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

/**
 * Une session par appareil (03/12/2026) : se connecter ailleurs, se déconnecter ou renouveler sa session
 * ne ferme plus les autres appareils, et deux onglets qui renouvellent en même temps restent connectés.
 */
class SessionsParAppareilTest extends TestCase
{
    use RefreshDatabase;

    private const XHR = ['X-Requested-With' => 'XMLHttpRequest'];

    /** @return array{access: string, refresh: string} */
    private function connecter(User $user): array
    {
        $this->app['auth']->forgetGuards();
        $reponse = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk();

        return [
            'access' => $reponse->getCookie(AuthCookies::ACCESS, false)->getValue(),
            'refresh' => $reponse->getCookie(AuthCookies::REFRESH, false)->getValue(),
        ];
    }

    private function profil(string $access): TestResponse
    {
        $this->app['auth']->forgetGuards();

        return $this->getJson('/api/user', ['Authorization' => 'Bearer ' . $access]);
    }

    private function renouveler(string $refresh): TestResponse
    {
        return $this->withCredentials()->withUnencryptedCookie(AuthCookies::REFRESH, $refresh)
            ->postJson('/api/refresh', [], self::XHR);
    }

    public function test_une_connexion_sur_un_autre_appareil_garde_la_premiere_session(): void
    {
        $user = User::factory()->create(['role' => 'JEUNE']);
        $telephone = $this->connecter($user);
        $this->connecter($user);

        $this->profil($telephone['access'])->assertOk();
        $this->renouveler($telephone['refresh'])->assertOk();
    }

    public function test_la_deconnexion_ne_ferme_que_cet_appareil(): void
    {
        $user = User::factory()->create(['role' => 'JEUNE']);
        $telephone = $this->connecter($user);
        $ordinateur = $this->connecter($user);

        $this->app['auth']->forgetGuards();
        $this->postJson('/api/logout', [], ['Authorization' => 'Bearer ' . $ordinateur['access']])->assertOk();

        $this->profil($ordinateur['access'])->assertStatus(401);
        $this->renouveler($ordinateur['refresh'])->assertStatus(401);
        $this->profil($telephone['access'])->assertOk();
    }

    public function test_un_renouvellement_ne_touche_pas_aux_autres_appareils(): void
    {
        $user = User::factory()->create(['role' => 'JEUNE']);
        $telephone = $this->connecter($user);
        $ordinateur = $this->connecter($user);

        $this->renouveler($telephone['refresh'])->assertOk();

        $this->profil($ordinateur['access'])->assertOk();
        $this->profil($telephone['access'])->assertOk();
    }

    public function test_deux_onglets_qui_renouvellent_en_meme_temps_restent_connectes(): void
    {
        $user = User::factory()->create(['role' => 'JEUNE']);
        $session = $this->connecter($user);

        $premier = $this->renouveler($session['refresh'])->assertOk();
        $second = $this->renouveler($session['refresh'])->assertOk();

        $this->profil($premier->getCookie(AuthCookies::ACCESS, false)->getValue())->assertOk();
        $this->profil($second->getCookie(AuthCookies::ACCESS, false)->getValue())->assertOk();
        // Tous ces tokens appartiennent à la même session
        $this->assertSame(1, PersonalAccessToken::distinct()->count('name'));
    }

    public function test_la_connexion_retire_les_tokens_expires(): void
    {
        $user = User::factory()->create(['role' => 'JEUNE']);
        $ancienne = $this->connecter($user);

        $this->travel(15)->days();
        $this->connecter($user);

        $this->assertNull(PersonalAccessToken::findToken($ancienne['access']));
        $this->assertNull(PersonalAccessToken::findToken($ancienne['refresh']));
        $this->assertSame(2, PersonalAccessToken::count());
    }

    public function test_le_renouvellement_est_limite_par_session_et_non_par_adresse(): void
    {
        $premier = $this->connecter(User::factory()->create(['role' => 'JEUNE']));
        $second = $this->connecter(User::factory()->create(['role' => 'JEUNE']));

        // 30 renouvellements par minute pour une même session (onglets qui rejouent le même cookie)…
        for ($i = 1; $i <= 30; $i++) {
            $this->renouveler($premier['refresh'])->assertOk();
        }
        $this->renouveler($premier['refresh'])->assertStatus(429);

        // … sans bloquer une autre session venue de la même adresse : l'ancienne limite, 10 par adresse, l'aurait fait
        $this->renouveler($second['refresh'])->assertOk();
    }

    public function test_un_token_d_avant_les_sessions_ouvre_une_session_au_renouvellement(): void
    {
        $user = User::factory()->create(['role' => 'JEUNE']);
        $ancien = $user->createToken('jobsy-refresh-token', ['*'], now()->addDays(14));
        $ancien->accessToken->forceFill(['type' => 'refresh'])->save();

        $reponse = $this->renouveler($ancien->plainTextToken)->assertOk();

        $nouveau = PersonalAccessToken::findToken($reponse->getCookie(AuthCookies::ACCESS, false)->getValue());
        $this->assertStringStartsWith('session:', $nouveau->name);
    }
}
