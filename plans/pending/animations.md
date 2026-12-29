# Plan : le Système s'anime

Statut : validé par le porteur le 13/12/2026. A0 et A1 faits sur `feat/front-portail`, A2 sur `feat/front-grammaire` (17/12/2026), A3 sur `feat/front-changements-page` (19/12/2026).

Front concerné : `jobsyfront/` (Next.js 16, React 19.2, Tailwind 4, framer-motion déjà installé). Aucun changement d'API.

## Décisions du porteur (13/12/2026)

- **D51** : l'accueil s'ouvre sur un **portail en 3D**, dans lequel on plonge en faisant défiler la page.
- **D52** : **chaque action du site reçoit une réponse animée**, courte et cohérente. Les grands moments ont leur propre scène. L'administration garde des animations sobres et fonctionnelles (décision 2 inchangée).
- **D53** : **la richesse passe avant le poids** : l'accueil peut s'alourdir et ralentir sur les téléphones d'entrée de gamme. Les tableaux de bord gardent le critère du lot 8c (utilisables en moins de 3 s en 4G).
- **D54** : **son au choix** : des sons courts du Système, coupés par défaut, avec un bouton pour les activer.

## Ce qui change par rapport au plan de refonte

| Avant (plan validé le 17/10/2026, lot 6b) | Maintenant |
|---|---|
| Un seul moment fort par écran : le balayage de 300 ms à l'apparition d'une fenêtre | Une réponse animée pour chaque action, et une scène pour chaque grand moment |
| Accueil sans animation d'apparition, pour le poids | Accueil ouvert par le portail en 3D |
| Animations coupées avec « réduire les animations » | Animations **réduites** : plus aucun déplacement, mais les changements de couleur et d'état qui confirment une action restent (WCAG 2.3.3) |

Inchangé : pas de photo, aucun chiffre, témoignage ni promesse inventés sur l'accueil (D38), contraste AA, 375 px, tutoiement dans l'espace candidat.

## L'idée

**Le portail est la promesse de Jobsy** : franchir un portail, c'est décrocher une mission à son rang. L'accueil le montre, le reste du site en garde la matière.

