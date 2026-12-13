# Plan : le Système s'anime

Statut : proposé le 13/12/2026, **à valider par le porteur**. Aucun code n'est écrit avant cette validation.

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
| 0 s | La page est déjà lisible : la fenêtre « Le Système recrute. », ses deux boutons et la connexion sont du HTML. Le titre reste le plus grand élément affiché en premier |
| Dès que le navigateur est libre | La scène 3D se charge derrière la fenêtre et apparaît en fondu |
| + 0,3 s | Un champ d'étoiles et une grille du Système s'allument dans la nuit |
| + 0,8 s | L'anneau du portail se trace : six segments aux couleurs des rangs, de E (gris) à S. Leurs lettres sont gravées dans l'anneau |
| + 1,4 s | Des particules sont aspirées vers le centre, en spirale, et de la lumière s'échappe du portail |
| En continu | Le portail suit le doigt, la souris ou l'inclinaison du téléphone (rotation de quelques degrés) |
| Au défilement | La caméra avance et traverse le portail. À la fin du haut de page, le tunnel se fond dans la nuit de la page, et les sections « Comment ça marche » prennent le relais |
| Clic sur « Je cherche des missions » | La caméra plonge dans le portail en 300 ms, puis la page d'inscription s'ouvre. La navigation n'attend jamais plus longtemps |

Les couleurs viennent de `RANGS_PAR_DEFAUT` (`lib/progression.ts`), donc des données réelles. La piste des motifs des tentures d'Abomey pour l'anneau reste à valider avec Gloria et des utilisateurs : sans validation, l'anneau porte seulement les lettres des rangs.

### Technique

- **Three.js**, chargé à la demande sur l'accueil seulement, après le premier affichage. Environ 130 à 160 Ko compressés de plus pour l'accueil (accepté par D53). Les autres pages ne le chargent jamais.
- **Canvas décoratif** (`aria-hidden`), derrière le texte. Le texte reste du vrai HTML, lisible et indexable.
- **Qualité qui s'adapte** :
  - densité d'affichage plafonnée à 1,5 ;
  - si les premières images sont trop lentes, moins de particules, puis la version fixe.
- **Arrêt** quand le haut de page sort de l'écran ou que l'onglet est caché.
- **Bouton « Arrêter l'animation »** (WCAG 2.2.2 : un mouvement automatique de plus de 5 secondes doit pouvoir être arrêté). Le choix est gardé sur l'appareil.
- **iPhone** : l'inclinaison demande une autorisation. On utilise donc le glissement du doigt à la place, sans demander l'autorisation.
- **Version fixe**, sans WebGL : un portail dessiné en CSS (dégradés et anneau conique aux couleurs des rangs), sans aucun JavaScript. Elle s'affiche dans quatre cas :
  - « réduire les animations » est activé ;
  - le mode économie de données est actif ;
  - WebGL est absent ;
  - l'appareil est trop lent.
- **Aucun clignotement** de plus de 3 éclats par seconde (WCAG 2.3.1).

## La grammaire des actions (lot A2, dans le kit du Système)

Les écrans refaits utilisent le kit (`components/systeme/`) : en animant le kit, on anime tout le site d'un coup.

| Action | Réponse | Durée | Avec « réduire les animations » |
|---|---|---|---|
| Appui sur un bouton ou un lien | Le bouton s'enfonce légèrement et sa lueur s'intensifie | 120 ms | Lueur seule |
| Survol (ordinateur) | La lueur du contour monte. L'élément ne bouge pas, pour ne pas fuir sous la souris | 200 ms | Identique |
| Envoi en cours | Un trait d'énergie court sur le contour du bouton, jusqu'à la réponse | Tant que l'envoi dure | Contour fixe et texte « Envoi… » |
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

## Changements de page (lot A3)

- **View Transitions**, prises en charge par React 19.2 et Next.js 16. L'ancienne page sort en 150 ms, la nouvelle entre en 250 ms. La fenêtre principale garde sa place d'une page à l'autre.
- **Indicateur de l'entrée active** : il glisse dans la barre du bas sur téléphone et dans la barre latérale sur ordinateur.
- Un navigateur sans View Transitions change de page comme aujourd'hui.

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

### Entreprise (lot A5)

| Moment | Écran | Scène | Son (si activé) |
|---|---|---|---|
| Mission publiée | Création de mission | Un petit portail en 2D s'ouvre, puis la mission apparaît dans la liste | Souffle |
| Récompense sous séquestre | Suivi des recrutés | Le sceau se ferme sur le montant | Frappe |
| Candidat recruté (prise de service confirmée) | Suivi des recrutés | Le contrat se scelle | Frappe |
| Mission validée, paiement versé | Suivi des recrutés | Le sceau s'ouvre vers le candidat | Carillon grave |

### Administration (lot A6)

Pas de scène (D52). L'administration reçoit seulement la grammaire des actions : appui, envoi, succès, erreur, fenêtres, listes, chargement.

## Le son (lots A0, A1, A4 et A5)

- **Sons synthétisés en direct** par le navigateur (Web Audio), sans aucun fichier : 0 Ko, au lieu des 30 Ko annoncés.
- **Bouton « Son du Système »**, dans le menu du compte et dans l'en-tête de l'accueil :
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
