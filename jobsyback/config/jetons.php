<?php

/*
 * Barème des jetons (lot J1). Proposition du 17/10/2026, à valider par Gloria :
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
];
