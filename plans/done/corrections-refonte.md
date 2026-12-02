# Corrections après la refonte gamifiée (examen du 29/11/2026)

Demande : examiner tout le travail de la refonte (lots fusionnés et branches en attente, API et front), relever les erreurs, puis les corriger une fois pour toutes.

## Ce qui a été examiné

- **Dépôt** : `main` au 27/11/2026 (`8c646be`, PR #5 à #54), branches en attente, PR ouvertes (#56, #1, #2).
- **API** : suite PHPUnit sur `main` (164 tests, vert), sur `main` + API 8e (165, vert), sur `main` + fichiers privés avec le conflit résolu (169, vert). Audit des dépendances PHP (base de failles de Packagist).
- **Front** : types et build de l'état final ; ESLint sur les 230 fichiers touchés par la refonte ; fichiers que plus rien n'importe ; audit npm.
- **CI GitHub** : résultats des exécutions sur `main`.
- **Production**, en lecture seule : front Vercel, API Render, routes publiques, en-têtes CORS, `Dockerfile`.
- **Bout en bout**, sur l'état final (API `main` + fichiers privés, front `main`) : **les 18 vérificateurs restants passent, 534 contrôles** (4a 64, 4b 36, 4c 13, 5 29, 6a 31, 6b 36, 7a 33, 7b 34, 7c 25, 7c-B 35, 7d 34, 7e 30, 8a 23, 8b 4, 8e 35, 8d 47, fichiers privés 15, livrable 10) ; passes axe : 42 écrans sans violation, puis 40 passages sur 40 dans l'administration. Aucune régression fonctionnelle. Deux arrêts en cours de route venaient du banc (lenteur juste après un redémarrage), pas de l'application : ils ont été rejoués avec succès.

## Erreurs relevées

### A. Urgent : production touchée

1. **Les CV, diplômes et certificats ne s'ouvrent plus sur `main`.** Le front des fichiers privés est entré dans `main` avec la PR #50 (D43, empilée dessus), sans l'API correspondante (#56, ouverte et en conflit). Le front lit `fichier_url` et `certificat_url`, que l'API de `main` ne donne pas. Écrans : fiche de statut, inventaire, fiche candidat de l'administration. Déduit du code ; non constaté en production (il faudrait un compte).

### B. CI rouge, tests de l'API arrêtés

2. **`composer audit` échoue sur `main` depuis au moins le 25/11.** 7 failles touchent les versions installées : `laravel/framework` 12.70.2 (corrigé en 12.71.0) et `symfony/html-sanitizer`, `http-kernel`, `mailer`, `routing` en 7.4.22–23 (corrigé en 7.4.24). L'étape d'audit passe avant les tests : **les tests de l'API ne tournent plus dans la CI**.

### C. Erreurs dans nos documents

3. **Vercel construit bien le front** : Gloria l'a corrigé le 16/10/2026 (vérifié le 29/11 : `/` et `/formations` en 200, `/jobsyfront/package.json` en 404). Le plan (section 8c, D43 point 1) et les textes de PR du 8c et de D43 disent le contraire. Ma mémoire de travail était périmée sur ce point.
4. **Le tableau d'avancement du plan est périmé** depuis le lot 5 : une quarantaine de lignes « Prêt » alors que les PR #29 à #54 sont fusionnées. Les fichiers privés (#56) et la PR #50 n'y figurent pas.
5. **Mesures** : les textes du 8c et de D43 disent que le serveur de test, qui traite une requête à la fois, « alourdit les chiffres ». La production utilise le même serveur (`php artisan serve`, voir F) : les chiffres mesurés sont représentatifs.
6. **PR #56** : son texte demande de lancer `php artisan migrate`. Le `Dockerfile` le fait déjà à chaque démarrage.

### D. Code

7. **`FinalProjectForm`** (administration) : `Date.now()` appelé pendant l'affichage pour fabriquer la clé d'un champ de réponse ; la clé change à chaque rendu (règle `react-hooks/purity`).
8. **11 fichiers morts, 2 091 lignes** (gardés : décision du 29/11), que plus rien n'importe : l'ancien tableau de bord `DashboardHome.tsx` (1 439 lignes, suppression réservée à Gloria au lot 1), les anciennes étapes de candidature (`application/*`, remplacées par l'épreuve du lot 2b), `SearchBar`, `PhoneInput`, `ProgressBar`, `useCountdown`, `useOnClickOutside`.
9. **Dette de lint de l'administration** (ancien code, seulement recoloré au 8d) : 20 `any`, 37 variables inutilisées. Le code écrit par la refonte est sans remarque.

### E. Vérification

10. **Les vérificateurs des lots 1 à 3 ont disparu** (tableau de bord, portails, épreuve d'entrée, journal, donjons, salles, boss), effacés par le nettoyage automatique du dossier temporaire de Windows, où vivent tous les outils de vérification.

### F. Production (antérieur à la refonte, révélé par l'examen)

11. **L'API tourne sur `php artisan serve`**, le serveur de développement de PHP : une requête à la fois pour tous les visiteurs.
12. **Aucune file d'attente ni planificateur ne tournent** : les tâches et e-mails mis en file (analyse des CV, notation des candidatures, e-mails de résultats, relances) ne partent sans doute jamais.
13. **Aucun proxy de confiance** : derrière Render, l'API voit l'adresse du relais pour tout le monde (limites par adresse partagées entre les visiteurs non connectés, liens générés en `http`).
14. **Disque effacé à chaque déploiement ou réveil** (conteneur du plan gratuit, probable) : les fichiers déposés seraient perdus. À confirmer avec Gloria.
15. **npm** : `next` en faille modérée, corrigée par une mise à jour de correctif ; `kkiapay` et `quill` sans correctif en amont (déjà connu).

### G. À traiter par Gloria (décisions et contenus)

16. Coordonnées de contact (D38).
17. Constats déjà notés : questions de secours au vouvoiement (2b) ; arrivée signalable à tout moment et statut `expired` jamais posé (2c) ; boutons « Voir » et « Relancer manuellement » sans action, page de modification d'un projet reliée à rien (8d). **Décidés le 30/11/2026**, sauf la page de modification, laissée telle quelle. Branches : `fix/api-questions-tutoiement`, `fix/arrivee-jour-du-rendez-vous`, `fix/invitations-expiration`, `fix/admin-suivi-offres`.
18. Base de production presque vide (aucune mission publique, aucune formation active).
19. Activation de D43 (réglages Vercel et Render) et choix du stockage des fichiers (F14). Recherches du 30/11/2026, détaillées dans le plan de la refonte (D43, « À vérifier avant la mise en service », et section Production) :
    - **taille des envois relayés** : aucune limite documentée pour les réécritures externes, à essayer sur une prévisualisation ;
    - **adresses IP** : il faut un en-tête secret ajouté par Vercel ;
    - **stockage** : disque Render (instance payante à 7 $ par mois et 0,25 $ par Go, sans code) ou Cloudflare R2 (gratuit jusqu'à 10 Go, avec du code).
20. PR Dependabot #1 et #2, ouvertes depuis janvier et en conflit. Vérifié le 30/11/2026 : toutes deux dépassées (`next` 16.0.10 et `phpunit` 11.5.50, alors que `main` a 16.4.3 et 11.5.57). À fermer sans les fusionner.

## Phases

### Phase 0 : fichiers privés, conflit de la PR #56 (urgent)
Vérifié quand : `fix/api-fichiers-prives` se fusionne sans conflit dans `main`, suite verte, vérificateurs des fichiers privés verts.

#### Étape 0.1 : fusionner `main` dans `fix/api-fichiers-prives` (Size: XS)
- Critères : conflit d'imports de `CandidatController` résolu (les deux imports gardés) ; aucune réécriture d'historique.
- Vérification : `suite-api.sh` sur la branche (169 tests attendus) ; `verifierS1.cjs` et `verifierS1-livrable.cjs`.
- Fichiers : `jobsyback/app/Http/Controllers/Candidat/CandidatController.php`.
- Bloqué par : aucun.

#### Étape 0.2 : envoyer et mettre à jour le texte de la PR #56 (Size: XS)
- Critères : texte corrigé (migration lancée au démarrage par le `Dockerfile`) ; lien et texte collés dans la réponse.
- Bloqué par : 0.1.

### Phase 1 : CI verte, dépendances PHP
Vérifié quand : l'audit ne trouve plus de faille, la suite passe, la CI de la PR est verte.

#### Étape 1.1 : mettre à jour Laravel et Symfony (Size: S)
- Critères : `laravel/framework` ≥ 12.71.0, composants Symfony ≥ 7.4.24, mises à jour de correctif seulement ; `composer.lock` régénéré par Composer.
- Vérification : `audit-composer.cjs` → 0 faille ; `suite-api.sh` ; vérificateurs 6a et 4a.
- Fichiers : `jobsyback/composer.lock` (et `composer.json` seulement si une contrainte bloque).
- Bloqué par : aucun. Branche `fix/api-dependances-securite` depuis `main`.

### Phase 2 : production (file d'attente, planificateur, proxys, serveur)
Vérifié quand : tests de l'API verts ; démarrage vérifié en local autant que possible ; points non vérifiables nommés dans la PR.

#### Étape 2.1 : proxys de confiance (Size: XS)
- Critères : `trustProxies(at: '*')` dans `bootstrap/app.php` (l'API n'est joignable que par le relais de Render) ; un test montre l'adresse du visiteur et le schéma `https` repris des en-têtes du relais.
- Vérification : `suite-api.sh`.
- Fichiers : `jobsyback/bootstrap/app.php`, un test.
- Bloqué par : aucun.

#### Étape 2.2 : file d'attente, planificateur et serveur dans le `Dockerfile` (Size: S)
- Critères : au démarrage, `queue:work` et `schedule:work` tournent à côté du serveur ; `PHP_CLI_SERVER_WORKERS` pour servir plusieurs requêtes à la fois, avec `php artisan serve --no-reload` (sans ce drapeau, Laravel ignore la variable : vu dans `ServeCommand`) ; un échec de la file ne bloque pas le serveur.
- Vérification : la commande de démarrage lancée en local (Windows : sans `PHP_CLI_SERVER_WORKERS`, non pris en charge) ; non vérifiable sans Docker ni Render, dit dans la PR.
- Fichiers : `jobsyback/Dockerfile`.
- Bloqué par : aucun. Branche `fix/api-production` depuis `main`.

### Phase 3 : plan et documents à jour
Vérifié quand : le plan reflète `main` et les PR ; plus aucune affirmation fausse sur Vercel.

#### Étape 3.1 : plan de la refonte (Size: S)
- Critères : tableau d'avancement à jour (numéros de PR et dates) ; Vercel corrigé (8c, D43) ; D43 activable dès maintenant ; faits de production (serveur, migrations, file) ; liste à jour des points pour Gloria.
- Fichiers : `plans/pending/refonte-gamifiee.md`, ce fichier.
- Bloqué par : aucun. Branche `docs/plan-corrections` depuis `main`.

### Phase 4 : nettoyage du front
Vérifié quand : types, build et lint verts ; vérificateurs de l'administration verts.

#### Étape 4.1 : défaut de `FinalProjectForm` (Size: XS)
- Critères : clé des champs de réponse créée une fois, à l'ajout du champ. Aucun fichier mort supprimé (décision du 29/11).
- Vérification : `tsc`, build, `lint-refonte.mjs`, `verifier8d.cjs`, `scan8d.cjs`.
- Fichiers : `jobsyfront/components/dashboardAdmin/finalProject/FinalProjectForm.tsx`.
- Bloqué par : aucun. Branche `fix/front-nettoyage` depuis `main`.

#### Étape 4.2 : mise à jour de correctif de `next` (Size: XS)
- Vérification : `npm audit --omit=dev`, build, régression.
- Fichiers : `jobsyfront/package.json`, `package-lock.json`.
- Bloqué par : aucun.

### Phase 5 : vérification durable
Vérifié quand : tous les vérificateurs vivent hors du dossier temporaire et repassent ; les lots 1 à 3 ont de nouveau une vérification automatique.

#### Étape 5.1 : déplacer les outils de vérification (Size: S)
- Critères : vérificateurs, jeux de données, scripts du banc et mode d'emploi dans un dossier durable (selon Q6) ; chemins relatifs.
- Bloqué par : aucun.

#### Étape 5.2 : vérifications des lots 1 à 3 (Size: M)
- Critères : tableau de bord, portails, épreuve d'entrée, invitations et journal, donjons, salles, boss : chaque écran se charge, l'action principale aboutit, aucune erreur dans la console.
- Bloqué par : 5.1.

### Phase 6 : clôture
- Régression complète sur l'état final (API + front) ; textes de PR et liens ; mémoire à jour ; ce plan archivé avec son compte rendu.
- Bloqué par : 0 à 5.

## Journal des décisions

| Décision | Choix | Pourquoi |
| --- | --- | --- |
| Résoudre le conflit de #56 | Fusionner `main` dans la branche | Aucune réécriture d'historique d'une branche déjà publiée |
| Une PR par sujet | Fichiers privés, dépendances, proxys, démarrage, documents, nettoyage | Gloria fusionne sujet par sujet ; un retour arrière reste simple |
| Envois | Chaque branche est envoyée à la fin de sa phase, avec lien et texte de PR | Validé le 29/11 |
| Composer | `composer.phar` téléchargé dans le dossier temporaire, pas dans le projet ; mises à jour de correctif seulement | Validé le 29/11 |
| Production | Proxys de confiance et `Dockerfile`, en deux PR | Validé le 29/11 ; le `Dockerfile` n'est pas vérifiable sans Docker |
| Code mort | Aucun fichier supprimé, `DashboardHome.tsx` compris | Choix du 29/11 |
| Dette de lint de l'administration | Laissée ; seul le vrai défaut (`FinalProjectForm`) est corrigé | Hypothèse non contestée le 29/11 |
| Outils de vérification | Déplacés dans `C:\Users\PC\Desktop\jobsy-verification` (hors dépôt, hors dossier temporaire) ; lots 1 à 3 reconstruits | Hypothèse non contestée le 29/11 |
| En-têtes du relais (2.1) | `X-Forwarded-For`, `-Port` et `-Proto` seulement ; `X-Forwarded-Host` ignoré | Un en-tête envoyé par le visiteur ne doit pas changer le domaine des liens générés (même famille que la faille de `http-kernel` corrigée en phase 1) |
| Démarrage (2.2) | Script `demarrage.sh` ; file et planificateur en boucle, relancés 10 s après un arrêt ; 4 processus pour le serveur | Lisible et modifiable sans toucher au `Dockerfile` ; un arrêt de la file ne bloque jamais le serveur ; 4 processus restent modestes pour les 512 Mo du plan gratuit |

## Non encore précisé

- Phase 2.2 : le comportement exact de `PHP_CLI_SERVER_WORKERS` sur Render n'est vérifiable qu'après déploiement.
- Phase 5.2 : le détail des contrôles par lot sera fixé à son début, à partir des plans des lots 1 à 3.

## Toujours / Jamais

- Toujours : une branche et une PR par sujet ; commits en français, fichiers ajoutés un par un ; vérification avant chaque envoi ; lien et texte de PR après chaque envoi.
- Jamais : pousser sur `main` ; toucher aux réglages Vercel, Render ou GitHub ; écrire dans la base de production ; supprimer des branches ou des données ; traiter les décisions de Gloria (G) à sa place ; développer de nouvelles fonctions (J1–J4, C1, stockage objet).

## Avancement

| Phase | Statut |
| --- | --- |
| 0 | Fait le 29/11 : `main` fusionnée dans `fix/api-fichiers-prives` (`57ca3a4`), envoyée ; suite 170 tests ; texte de #56 mis à jour |
| 1 | Fait le 29/11 : `fix/api-dependances-securite` envoyée ; `laravel/framework` 12.74.0, Symfony 7.4.24 et 7.4.25, 27 paquets en version mineure ou corrective ; `composer audit` sans faille ; 165 tests, comme avant |
| 2 | Fait le 29/11 : `fix/api-proxys` (168 tests, les 3 nouveaux échouent sans la correction) et `fix/api-production` (essai local du démarrage : serveur, file et planificateur, worker relancé) envoyées. Non vérifiés : image Docker, 4 processus du serveur, mémoire sur Render |
| 3 | Fait le 29/11 : tableau d'avancement à jour (#29 à #57), Vercel et limites des mesures corrigés, section Production |
| 4 | Fait le 29/11 : `fix/front-nettoyage` envoyée ; Next.js 16.4.6 (7 avis corrigés, seuls `next` et `@next/*` changent) ; clé stable dans `FinalProjectForm` ; administration 47/47, axe : 20 écrans sans violation |
| 5 | Fait le 29/11 : banc, PHP, Composer et vérificateurs copiés dans `C:\Users\PC\Desktop\jobsy-verification` (mode d'emploi, chemins relatifs, scripts de démarrage, d'arrêt, de régression et de suite de l'API) ; vérificateur des lots 1 à 3 reconstruit (27 contrôles, deux passages) |
| 6 | Fait le 29/11 : régression finale verte (compte rendu ci-dessous) ; textes de PR prêts. PR fusionnées par Gloria le 30/11 (voir « Après la fusion ») |

## Compte rendu (29/11/2026)

**État vérifié** : `main` (`8c646be`) avec les six branches des corrections réunies (`fix/api-fichiers-prives`, `fix/api-dependances-securite`, `fix/api-proxys`, `fix/api-production`, `docs/plan-corrections`, `fix/front-nettoyage`). Elles se fusionnent sans conflit, dans les deux ordres essayés.

- **API** : 173 tests réussis sur l'état réuni, avec les nouvelles dépendances (`laravel/framework` 12.74.0). `composer audit` : aucune faille.
- **Bout en bout** (banc : API de l'état réuni, front de `fix/front-nettoyage`) : **19 vérificateurs, 561 contrôles, aucun échec**.
  - Lots 1 à 3 : 27.
  - 4a : 64, 4b : 36, 4c : 13.
  - 5 : 29, 6a : 31, 6b : 36.
  - 7a : 33, 7b : 34, 7c : 25, 7c-B : 35, 7d : 34, 7e : 30.
  - 8a : 23, 8b : 4, 8e : 35, 8d : 47.
  - Fichiers privés : 15. Livrable d'examen : 10.
- **Accessibilité** : 42 écrans refaits sans violation axe ; 20 écrans de l'administration sans violation, sans débordement à 375 px et sans erreur dans la console.

**Non vérifié** (dit dans les PR) :
- l'image Docker et les 4 processus du serveur, qui demandent Docker et Linux ;
- la mémoire sur Render ;
- le relais réel de Render pour les adresses IP.

## Après la fusion (30/11/2026)

Gloria a fusionné les dix PR le 30/11/2026, entre 22 h 55 et 22 h 59 : #56 et #58 à #62 (corrections), #63 à #66 (constats des lots 2b, 2c et 8d). `main` : `12d65e9`.

- Le code de `main` est identique à l'essai de fusion fait avant (même arbre).
- CI de `main` verte (API et front) ; front déployé par Vercel.
- **API** : 188 tests réussis ; `composer audit` sans faille.
- **Bout en bout** (banc : API et front de `main`) : **20 vérificateurs, 581 contrôles, aucun échec**. Ce sont les 19 vérificateurs ci-dessus (561 contrôles), plus celui des constats (20). Le total de 562 donné dans la PR #62 était faux.
- **Accessibilité** : 42 écrans refaits sans violation axe ; 20 écrans de l'administration sans violation, sans débordement et sans erreur dans la console.
- **Render** : le nouveau code est en ligne, vérifié le 03/12/2026 de deux façons. Le détail des erreurs montre Laravel 12.74.0, la version apportée par #58. La route de relance des offres (#66) cherche bien l'offre demandée. Le 30/11, j'avais conclu à tort l'inverse : ma sonde visait une adresse fausse (`/api/admin/...`, alors que la route est `/api/mission-offers/{offer}/remind`).
- **Mode débogage actif en production** (constaté le 03/12/2026) : les erreurs de l'API renvoient le fichier, la ligne et la pile d'appels. À corriger par Gloria sur Render : `APP_DEBUG=false`.

Ce plan est terminé. Restent les décisions de Gloria (partie G) et les points de la section Production du plan de la refonte.
