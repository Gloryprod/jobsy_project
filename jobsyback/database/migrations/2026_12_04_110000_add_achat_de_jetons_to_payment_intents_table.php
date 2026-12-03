<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Achat de jetons par un candidat (lot J2) : une intention de paiement appartient à une entreprise ou à un candidat,
 * et garde le pack et le nombre de jetons achetés, figés à sa création.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payment_intents', function (Blueprint $table) {
            $table->unsignedBigInteger('entreprise_id')->nullable()->change();
            $table->foreignId('candidat_id')->nullable()->constrained()->cascadeOnDelete();
            $table->string('pack', 30)->nullable();
            $table->unsignedInteger('jetons')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('payment_intents', function (Blueprint $table) {
            $table->dropConstrainedForeignId('candidat_id');
            $table->dropColumn(['pack', 'jetons']);
            // entreprise_id reste facultatif : les achats de jetons déjà faits n'ont pas d'entreprise
        });
    }
};
