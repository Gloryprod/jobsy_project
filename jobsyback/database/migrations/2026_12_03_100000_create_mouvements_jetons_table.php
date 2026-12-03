<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Journal des jetons (lot J1) : le solde d'un candidat est la somme de ses mouvements.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('mouvements_jetons', function (Blueprint $table) {
            $table->id();
            $table->foreignId('candidat_id')->constrained()->cascadeOnDelete();
            // Positif : gain ; négatif : dépense (révision, lot J3)
            $table->integer('montant');
            $table->string('motif', 40);
            // Un même gain (ex. mission_offer:12) n'est jamais crédité deux fois
            $table->string('reference')->unique();
            $table->timestamps();

            $table->index(['candidat_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('mouvements_jetons');
    }
};