**Une seule matière** : la lumière du Système. Elle se trace (traits, contours, coches), elle balaie (l'apparition des fenêtres, déjà en place) et elle scelle (séquestre, certificat, contrat). Trois couleurs, déjà dans le thème :
- la lueur cyan pour l'information ;
- l'or pour une récompense ;
- le rose pour une alerte.

Pas de rebond, pas d'élasticité, pas de pluie de confettis.

## Jetons de mouvement (lot A0)

Dans `app/globals.css`, à côté de `--animate-systeme-balayage`.

| Jeton | Durée | Usage |
|---|---|---|
| `--duree-reflexe` | 120 ms | Réponse immédiate : appui, case cochée |
| `--duree-etat` | 200 ms | Changement d'état : onglet, filtre, survol |
| `--duree-fenetre` | 320 ms | Ouverture d'une fenêtre, d'un menu, d'une page |
| `--duree-scene` | 600 à 1 200 ms | Grand moment, une seule fois |

- **Arrivée** : `cubic-bezier(0.16, 1, 0.3, 1)`, une décélération franche.
- **Sortie** : environ deux fois plus courte que l'arrivée.
- **Boucles** : interdites, sauf deux cas :
  - l'« envoi en cours », qui s'arrête dès la réponse ;
  - le portail de l'accueil, qui s'arrête hors de l'écran et a un bouton pause.

Le lot A0 pose aussi :
- **un hook de préférences** : réduire les animations, économie de données (`Save-Data`), appareil lent (mesuré sur les premières images) ;
- **le moteur de son** (voir plus bas) ;
- **le catalogue `/systeme`** : il présente chaque animation, en mode normal et en mode réduit.

## Accueil : le portail (lot A1)

### La scène

| Temps | Ce qu'on voit |
|---|---|
| 0 s | La page est déjà lisible : la fenêtre « Le Système recrute. », ses deux boutons et la connexion sont du HTML. Derrière, le portail fixe en CSS est déjà là : anneau aux couleurs des rangs, tunnel, étoiles, grille |
| Après le chargement complet, au premier moment calme | La scène 3D se charge et remplace le portail fixe en fondu (800 ms), au même endroit et à la même taille |
| + 0 à 1,4 s | L'éveil : des particules sont aspirées vers le centre, en spirale, et la lumière du portail monte |
| + 0,3 à 1,8 s | La grille du Système s'allume au sol, depuis le portail |
| + 0,6 à 1,8 s | Un éclat fait le tour de l'anneau et allume une à une les lettres des rangs, de E à S |
| Ensuite | Un éclat plus discret toutes les 9 secondes ; les étoiles scintillent lentement (4 à 13 s) |
| En continu | Sur ordinateur, le portail se tourne vers la souris ; sur Android, il suit l'inclinaison du téléphone (quelques degrés) |
| Au défilement | La caméra se recentre, avance et traverse le portail. À la fin du haut de page, le tunnel se fond dans la nuit de la page, et les sections « Comment ça marche » prennent le relais |
| Clic sur « Je cherche des missions » | La caméra plonge dans le portail en 300 ms, puis la page d'inscription s'ouvre. La navigation n'attend jamais plus longtemps. En pause ou sans scène, le lien navigue tout de suite |

Les couleurs viennent de `RANGS_PAR_DEFAUT` (`lib/progression.ts`), donc des données réelles. La piste des motifs des tentures d'Abomey pour l'anneau reste à valider avec Gloria et des utilisateurs : sans validation, l'anneau porte seulement les lettres des rangs.

### Technique

- **Three.js** (0.187), chargé à la demande sur l'accueil seulement, après l'événement `load` puis un moment calme : 554 Ko bruts, **136 Ko compressés** avec la scène (accepté par D53). Il n'est pas préchargé, et les autres pages ne le chargent jamais (vérifié sur `/missions`, `/login`, `/register/candidats`).
- **Démarrage découpé** pour garder la page réactive : chaque étape lourde (lecture de three.js, contexte WebGL, compilation) dans sa propre tâche, shaders compilés en asynchrone (`compileAsync`), journaux de compilation relus en développement seulement. Ensuite, une image coûte 0,4 ms au fil principal.
- **Mesure Lighthouse mobile** de l'accueil (13 et 16/12/2026, banc local) :

  | | `main` (486d166), médiane de 3 | A1, médiane de 5 |
  |---|---|---|
  | Score | 93 | 87 |
  | LCP (le paragraphe de la fenêtre) | 3,11 s | 3,08 s |
  | Blocage (TBT) | 102 ms | 314 ms (229 à 631) |
  | Indice de vitesse | 1,21 s | 2,25 s (le fondu de la scène compte comme un changement visuel) |
  | JavaScript transféré | 230 Ko | 364 Ko |

  Le LCP de 3,1 s existait déjà avant A1 : la simulation de Lighthouse y compte l'appel à l'API des missions. À étudier à part.
- **Canvas décoratif** (`aria-hidden`), derrière le texte. Le texte reste du vrai HTML, lisible et indexable.
- **Qualité qui s'adapte** :
  - densité d'affichage plafonnée à 1,5 ;
  - si les premières images sont trop lentes, moins de particules, puis la version fixe.
- **Arrêt** quand le haut de page sort de l'écran ou que l'onglet est caché.
- **Bouton « Arrêter l'animation »** (WCAG 2.2.2 : un mouvement automatique de plus de 5 secondes doit pouvoir être arrêté). Le choix est gardé sur l'appareil.
- **iPhone** : l'inclinaison demande une autorisation. Le portail y reste donc face à l'écran : le glissement du doigt sert déjà à faire défiler la page, donc à plonger.
- **Version fixe**, sans WebGL : un portail dessiné en CSS (dégradés et anneau conique aux couleurs des rangs), sans aucun JavaScript. Elle s'affiche dans quatre cas :
  - « réduire les animations » est activé ;
  - le mode économie de données est actif ;
  - WebGL est absent ;
  - l'appareil est trop lent.
- **Aucun clignotement** de plus de 3 éclats par seconde (WCAG 2.3.1).

### Constat pendant A1 : flowbite écrase les variantes responsive

`globals.css` importe `flowbite`, c'est-à-dire le CSS précompilé complet de flowbite 4.0.2 (`dist/flowbite.min.css`). Ses utilitaires (`items-end`, `px-4`, `text-4xl`, `grid-cols-2`, `w-full`…) arrivent **après** les variantes `sm:`, `md:` et `lg:` de Tailwind, dans la même couche : sur un élément qui porte les deux, la valeur mobile gagne aussi sur grand écran.

- Correction du 17/12/2026 : `app/layout.tsx` importe aussi flowbite en JavaScript (`import 'flowbite'`), dans un composant serveur. Le lot flowbite devra vérifier ce que cet import envoie au navigateur.
- Mesure du 16/12/2026 : 37 paires en conflit dans 18 fichiers. Exemples sur l'accueil : le titre reste en `text-4xl` au lieu de `sm:text-5xl`, et la grille des rangs garde 2 colonnes au lieu de 6 (`lg:grid-cols-6`).
- A1 contourne pour son propre code avec `max-lg:` sur les valeurs mobiles.
- Même cause au lot A2 : les classes `hidden` et `contents` de flowbite écrasent `motion-reduce:hidden` et `motion-reduce:inline`. A2 contourne avec `[display:none]` et `[display:contents]`.
- flowbite impose aussi, en `!important`, le fond et le contour d'une case cochée (`currentColor`). Les cases du Système passent donc leur couleur par `color`.
- La vraie correction (retirer l'import ou le limiter au thème) touche tout le site : lot à part, avec régression complète et captures de chaque écran.

**Réglé le 27/12/2026** (branche `fix/front-flowbite-couches`) :
- Cause exacte : `flowbite.min.css` est déjà compilé par Tailwind 4, avec ses propres couches `theme`, `base` et `utilities`. Importé après Tailwind, son bloc d'utilitaires suivait celui du site. Ses classes de base passaient donc devant les variantes, et aussi devant des réglages plus fins : le `p-4` de flowbite annulait le `pb-24` de l'espace candidat (contenu sous la barre du téléphone) et le `pr-12` du champ de mot de passe (texte sous l'icône).
- Correction : `globals.css` importe Tailwind en trois parties (thème, base, utilitaires) et place flowbite avant les utilitaires du site. Le thème et la base de flowbite gardent leur place.
- Ce qui n'avait jamais été visible ne change pas : la police par défaut et les arrondis de flowbite restent (les réglages shadcn correspondants sont retirés de `@theme inline`), et les `md:p-2` des espaces candidat et administration sont retirés.
- Vérification : relevé des styles calculés de 30 écrans à 375, 768, 1 024 et 1 440 px, avant et après. Seuls changent les effets voulus ; aucune couleur, police ou arrondi ne bouge. Vérificateur `flowbite` dans la régression.
- `import 'flowbite'` de `app/layout.tsx` : il ne part pas dans le navigateur (composant serveur) et n'a aucun effet. Il peut être retiré plus tard.
- Les contournements des lots A1 et A2 (`max-lg:`, `[display:none]`, `[display:contents]`, couleur des cases par `color`) restent : ils ne gênent pas.

## La grammaire des actions (lot A2, dans le kit du Système)

Les écrans refaits utilisent le kit (`components/systeme/`) : en animant le kit, on anime tout le site d'un coup.

| Action | Réponse | Durée | Avec « réduire les animations » |
|---|---|---|---|
| Appui sur un bouton ou un lien | Le bouton s'enfonce légèrement et sa lueur s'intensifie | 120 ms | Lueur seule |
| Survol (ordinateur) | La lueur du contour monte. L'élément ne bouge pas, pour ne pas fuir sous la souris | 200 ms | Identique |
| Envoi en cours | Un trait d'énergie court sur le contour du bouton, jusqu'à la réponse | Tant que l'envoi dure | Contour fixe et texte « En cours… » |
| Succès | Le contour passe à l'or, une coche se trace, le message du Système glisse depuis le haut | 400 ms | Couleur et coche, sans glissement |
| Erreur | Le contour passe au rose et tremble deux fois de 4 px. Le focus va au message | 240 ms | Couleur seule |
| Champ refusé | Le trait sous le champ se colore en rose, et le message apparaît en fondu | 200 ms | Identique |
| Ouverture d'une fenêtre, d'un menu, du panneau « Plus » | La fenêtre grandit depuis le bouton qui l'ouvre, se découvre de haut en bas, puis le balayage passe | 320 ms, fermeture 180 ms | Fondu de 150 ms |
| Notification (react-hot-toast) | Habillée en message du Système, elle entre en glissant et se trace | 320 ms | Fondu |
| Liste qui apparaît | Les éléments arrivent l'un après l'autre, 40 ms d'écart, 6 au plus | 240 ms en tout | Tout d'un coup |
| Onglet ou filtre | L'indicateur glisse vers le nouvel onglet | 200 ms | Déplacement instantané |
| Chiffre qui change (XP, solde, jetons, vitalité) | Le chiffre compte jusqu'à sa nouvelle valeur. Les lecteurs d'écran n'annoncent que la valeur finale | 600 ms | Valeur directe |
| Barre de progression | Elle se remplit, avec une tête lumineuse | 600 ms | Remplissage direct |
| Case cochée, choix | La coche se trace | 120 ms | Coche directe |
| Chargement | Le squelette est parcouru d'un balayage lent, au lieu de clignoter | Tant que ça charge | Squelette fixe |

### Fait au lot A2 (17/12/2026)

- **Kit** : `BoutonSysteme` (appui, survol, envoi), `FiltresSysteme` (indicateur qui glisse), `ChiffreSysteme` (chiffre qui compte), `BarreProgression` (remplissage avec tête lumineuse), `NotificationsSysteme`, `CaseMenuSon`. Les classes `systeme-cascade`, `systeme-squelette` et `case-systeme` sont dans `globals.css`.
- **Fenêtres et menus** : la grammaire est posée dans les primitives `components/ui/dialog.tsx`, `dropdown-menu.tsx` et `sheet.tsx`. L'administration en profite donc dès maintenant, sans son : seules les fenêtres qui contiennent une fenêtre du Système jouent le son. Les menus sont désormais non modaux par défaut : en mode modal, une confirmation SweetAlert2 ouverte depuis un menu de l'administration rétablissait en se fermant le masquage posé par le menu, et toute la page restait cachée aux lecteurs d'écran (trouvé par la régression 8d).
- **Notifications** : un seul `Toaster`, dans `app/layout.tsx`. Avant, la racine et chaque espace avaient le leur : chaque notification existait deux fois dans la page et pouvait être annoncée deux fois. L'administration garde l'apparence d'origine jusqu'au lot A6.
- **Succès** : l'or, la coche tracée et le glissement passent par la notification. Le bouton revient à son état normal.
- **Erreur** : tout message `role="alert"` apparaît et tremble deux fois. Le déplacement du focus reste celui de chaque écran.
- **Champ refusé** : trait rouge sous le champ (`CLASSES_SAISIE`) ; tout message d'id en `-erreur` apparaît en fondu.
- **Chiffres** : le disponible du Trésor, les jetons et le solde de la guilde. L'XP et la vitalité comptent avec leurs scènes, aux lots A4 et A5.
- **Listes** : les listes de cartes des espaces candidat et entreprise. **Squelettes** : ceux de l'espace candidat. **Cases et choix** : toutes les cases hors administration.
- **Son du Système** : menu du compte (candidat, entreprise) et panneau « Plus » sur téléphone. Pas dans l'administration.
- **Catalogue** `/systeme` : section « Grammaire des actions », à essayer en mode normal et en mode réduit.

## Changements de page (lot A3)

- **View Transitions**, prises en charge par React 19.2 et Next.js 16. L'ancienne page sort en 150 ms, la nouvelle entre en 250 ms. La fenêtre principale garde sa place d'une page à l'autre.
- **Indicateur de l'entrée active** : il glisse dans la barre du bas sur téléphone et dans la barre latérale sur ordinateur.
- Un navigateur sans View Transitions change de page comme aujourd'hui.

### Fait au lot A3 (19/12/2026)

- **Aucun réglage, aucune dépendance** : Next.js 16.4 fournit `ViewTransition` de React. Deux composants dans `components/systeme/ChangementDePage.tsx` :
  - `ChangementDePage` entoure la zone principale (`main`) : espaces candidat et entreprise, accueil, pages publiques, connexion et inscription ;
  - `FenetrePrincipale` entoure la fenêtre de tête des pages publiques, de connexion et d'inscription : elle glisse de son ancienne place à la nouvelle en 320 ms.
- **Espaces connectés** : la zone de contenu garde sa place, l'en-tête et les barres ne bougent pas. Leurs fenêtres du Système ne glissent pas d'une page à l'autre : elles n'existent qu'une fois les données reçues, après le changement de page.
- **Ce qui flotte au-dessus** (barre du bas, en-tête public, panneaux, fenêtres, menus, notifications, SweetAlert2) reste devant la page pendant le changement. Sans cela, la photo de la page les recouvrait pendant 250 ms.
- **Indicateur** : `useIndicateur`, tiré de `FiltresSysteme`, place la pastille de la barre latérale (candidat, entreprise, administration) et le trait d'or de la barre du bas. Sur une page rangée dans « Plus », le trait va sur « Plus ».
- **Administration** : l'indicateur seulement, pas de transition de page (D52).
- **Fond des pages publiques** : il reste sombre entre deux pages. Il était blanc, d'où un éclair entre deux pages sombres.
- **Mode réduit** : fondu seul, et l'indicateur change de place sans glisser.
- **Limite de React** : le bouton « Précédent » du navigateur change de page sans animation.
- `app/login/layout.tsx` ne sert plus à rien : il rend la page telle quelle. À supprimer avec l'accord du porteur.

## Les grands moments (lots A4 et A5)

**Règles communes :**
- au plus 1,2 s ;
- un toucher, un clic ou Échap passe directement à l'état final ;
- jamais d'attente imposée avant l'action suivante ;
- une phrase annoncée aux lecteurs d'écran ;
- le focus va où il va déjà aujourd'hui.

### Candidat (lot A4)

| Moment | Écran | Scène | Son (si activé) |
|---|---|---|---|
| Rang de départ, après l'analyse du CV | QG | Des traits convergent et forgent l'emblème. La lettre du rang s'allume | Accord montant |
| Rang gagné | QG, fenêtre « Réévaluation » | L'ancien emblème se dissout en lumière et le nouveau se forge. L'XP compte, puis les portails ouverts par le rang s'allument | Arpège |
| Candidature envoyée | Portail de la mission | La fenêtre de candidature est aspirée dans un petit portail en 2D | Souffle |
| Invitation acceptée | Invitations | L'invitation se scelle en or | Carillon court |
| Mission validée | Missions en cours | +250 XP monte vers la barre de progression, et +10 jetons rejoignent le compteur | Carillon |
| Récompense versée | Trésor | Le sceau du séquestre se brise, et la récompense coule dans le solde, qui compte | Carillon grave |
| Certificat obtenu | Fin de l'examen | Le sceau s'imprime sur le certificat | Frappe |
| Révision réussie | Révision | La vitalité remonte jusqu'à 100 et la barre se remplit | Accord montant |
| Quête du jour accomplie | QG | La quête se coche et s'éteint en or | Clic |

### Fait au lot A4 (19/12/2026)

- **Une seule mécanique** pour tous les moments, `useScene` (`components/systeme/useScene.ts`) : elle pose `data-scene` sur la fenêtre pendant 1,2 s au plus, joue le son et écoute le toucher, le clic et Échap. Les animations n'existent que sous `[data-scene]` : l'état final est l'apparence normale, et le mode réduit n'en voit aucune.
- **Briques du kit**, en CSS, sans image ni dépendance : `EmblemeRang forge`, `SceauSysteme` (posé ou brisé), `SceauPose`, `PortailMini`, `Coche`, `AnnonceScene` (la phrase pour les lecteurs d'écran). `ChiffreSysteme` et `BarreProgression` savent partir de la valeur d'avant (`depuis`). Catalogue : `/systeme`, section « Grands moments ».
- **Une seule fois** : l'API ne dit pas ce que le candidat a déjà vu. L'appareil le retient (`lib/dejaVu.ts`, stockage local, jamais envoyé). Sur un appareil neuf, seules les missions et les récompenses des 30 derniers jours jouent leur scène. Si le stockage est refusé, aucune scène ne joue.
- **Seulement du vrai** : montants, XP, jetons et vitalité viennent de l'API, relus au moment de la scène pour la mission validée. Une quête n'est cochée que si les données prouvent qu'elle est faite : une offre expirée disparaît sans être fêtée.
- **Écarts avec le tableau** :
  - mission validée et récompense versée : l'entreprise agit, donc la scène joue à la visite suivante du candidat ;
  - rang de départ : la scène joue la première fois que le rang tiré du CV apparaît sur l'appareil, donc une fois aussi pour un candidat déjà inscrit ;
  - quête accomplie : la quête cochée reste affichée pendant toute la visite, puis disparaît ;
  - certificat : le sceau s'imprime à la première ouverture du certificat, puis il reste posé.
- **Son** : quatre sons ajoutés (accord montant, carillon court, récompense versée, clic). Si la page vient d'être chargée sans aucun geste, le navigateur retient le son : il est alors abandonné, au lieu de partir en retard au premier clic.
- **Réévaluation** : pendant la scène, Échap ou un toucher à côté montre l'état final ; la fenêtre ne se ferme qu'au geste suivant. « Continuer » ferme tout de suite.

### Entreprise (lot A5)

| Moment | Écran | Scène | Son (si activé) |
|---|---|---|---|
| Mission publiée | Création de mission | Un petit portail en 2D s'ouvre, puis la mission apparaît dans la liste | Souffle |
| Récompense sous séquestre | Suivi des recrutés | Le sceau se ferme sur le montant | Frappe |
| Candidat recruté (prise de service confirmée) | Suivi des recrutés | Le contrat se scelle | Frappe |
| Mission validée, paiement versé | Suivi des recrutés | Le sceau s'ouvre vers le candidat | Carillon grave |

### Fait au lot A5 (25/12/2026)

- **Même mécanique qu'au lot A4** (`useScene`) : 1,2 s au plus, un toucher, un clic ou Échap montre l'état final, aucune scène en mode réduit.
- **Pas de mémoire** : c'est l'entreprise qui agit, donc la scène joue juste après son action, une fois. Un rechargement ne la rejoue pas.
- **Une tuile marine**, à gauche de l'annonce, où le Système joue la scène (`components/dashboardEntreprise/guilde/SceneGuilde.tsx`) : les lueurs du kit sont faites pour un fond sombre, et l'espace entreprise est clair.
- **Mission publiée** : la liste est triée de la plus ancienne à la plus récente, la nouvelle carte arrive souvent hors de l'écran. La scène se joue donc en haut de la liste, dans l'annonce : le portail s'ouvre et une fiche en sort (`systeme-emergence`).
  - Le formulaire passe le titre à la liste en mémoire (`missions/publication.ts`).
  - La notification « Mission publiée. » disparaît : l'annonce la remplace, et `AnnonceScene` la fait lire aux lecteurs d'écran.
  - Une mission relancée joue la même scène.
- **Séquestre, contrat, paiement** : dans l'annonce de la page des recrutés, avec les mêmes phrases et le même focus qu'avant. Le montant s'ajoute sous la phrase.
  - Quand la prise de service bloque aussi la récompense, une seule scène joue (le contrat), et l'annonce donne le montant mis sous séquestre.
- **Écarts avec le tableau** :
  - la récompense payée par KkiaPay est garantie plus tard, par le webhook : pas de scène ;
  - paiement : la récompense part vers la droite, vers le nom du candidat (`--glisse`).
- **Sons** : ceux du tableau, déjà synthétisés aux lots A0 et A4 (souffle, frappe, notes graves). Aucun son ajouté.

### Administration (lot A6)

Pas de scène (D52). L'administration reçoit seulement la grammaire des actions : appui, envoi, succès, erreur, fenêtres, listes, chargement.

### Fait au lot A6 (27/12/2026)

- **Notifications de l'administration** : même mouvement que le reste du site (glissement depuis le haut, coche qui se trace, secousse d'une erreur), sur fond clair, avec un trait de couleur à gauche (vert, rouge ou marine). Pas de son.
- **Appui** : partout sur le site, un bouton ou un lien hors du kit s'enfonce à peine et fonce un peu (`globals.css`). Les boutons du kit (`bouton-systeme`) gardent leur propre réponse. En mode réduit, il fonce seulement.
- **Confirmations SweetAlert2** (administration, déconnexion) : elles s'ouvrent et se ferment comme les fenêtres du Système ; fondu en mode réduit.
- **Listes** : tableaux et cartes de l'administration arrivent en cascade (formations, modules, questions de l'examen, entreprises, candidats, logistique, retraits, soumissions, suivi des offres, chiffres du tableau de bord).
- **Envoi en cours** : les indicateurs qui tournent restent, c'est la version sobre. Les boutons qui attendent une réponse portent `aria-busy`, lu par les lecteurs d'écran.
- **Chargement** : le texte « Chargement du profil candidat… » ne clignote plus.
- **Pages publiques, connexion et inscription** : elles utilisaient déjà le kit ; leurs derniers boutons ordinaires reçoivent l'appui.

## Le son (lots A0, A1, A4 et A5)

- **Sons synthétisés en direct** par le navigateur (Web Audio), sans aucun fichier : 0 Ko, au lieu des 30 Ko annoncés.
- **Bouton « Son du Système »**, dans l'en-tête des pages publiques (fait au lot A1) et dans le menu du compte (lot A2) :
  - le son est coupé par défaut, et le choix est gardé sur l'appareil ;
  - le navigateur interdit de toute façon le son avant le premier geste du visiteur.
- **Usage** : seulement pour les grands moments et l'ouverture d'une fenêtre du Système. Un son discret accompagne aussi une erreur, jamais un simple appui. Volume bas.

## Lots

| Lot | Contenu | Taille | Dépend de |
|---|---|---|---|
| A0 | Fondations : jetons, utilitaires, hook de préférences, moteur de son et son bouton, catalogue `/systeme` | S | — |
| A1 | Accueil : portail en 3D, version fixe, bouton pause, son du portail | L | A0 |
| A2 | Grammaire des actions dans le kit : boutons, liens, fenêtres, messages, notifications, champs, barres, chiffres, listes, dialogues, menus | M | A0 |
| A3 | Changements de page et indicateur de navigation | S | A2 |
| A4 | Grands moments du candidat | L | A2 |
| A5 | Grands moments de l'entreprise | M | A2 |
| A6 | Administration, pages publiques, connexion et inscription : grammaire seule, et écrans hors du kit | M | A2 |

Ordre proposé : A0, A1, A2, A3, A4, A5, A6. Chaque lot a sa branche et sa PR, fusionnée par Gloria avec « Create a merge commit ».

## Vérification de chaque lot

- Types, build ; ESLint pas moins bon qu'avant.
- **Captures du mouvement**, en mode normal et en mode réduit : images clés de chaque animation, entrée et sortie, puis relecture du mouvement.
- axe sans violation ; 375 px et 1 280 px sans débordement ; aucune erreur dans la console.
- **Lighthouse mobile**, médiane de 3 passages, avant et après :
  - pour A1, sur l'accueil : le titre doit rester le premier grand élément affiché ;
  - pour A2 à A5, sur les tableaux de bord : moins de 3 s en 4G, comme au lot 8c.
- Processeur ralenti 4 fois dans Chrome, pour approcher un téléphone d'entrée de gamme.
- Régression complète sur le banc.
- **À faire par l'équipe** : un essai sur un vrai téléphone Android d'entrée de gamme. Je ne peux pas le faire moi-même.

## Risques

- **Téléphones modestes** : la 3D peut saccader. La qualité baisse d'elle-même, puis la version fixe prend le relais.
- **Lassitude** : une scène qui se répète devient une attente. Les scènes sont réservées aux grands moments, qui n'arrivent pas tous les jours, et les actions répétées gardent la grammaire courte.
- **Poids de l'accueil** : plus lourd (D53), mais le texte s'affiche avant la 3D, et les autres pages ne chargent pas Three.js.
- **Originalité** : aucune reprise de l'univers visuel d'un jeu existant. Le portail porte les rangs et les couleurs de Jobsy.
