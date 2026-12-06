<?php

/*
 * Barème des jetons (lot J1). Proposé le 17/10/2026, validé par le porteur le 06/12/2026 (D47) :
 * voir plans/pending/refonte-gamifiee.md, « Barème des jetons proposé ».
 * Chaque gain n'est crédité qu'une fois (App\Services\JetonService). 0 désactive un gain.
 */
return [
    'gains' => [
        // CV analysé, une seule fois : la première révision est offerte
        'bienvenue' => 10,
        // Mission validée par l'entreprise, en plus des 250 XP
        'mission_validee' => 10,
        // Formation certifiée
        'formation_terminee' => 5,
    ],

    // Révision (lot J3) : remet la vitalité à 100. Une révision ratée se refait une fois sans payer.
    'revision' => [
        'cout' => 10,
        // Tirées des formations de base (savoir-être)
        'questions_savoir_etre' => 3,
        // Tirées des formations suivies par le candidat, sinon aussi des formations de base
        'questions_parcours' => 2,
        // Bonnes réponses nécessaires (décidé le 04/12/2026 : 3 sur 5)
        'seuil' => 3,
    ],

    // Achat de packs par KkiaPay (lot J2). Prix validés par le porteur le 06/12/2026 (D47). Fermé tant que les
    // conditions de vente ne sont pas relues et publiées : JETONS_ACHAT_ACTIF=true l'ouvre.
    'achat' => [
        'actif' => (bool) env('JETONS_ACHAT_ACTIF', false),
        'packs' => [
            'eclaireur' => ['nom' => 'Éclaireur', 'jetons' => 10, 'prix' => 200],
            'aventurier' => ['nom' => 'Aventurier', 'jetons' => 30, 'prix' => 500],
            'champion' => ['nom' => 'Champion', 'jetons' => 70, 'prix' => 1000],
        ],
    ],

    // Vitalité (décision D3) : 100 jusqu'au 14e jour d'absence, puis −5 par jour, jamais sous 20
    'vitalite' => [
        'jours_sans_baisse' => 14,
        'baisse_par_jour' => 5,
        'plancher' => 20,
    ],
];
