<?php

/*
 * Formations de base de savoir-être (lot C1), proposées le 06/12/2026, à relire par l'équipe.
 * Lues par la migration 2026_12_06_100000_creer_formations_de_base, qui les crée inactives.
 * Pour chaque question, la bonne réponse est écrite en premier : la migration change l'ordre des choix.
 * Tutoiement, comme l'espace candidat. Apostrophes typographiques (’) pour éviter tout échappement.
 */
return [
    [
        'titre' => 'Savoir-être : bien se comporter en mission',
        'description' => 'Les bases attendues par toutes les entreprises : arriver à l’heure, soigner sa tenue, bien communiquer avec son responsable. Formation de base de Jobsy.',
        'competences' => ['Ponctualité', 'Tenue professionnelle', 'Communication'],
        'xp' => 100,
        'modules' => [
            [
                'titre' => 'Arriver à l’heure',
                'description' => 'Pourquoi la ponctualité compte, et comment ne jamais être en retard.',
                'lecons' => [[
                    'titre' => 'Être à l’heure, c’est tenir parole',
                    'minutes' => 5,
                    'contenu' => '<h3>Être à l’heure, c’est tenir parole</h3>'
                        . '<p>Quand une entreprise te confie une mission, elle organise sa journée autour de toi. Un retard bloque toute l’équipe et fait perdre de l’argent. La ponctualité est souvent la première chose qu’un recruteur retient.</p>'
                        . '<h3>Prépare-toi la veille</h3>'
                        . '<ul><li>Vérifie l’adresse et l’heure du rendez-vous dans Jobsy.</li><li>Prévois ton trajet (zémidjan, taxi, bus) et garde une marge d’au moins 30 minutes.</li><li>Prépare tes affaires et charge ton téléphone.</li></ul>'
                        . '<h3>Si tu vas être en retard</h3>'
                        . '<ul><li>Préviens ton contact <strong>avant</strong> l’heure du rendez-vous, pas après.</li><li>Dis la vérité et donne une heure d’arrivée réaliste.</li><li>À ton arrivée, excuse-toi simplement et mets-toi au travail.</li></ul>'
                        . '<p>Le jour du rendez-vous, une fois sur place, signale ton arrivée dans Jobsy : l’entreprise sait que tu es là.</p>',
                ]],
                'quiz' => [
                    ['Ton rendez-vous est à 8 h et le trajet dure 40 minutes. À quelle heure pars-tu ?', ['À 6 h 50', 'À 7 h 20', 'À 7 h 45']],
                    ['Tu vas arriver en retard. Quand préviens-tu ton contact ?', ['Avant l’heure du rendez-vous', 'Une fois arrivé sur place', 'Jamais, si le retard est court']],
                    ['Pourquoi un retard pose-t-il problème à l’entreprise ?', ['Il bloque l’organisation de l’équipe', 'Il n’a aucun effet si le travail est fait', 'Il ne gêne que la personne en retard']],
                    ['Que fais-tu la veille d’une mission ?', ['Je vérifie l’adresse, l’heure et mon trajet', 'J’attends le matin pour regarder l’adresse', 'Je demande à un ami d’y aller à ma place']],
                    ['Que fais-tu dans Jobsy le jour du rendez-vous, une fois sur place ?', ['Je signale mon arrivée', 'Je demande ma récompense', 'Je refuse l’offre']],
                ],
            ],
            [
                'titre' => 'La tenue et la présentation',
                'description' => 'Une tenue propre et adaptée, l’hygiène, le téléphone pendant le travail.',
                'lecons' => [[
                    'titre' => 'Une tenue adaptée à la mission',
                    'minutes' => 5,
                    'contenu' => '<h3>La première impression</h3>'
                        . '<p>Avant même que tu parles, ta tenue dit si tu prends la mission au sérieux. Elle n’a pas besoin d’être chère : elle doit être propre, en bon état et adaptée au travail.</p>'
                        . '<h3>Adapter sa tenue</h3>'
                        . '<ul><li>Lis les consignes de l’offre : certaines entreprises fournissent un uniforme ou demandent une couleur précise.</li><li>Pour la manutention ou la logistique : des chaussures fermées et des vêtements dans lesquels tu bouges facilement.</li><li>Pour l’accueil, la vente ou un événement : une tenue soignée et sobre.</li></ul>'
                        . '<h3>L’hygiène</h3>'
                        . '<ul><li>Douche, ongles propres, cheveux coiffés.</li><li>Pas de parfum trop fort : certains clients y sont sensibles.</li></ul>'
                        . '<h3>Le téléphone</h3>'
                        . '<p>Pendant la mission, ton téléphone reste en silencieux. Tu le consultes pendant les pauses, sauf si ton responsable te demande de rester joignable.</p>',
                ]],
                'quiz' => [
                    ['L’offre demande une tenue noire. Que fais-tu ?', ['Je viens en noir, comme demandé', 'Je viens avec ma tenue préférée', 'Je demande à l’entreprise de changer la consigne']],
                    ['Pour une mission de manutention, quelles chaussures choisis-tu ?', ['Des chaussures fermées', 'Des sandales légères', 'Des chaussures neuves à talons']],
                    ['Ton téléphone sonne pendant que tu sers un client. Que fais-tu ?', ['Je le mets en silencieux dès que possible et je continue', 'Je réponds rapidement', 'Je demande au client d’attendre']],
                    ['Une bonne tenue de mission doit surtout être…', ['Propre, en bon état et adaptée au travail', 'Chère et à la mode', 'Très colorée pour qu’on me remarque']],
                    ['Quand consultes-tu ton téléphone pendant une mission ?', ['Pendant les pauses, sauf consigne contraire', 'Quand je m’ennuie', 'Toutes les dix minutes']],
                ],
            ],
            [
                'titre' => 'Communiquer avec son responsable',
                'description' => 'Écouter les consignes, vérifier qu’on a compris, signaler un problème, recevoir une remarque.',
                'lecons' => [[
                    'titre' => 'Écouter, comprendre, signaler',
                    'minutes' => 6,
                    'contenu' => '<h3>Écouter les consignes</h3>'
                        . '<p>Au début de la mission, ton responsable t’explique le travail. Écoute jusqu’au bout, sans l’interrompre, et note les points importants si besoin.</p>'
                        . '<h3>Vérifier que tu as compris</h3>'
                        . '<p>Répète la consigne avec tes mots : « Si j’ai bien compris, je range les cartons par taille, puis je les étiquette ? » Mieux vaut poser une question que refaire tout le travail.</p>'
                        . '<h3>Signaler un problème</h3>'
                        . '<ul><li>Un produit cassé, un outil qui manque, un client qui se plaint : préviens ton responsable tout de suite.</li><li>Dis les faits, calmement, sans accuser personne.</li><li>Ne cache jamais une erreur : découverte plus tard, elle coûte plus cher.</li></ul>'
                        . '<h3>Recevoir une remarque</h3>'
                        . '<p>Une remarque n’est pas une attaque. Écoute, remercie, et corrige. C’est comme ça qu’on progresse, et qu’une entreprise a envie de te rappeler.</p>',
                ]],
                'quiz' => [
                    ['Tu n’as pas bien compris une consigne. Que fais-tu ?', ['Je pose la question ou je reformule la consigne', 'Je fais comme je pense', 'J’attends que quelqu’un d’autre le fasse']],
                    ['Tu casses un objet par accident. Que fais-tu ?', ['Je préviens tout de suite mon responsable', 'Je le cache pour éviter les ennuis', 'J’attends la fin de la journée pour en parler']],
                    ['Ton responsable te fait une remarque sur ton travail. Quelle est la bonne réaction ?', ['J’écoute, je remercie et je corrige', 'Je me justifie longuement', 'Je quitte la mission']],
                    ['Pendant que ton responsable explique le travail, tu…', ['Écoutes jusqu’au bout', 'L’interromps pour gagner du temps', 'Regardes ton téléphone']],
                    ['Pour signaler un problème, la meilleure façon est de…', ['Dire les faits calmement, sans accuser', 'Accuser un collègue', 'En parler aux clients']],
                ],
            ],
        ],
        'examen' => [
            ['Ton trajet dure 30 minutes et tu commences à 9 h. Quand pars-tu au plus tard ?', ['À 8 h', 'À 8 h 30', 'À 8 h 50']],
            ['Tu seras en retard de 20 minutes. Que fais-tu ?', ['Je préviens mon contact avant l’heure et je donne une heure réaliste', 'Je ne dis rien et j’arrive', 'Je n’y vais pas']],
            ['L’entreprise fournit un uniforme. Tu…', ['Le portes comme demandé', 'Le portes seulement s’il te plaît', 'Gardes ta propre tenue']],
            ['Pour une mission en entrepôt, la tenue la plus adaptée est…', ['Des vêtements confortables et des chaussures fermées', 'Une tenue de soirée', 'Des sandales et un short court']],
            ['Une consigne te semble floue. Quelle phrase utilises-tu ?', ['« Si j’ai bien compris, je dois… ? »', '« Je ferai comme d’habitude. »', '« Ce n’est pas mon problème. »']],
            ['Tu découvres un carton abîmé dans le stock. Tu…', ['Le signales à ton responsable', 'Le caches derrière les autres', 'Le jettes sans rien dire']],
            ['Pendant la mission, ton téléphone est…', ['En silencieux, consulté aux pauses', 'Toujours dans ta main', 'Posé sur le comptoir, sonnerie à fond']],
            ['Pourquoi accepter une remarque aide-t-il ta carrière ?', ['Tu progresses et l’entreprise a envie de te rappeler', 'Cela n’aide pas', 'Pour que le responsable se taise']],
        ],
    ],
    [
        'titre' => 'Savoir-être : accueillir et servir les clients',
        'description' => 'Accueillir chaque client, rester calme face à un client mécontent, être honnête avec l’argent et discret avec les informations. Formation de base de Jobsy.',
        'competences' => ['Accueil client', 'Politesse', 'Honnêteté'],
        'xp' => 100,
        'modules' => [
            [
                'titre' => 'Bien accueillir un client',
                'description' => 'Saluer, respecter, écouter avant de répondre, prendre congé.',
                'lecons' => [[
                    'titre' => 'Les gestes qui font la différence',
                    'minutes' => 5,
                    'contenu' => '<h3>Saluer en premier</h3>'
                        . '<p>Un client se souvient de la façon dont il a été reçu. Regarde-le, souris et salue-le dès qu’il arrive, même si tu es occupé : « Bonjour, je suis à vous dans un instant. »</p>'
                        . '<h3>Le respect</h3>'
                        . '<ul><li>Vouvoie les clients, sauf s’ils te demandent le contraire.</li><li>Parle clairement, sans crier.</li><li>Si le client parle mieux une langue que tu connais aussi (fon, yoruba, mina, anglais…), propose-la : il se sentira bien accueilli.</li></ul>'
                        . '<h3>Écouter avant de répondre</h3>'
                        . '<p>Laisse le client expliquer ce qu’il cherche. Pose une question si besoin, puis réponds. Si tu ne sais pas, dis-le et va chercher quelqu’un qui sait : n’invente jamais une réponse.</p>'
                        . '<h3>Prendre congé</h3>'
                        . '<p>Remercie le client et salue-le quand il part : « Merci, bonne journée ! »</p>',
                ]],
                'quiz' => [
                    ['Un client arrive pendant que tu ranges. Que fais-tu ?', ['Je le salue tout de suite et je lui dis que j’arrive', 'Je finis de ranger sans le regarder', 'J’attends qu’il me parle']],
                    ['Par défaut, comment t’adresses-tu à un client ?', ['Je le vouvoie', 'Je le tutoie', 'Je l’appelle « mon frère » ou « ma sœur »']],
                    ['Un client te pose une question dont tu ne connais pas la réponse. Tu…', ['Le dis et vas chercher quelqu’un qui sait', 'Inventes une réponse', 'Changes de sujet']],
                    ['Le client parle fon et tu le parles aussi. Que fais-tu ?', ['Je lui propose de parler fon', 'Je refuse de parler fon', 'Je fais semblant de ne pas comprendre']],
                    ['Quand le client s’en va, tu…', ['Le remercies et le salues', 'Ne dis rien', 'Retournes à ton téléphone']],
                ],
            ],
            [
                'titre' => 'Le client mécontent',
                'description' => 'Rester calme, écouter, chercher une solution, passer la main quand il le faut.',
                'lecons' => [[
                    'titre' => 'Rester calme et trouver une solution',
                    'minutes' => 6,
                    'contenu' => '<h3>Ne pas le prendre pour soi</h3>'
                        . '<p>Un client mécontent est souvent en colère contre une situation, pas contre toi. Reste calme : si tu t’énerves, le problème grossit.</p>'
                        . '<h3>La méthode en quatre temps</h3>'
                        . '<ol><li><strong>Écouter</strong> sans couper la parole.</li><li><strong>Reconnaître</strong> le problème : « Je comprends, c’est gênant. »</li><li><strong>Chercher une solution</strong> dans ce que tu as le droit de faire.</li><li><strong>Passer la main</strong> à ton responsable si la solution dépasse ton rôle.</li></ol>'
                        . '<h3>Ce qu’il ne faut jamais faire</h3>'
                        . '<ul><li>Hausser le ton, insulter, menacer.</li><li>Promettre un remboursement ou une remise sans l’accord de ton responsable.</li><li>Filmer ou publier la dispute sur les réseaux sociaux.</li></ul>',
                ]],
                'quiz' => [
                    ['Un client crie parce que sa commande est en retard. Que fais-tu d’abord ?', ['Je l’écoute sans lui couper la parole', 'Je crie plus fort pour me faire entendre', 'Je pars']],
                    ['Le client demande un remboursement, et tu n’as pas le droit de le décider. Tu…', ['Appelles ton responsable', 'Promets le remboursement pour le calmer', 'Refuses sèchement']],
                    ['Quelle phrase montre que tu reconnais le problème ?', ['« Je comprends, c’est gênant. »', '« Ce n’est pas ma faute. »', '« Calmez-vous ! »']],
                    ['Un client mécontent est surtout en colère contre…', ['La situation', 'Toi personnellement', 'Toute l’entreprise, pour toujours']],
                    ['Peux-tu filmer une dispute avec un client pour la publier ?', ['Non, jamais', 'Oui, si le client a tort', 'Oui, pour te défendre en ligne']],
                ],
            ],
            [
                'titre' => 'Honnêteté et discrétion',
                'description' => 'L’argent, les produits de l’entreprise, les informations et les cadeaux.',
                'lecons' => [[
                    'titre' => 'L’argent, les produits et les informations',
                    'minutes' => 6,
                    'contenu' => '<h3>L’argent</h3>'
                        . '<ul><li>Compte la monnaie devant le client.</li><li>Ne mélange jamais ton argent avec celui de la caisse.</li><li>Une erreur de caisse ? Signale-la tout de suite à ton responsable.</li></ul>'
                        . '<h3>Les produits</h3>'
                        . '<p>Les produits de l’entreprise ne sont pas à toi, même abîmés ou périmés : tu ne prends rien sans l’autorisation claire de ton responsable.</p>'
                        . '<h3>Les informations</h3>'
                        . '<ul><li>Ce que tu vois ou entends pendant la mission reste dans l’entreprise : prix, clients, chiffres, problèmes internes.</li><li>Pas de photo ni de vidéo des lieux, des clients ou des documents sans autorisation.</li></ul>'
                        . '<h3>Les cadeaux</h3>'
                        . '<p>Un client veut te donner un pourboire ou un cadeau ? Respecte la règle de l’entreprise ; dans le doute, demande à ton responsable.</p>',
                ]],
                'quiz' => [
                    ['Tu rends la monnaie à un client. Comment fais-tu ?', ['Je la compte devant lui', 'Je la donne vite sans compter', 'Je garde les petites pièces']],
                    ['Un produit abîmé va être jeté. Peux-tu le prendre ?', ['Seulement avec l’autorisation de mon responsable', 'Oui, puisqu’il sera jeté', 'Oui, si personne ne voit']],
                    ['Ta caisse a 500 FCFA de trop en fin de journée. Tu…', ['Le signales à ton responsable', 'Gardes la différence', 'Ne dis rien']],
                    ['Peux-tu publier sur tes réseaux une photo des clients de la boutique ?', ['Non, pas sans autorisation', 'Oui, si les clients sourient', 'Oui, si je floute le décor']],
                    ['Un client t’offre un pourboire. Que fais-tu ?', ['Je respecte la règle de l’entreprise, ou je demande à mon responsable', 'Je le cache', 'Je demande plus']],
                ],
            ],
        ],
        'examen' => [
            ['Le premier geste quand un client arrive est de…', ['Le saluer avec un sourire', 'Finir d’abord ce que tu fais', 'Lui demander ce qu’il veut acheter']],
            ['Un client t’insulte. Tu…', ['Restes calme et appelles ton responsable si besoin', 'Réponds par une insulte', 'Le filmes']],
            ['Tu ne connais pas le prix d’un produit. Tu…', ['Vérifies ou demandes à un collègue', 'Donnes un prix au hasard', 'Dis que le produit n’est pas à vendre']],
            ['Promettre une remise sans l’accord de ton responsable est…', ['Interdit', 'Conseillé pour calmer le client', 'Obligatoire']],
            ['En fin de mission, il manque de l’argent dans ta caisse. Tu…', ['Le signales tout de suite', 'Complètes avec ton argent sans rien dire', 'Pars sans rien dire']],
            ['Les prix et la liste des clients de l’entreprise sont…', ['Des informations à garder pour soi', 'Des informations à partager avec ses amis', 'Des informations publiques']],
            ['La bonne façon de s’adresser à une cliente que tu ne connais pas est…', ['« Bonjour madame, je peux vous aider ? »', '« Eh toi, tu veux quoi ? »', '« Attends ! »']],
            ['Quand le client s’en va, tu dis…', ['« Merci, bonne journée ! »', 'Rien', '« Enfin ! »']],
        ],
    ],
    [
        'titre' => 'Les essentiels d’une mission Jobsy',
        'description' => 'De l’offre à la récompense : se préparer, travailler en sécurité, bien finir sa mission et construire sa réputation sur Jobsy. Formation de base de Jobsy.',
        'competences' => ['Sécurité au travail', 'Organisation', 'Fiabilité'],
        'xp' => 100,
        'modules' => [
            [
                'titre' => 'Avant la mission',
                'description' => 'Lire l’offre, n’accepter que ce qu’on peut tenir, se préparer, signaler son arrivée.',
                'lecons' => [[
                    'titre' => 'De l’offre au premier jour',
                    'minutes' => 6,
                    'contenu' => '<h3>Lire l’offre en entier</h3>'
                        . '<p>L’offre te donne le lieu, la date, l’heure, le contact et la récompense. Lis tout avant de répondre : si une information manque ou si tu as un doute, pose la question avant d’accepter.</p>'
                        . '<h3>N’accepter que ce que tu peux tenir</h3>'
                        . '<p>Accepter une offre, c’est un engagement. Si tu n’es pas sûr d’être disponible, refuse : c’est mieux qu’une absence le jour même, qui abîme ta réputation.</p>'
                        . '<h3>La veille</h3>'
                        . '<ul><li>Note l’adresse et le nom du contact.</li><li>Prévois ton trajet avec une marge.</li><li>Prépare ta pièce d’identité si l’entreprise la demande.</li></ul>'
                        . '<h3>Le jour du rendez-vous</h3>'
                        . '<p>Une fois sur place, signale ton arrivée dans Jobsy : c’est possible à partir du jour du rendez-vous. L’entreprise sait que tu es là.</p>'
                        . '<h3>La récompense</h3>'
                        . '<p>Quand l’entreprise finance la mission, ta récompense est scellée dans ton Trésor. Elle t’est versée à la validation de la mission, commission Jobsy déduite.</p>',
                ]],
                'quiz' => [
                    ['Une information manque dans l’offre (l’heure de fin). Que fais-tu ?', ['Je pose la question avant d’accepter', 'J’accepte et je verrai sur place', 'Je refuse sans rien demander']],
                    ['Tu n’es pas sûr d’être libre le jour de la mission. Tu…', ['Refuses l’offre', 'Acceptes et préviens au dernier moment si besoin', 'Acceptes et n’y vas pas']],
                    ['Quand peux-tu signaler ton arrivée dans Jobsy ?', ['À partir du jour du rendez-vous, une fois sur place', 'Dès que j’accepte l’offre', 'La veille au soir']],
                    ['Quand ta récompense t’est-elle versée ?', ['À la validation de la mission par l’entreprise', 'Dès que j’accepte l’offre', 'Au début de la mission']],
                    ['Une absence sans prévenir le jour de la mission…', ['Abîme ta réputation', 'N’a aucune conséquence', 'Est normale si tu étais fatigué']],
                ],
            ],
            [
                'titre' => 'Travailler en sécurité',
                'description' => 'Les consignes, les charges lourdes, les équipements, ce qu’on ne sait pas faire, l’accident.',
                'lecons' => [[
                    'titre' => 'Ta sécurité d’abord',
                    'minutes' => 6,
                    'contenu' => '<h3>Les consignes de sécurité</h3>'
                        . '<p>Chaque lieu a ses règles : zones interdites, équipements à porter, sorties de secours. Écoute-les dès le début et respecte-les, même si tu es pressé.</p>'
                        . '<h3>Porter une charge sans se blesser</h3>'
                        . '<ul><li>Approche-toi de la charge, pieds écartés.</li><li>Plie les genoux et garde le dos droit.</li><li>Soulève avec les jambes, la charge près du corps.</li><li>Trop lourd ? Demande de l’aide ou un chariot.</li></ul>'
                        . '<h3>Les équipements</h3>'
                        . '<p>Gants, chaussures de sécurité, gilet : si l’entreprise en fournit, porte-les. Si tu penses qu’il en manque un pour faire le travail sans risque, dis-le avant de commencer.</p>'
                        . '<h3>Ne pas faire ce qu’on ne sait pas faire</h3>'
                        . '<p>Une machine, un outil ou un véhicule que tu ne connais pas ? Ne l’utilise pas sans formation et sans autorisation.</p>'
                        . '<h3>En cas d’accident</h3>'
                        . '<p>Arrête-toi, mets-toi en sécurité, et préviens ton responsable tout de suite, même pour une petite blessure.</p>',
                ]],
                'quiz' => [
                    ['Pour soulever un carton lourd, tu…', ['Plies les genoux et gardes le dos droit', 'Te penches en avant, jambes tendues', 'Le tires d’un coup sec']],
                    ['Le carton est trop lourd pour toi seul. Tu…', ['Demandes de l’aide ou un chariot', 'Le portes quand même', 'Le laisses tomber']],
                    ['L’entreprise fournit des gants pour la mission. Tu…', ['Les portes', 'Les portes seulement quand le responsable regarde', 'Les ranges dans ton sac']],
                    ['On te demande d’utiliser une machine que tu ne connais pas. Tu…', ['Dis que tu ne sais pas t’en servir et demandes une formation', 'Essaies quand même', 'Regardes une vidéo sur ton téléphone et tu te lances']],
                    ['Tu te coupes légèrement à la main. Tu…', ['Préviens ton responsable tout de suite', 'Continues sans rien dire', 'Rentres chez toi sans prévenir']],
                ],
            ],
            [
                'titre' => 'Bien finir sa mission',
                'description' => 'Finir le travail, le dire, demander un retour, construire sa réputation.',
                'lecons' => [[
                    'titre' => 'Finir, faire valider, être recommandé',
                    'minutes' => 5,
                    'contenu' => '<h3>Finir le travail</h3>'
                        . '<p>Avant de partir, vérifie que tout ce qui était demandé est fait. Range ton poste et rends le matériel prêté.</p>'
                        . '<h3>Le dire</h3>'
                        . '<p>Préviens ton responsable que tu as terminé, et indique dans Jobsy que la mission est terminée. L’entreprise peut alors la valider, ce qui débloque ta récompense.</p>'
                        . '<h3>Demander un retour</h3>'
                        . '<p>Demande simplement : « Qu’est-ce que je peux améliorer ? » Les entreprises apprécient, et tu progresses.</p>'
                        . '<h3>Ta réputation</h3>'
                        . '<p>Après chaque mission, l’entreprise donne une note. Avec ta ponctualité et tes formations certifiées, elle forme ta réputation dans Jobsy : c’est ce qui donne envie aux recruteurs de te proposer d’autres missions.</p>',
                ]],
                'quiz' => [
                    ['Avant de quitter la mission, tu…', ['Vérifies que tout est fait et ranges ton poste', 'Pars dès que l’heure est passée', 'Laisses le matériel sur place sans rien dire']],
                    ['Ta mission est terminée. Que fais-tu dans Jobsy ?', ['J’indique que la mission est terminée', 'Je supprime mon compte', 'Rien, l’entreprise devinera']],
                    ['Qu’est-ce qui débloque ta récompense ?', ['La validation de la mission par l’entreprise', 'Mon arrivée sur place', 'Un message au service client']],
                    ['Pourquoi demander un retour à ton responsable ?', ['Pour progresser et montrer ton sérieux', 'Pour obtenir tout de suite une augmentation', 'Ce n’est pas utile']],
                    ['Qu’est-ce qui forme ta réputation dans Jobsy ?', ['Les notes des entreprises, ta ponctualité et tes formations', 'Le nombre de tes amis', 'Le nombre de fois où tu te connectes']],
                ],
            ],
        ],
        'examen' => [
            ['Accepter une offre de mission, c’est…', ['Un engagement à tenir', 'Une simple curiosité', 'Une option que l’on peut oublier']],
            ['Le jour de la mission, une fois sur place, tu…', ['Signales ton arrivée dans Jobsy', 'Attends qu’on vienne te chercher', 'Demandes ta récompense']],
            ['Pour porter une charge lourde, la bonne position est…', ['Genoux pliés, dos droit, charge près du corps', 'Jambes tendues, dos penché', 'Bras tendus, loin du corps']],
            ['Il manque un équipement de sécurité pour faire le travail. Tu…', ['Le dis avant de commencer', 'Commences quand même', 'Pars sans prévenir']],
            ['On te demande de déplacer un véhicule, et tu n’as pas le permis. Tu…', ['Refuses poliment et le signales', 'Le conduis quand même', 'Demandes à un passant']],
            ['Ta récompense est scellée quand…', ['L’entreprise finance la mission', 'Tu acceptes l’offre', 'Tu signales ton arrivée']],
            ['La mission est finie. Pour être payé, il faut que…', ['L’entreprise valide la mission', 'Tu attendes un mois', 'Tu envoies un message à tes amis']],
            ['Une bonne réputation sur Jobsy t’apporte…', ['Plus de propositions de missions', 'Rien de particulier', 'Une amende']],
        ],
    ],
];
