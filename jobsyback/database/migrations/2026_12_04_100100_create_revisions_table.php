<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Révisions du lot J3 : questions tirées, tentative (1 payée, 2 reprise gratuite) et résultat.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('candidat_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('tentative');
            // Identifiants des questions de quiz tirées, dans l'ordre affiché
            $table->json('questions');
            // en_cours | reussie | ratee
            $table->string('statut', 20)->default('en_cours');
            $table->unsignedTinyInteger('bonnes_reponses')->nullable();
            $table->timestamp('terminee_at')->nullable();
            $table->timestamps();

            $table->index(['candidat_id', 'statut']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('revisions');
    }
};
