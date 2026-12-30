<?php

namespace Tests\Feature;

use App\Models\Badge;
use App\Models\Category;
use App\Models\Rank;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * demarrage.sh lance « migrate --force --seed » à chaque démarrage de l'API : une base neuve reçoit ses données
 * de référence, une base en service n'a rien de dupliqué ni d'écrasé.
 */
class DonneesDeReferenceTest extends TestCase
{
    use RefreshDatabase;

    public function test_une_base_neuve_recoit_les_rangs_les_badges_et_les_categories(): void
    {
        // La base de test reçoit ses rangs à sa première migration (TestCase) : on les retire pour partir d'une base neuve
        Rank::query()->delete();
        $this->assertSame(0, Badge::count() + Category::count());

        $this->artisan('db:seed', ['--force' => true])->assertSuccessful();

        $this->assertSame(['A', 'B', 'C', 'D', 'E', 'S'], Rank::orderBy('rank')->pluck('rank')->all());
        $this->assertGreaterThan(0, Badge::count());
        $this->assertGreaterThan(0, Category::count());
    }

    public function test_un_nouveau_demarrage_ne_duplique_ni_n_ecrase_rien(): void
    {
        $this->artisan('db:seed', ['--force' => true]);
        $badges = Badge::count();
        $categories = Category::count();
        // Réglages faits en production entre deux démarrages
        Rank::where('rank', 'D')->update(['points' => 350]);
        Category::create(['name' => 'Catégorie ajoutée en production']);

        $this->artisan('db:seed', ['--force' => true])->assertSuccessful();

        $this->assertSame(6, Rank::count());
        $this->assertSame(350, (int) Rank::where('rank', 'D')->value('points'));
        $this->assertSame($badges, Badge::count());
        $this->assertSame($categories + 1, Category::count());
        $this->assertTrue(Category::where('name', 'Catégorie ajoutée en production')->exists());
    }
}
