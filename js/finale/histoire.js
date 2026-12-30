/* ============================================================
   js/finale/histoire.js — LE PROCÈS DU COOKIE SACRÉ (la fin du jeu) : tous les textes et le déroulé des scènes. C'est ICI qu'on change une réplique.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   COMMENT ÇA S'ÉCRIT (rien d'autre à toucher pour changer l'histoire) :
     ['qui', "ce qu'il dit"]                 une réplique
     ['qui', "ce qu'il dit", { cri: 1 }]     la même en GROS (les cris, les moments forts)
     ['narr', "..."]                         le narrateur
     { fx: 'nuit' }                          un effet (voir finEffet dans finale.js)
   « qui » = l'id d'un pote (coco, lawisse, mm, callipyge, berline = Perline, elais, camille, emma, lilie, noe = Magir, tristan, noah, naomi,
   sinclair = Saint-Pierre), ou griz (Grizonnet), gloagen, papa (le Papa de Sinclair), mamie, petit (Grizonnet enfant).
   Les tics de Grizonnet, à garder : « je pars en mission » quand il va quelque part, des 6, des 7, des 67 et des 6,7 dans tous ses
   exemples, des démonstrations de Maths Expert que personne ne comprend. Il a séparé Magir et Coco en début d'année.
   ===================================================================== */
const FIN_NOMS = { griz: 'Monsieur Grizonnet', gloagen: 'Monsieur Gloagen', papa: 'Le Papa de Sinclair', mamie: 'Sa grand-mère', suspect: 'Le suspect', petit: 'Grizonnet, 7 ans' };

const FIN_HISTOIRE = {
  /* ---------- PROLOGUE : la nuit tombe d'un coup ---------- */
  prologue: [
    ['narr', "La bande est au complet autour du Grand Feu. Les six indices sont dans le dossier. Il ne manque plus qu'un nom."],
    ['mm', "Je peux craquer l'allumette ? Dites oui. J'ai veillé six mois pour ça."],
    ['emma', "Formidable. Quatorze personnes qui se regardent de travers autour d'un tas de bois. J'adore les fêtes."],
    ['lawisse', "Précision pour le registre : on est revenus jouer avec toi, Coco. On n'a pas dit qu'on te croyait."],
    ['coco', "Ce soir, vous allez me croire. Parce que ce soir, je sais qui c'est."],
    { fx: 'nuit' },
    ['narr', "D'un coup, la nuit tombe. Et toutes les montres affichent la même heure : 22h13."],
    { fx: 'note' },
    ['naomi', "...C'est la note. La même que ce soir-là."],
    ['noah', "Et juste après la note... il y a eu la bouchée."],
    ['tristan', "Ce n'était PAS dans le plan !", { cri: 1 }],
    { fx: 'suspects' },
    ['narr', "Trois silhouettes sortent de l'ombre. Les trois que les indices n'arrivent pas à départager."]
  ],

  /* ---------- ACTE 1 : le tribunal ---------- */
  tribunal: [
    ['coco', "Le Tribunal du Cookie Sacré est ouvert. Monsieur Gloagen, vous d'abord."],
    ['gloagen', "MOI ?! Mais enfin, j'étais boulanger ! Je faisais du PAIN ! Des baguettes ! Je n'ai pas touché un cookie de ma vie !", { cri: 1 }],
    ['lilie', "Il transpire de la farine. C'est pas possible."],
    ['gloagen', "C'est un réflexe professionnel ! Et puis je suis prof d'histoire : la Révolution a commencé pour du pain, pas pour des cookies !"],
    ['coco', "Papa de Sinclair ?"],
    ['papa', "Le soir du Vendredi 13, je lisais « Devenir un mâle Alpha en dix leçons ». Chapitre 4 : un Alpha ne mange pas un cookie en cachette."],
    ['sinclair', "Papa... tu lis ça aux toilettes depuis le mois de mars."],
    ['papa', "Un Alpha lit où il veut, fiston."],
    ['coco', "Monsieur Grizonnet ?"],
    ['griz', "Moi ? J'écoutais. Passionnant. Tiens, pendant qu'on y est, un petit exemple : soit un cookie de 67 grammes..."],
    ['noe', "Oh non. Ça recommence."],
    ['coco', "Ça te rappelle quelqu'un, Magir ?"],
    ['noe', "Il nous a séparés en septembre. Toi au fond à gauche, moi au fond à droite. Parce qu'on « faisait n'importe quoi »."],
    ['coco', "On faisait n'importe quoi."],
    ['noe', "...Ouais. Mais quand même."],
    ['griz', "Deux variables bruyantes, on les éloigne. Démonstration : Magir en place 6, Coco en place 7. Par passage à la limite, 6 et 7 ne cohabitent pas. CQFD."],
    ['emma', "Je n'ai rien compris. Et pourtant je comprends tout."],
    ['griz', "C'est normal, c'est du Maths Expert. Personne ne comprend. Il m'arrive de me perdre moi-même."],
    ['tristan', "Monsieur, vous étiez où à 22h13 ?"],
    ['griz', "À 22h13 ? J'étais parti en mission. Un petit chemin de 6,7 kilomètres. Très instructif."]
  ],

  /* ---------- ACTE 2 : l'accusation ---------- */
  question: ['narr', "Les trois attendent. Treize paires d'yeux se tournent vers Coco. Qui a mangé le Cookie Sacré ?"],
  // Les cartes des suspects (le texte de la carte)
  cartes: {
    griz:    "Le prof de Maths Expert, avec des tas de chemins à explorer.",
    gloagen: "Le prof d'histoire-géo, ancien boulanger.",
    papa:    "Il lit des livres pour devenir un mâle Alpha.",
    autre:   "Les indices ne l'écartent pas."
  },
  // Mauvais choix : le faux coupable se vexe à sa façon, et on rechoisit. Aucune conséquence.
  erreurs: {
    gloagen: [
      ['gloagen', "M'ACCUSER, MOI ?! Je rends mon tablier ! Enfin, je l'ai déjà rendu. Je le reprends pour le re-rendre !", { cri: 1 }],
      ['berline', "Bon. Là, il a du pain sur la planche."],
      ['narr', "Il a l'air sincèrement innocent. Et vraiment vexé. Cherche encore."]
    ],
    papa: [
      ['papa', "Moi ? Un Alpha ne vole pas. Un Alpha PREND. Mais pas ça. Page 12, paragraphe 3."],
      ['griz', "Page 67, plutôt. Je dis ça, je dis rien."],
      ['narr', "Ce n'est pas lui. Il retourne à son livre, blessé dans son Alpha. Cherche encore."]
    ],
    autre: [
      ['suspect', "Moi ?! Alors là, pas du tout. J'ai un alibi, et il est très long."],
      ['narr', "Ce n'est pas la bonne personne. Cherche encore."]
    ]
  },

  /* ---------- le bon choix : le subterfuge, la réconciliation ---------- */
  revelation: [
    { fx: 'silence' },
    ['griz', "..."],
    { fx: 'lunettes' },
    ['griz', "Vous avez trouvé le chemin."],
    ['griz', "Mais saurez-vous l'explorer ?", { cri: 1 }],
    ['griz', "Six mois que vous vous accusez les uns les autres. Il m'a suffi d'un petit mot à la fin du cours. Un différent pour chacun."],
    ['lilie', "...À moi, il a dit que c'était Camille."],
    ['camille', "Et à moi, que c'était Lilie !"],
    ['lawisse', "Moi : « Coco était près du local à 22 heures, 6 minutes et 7 secondes. » C'est noté dans mon registre."],
    ['emma', "Des heures avec des 6 et des 7... On s'est fait avoir par un prof de maths."],
    ['mm', "Moi, il m'a dit que c'était moi. J'ai failli le croire."],
    ['noe', "Moi, il a dit que c'était Coco. J'ai rien dit. J'aurais dû."],
    ['noah', "Et après la bouchée, quelqu'un a chuchoté « je pars en mission ». J'ai cru que c'était toi, Coco."],
    ['coco', "Je dis jamais ça !"],
    ['griz', "Moi, si."],
    { fx: 'pardon' },
    ['callipyge', "Coco... on t'a laissé tout seul pendant six mois."],
    ['elais', "Pardon. Pour de vrai, cette fois."],
    ['berline', "C'était mon cookie, et j'ai préféré accuser tout le monde plutôt que de vous parler. Pardon."],
    ['tristan', "Nouveau plan. Plan A : on reste ensemble. Il n'y a pas de plan B."],
    ['coco', "C'est bon. Mais vous me devez chacun un cookie."],
    ['naomi', "Écoutez... le silence est fini."],
    ['narr', "La bande est réconciliée. Pour de bon, cette fois. Et elle regarde Monsieur Grizonnet."],
    ['griz', "Quatorze contre un. Très bien. Je pars en mission : vous effacer du tableau !", { cri: 1 }],
    { fx: 'transfo' }
  ],

  /* ---------- ACTE 3 : le combat (les bulles et les bannières) ---------- */
  boss: {
    titre: 'GRIZONNET', sousTitre: 'MAÎTRE DES CHEMINS',
    phases: [
      { nom: 'Le Cours Magistral',       aide: "Saute par-dessus la craie et les 67. Quand il se perd dans sa démonstration, saute-lui sur la tête !" },
      { nom: 'Les Chemins à explorer',   aide: "Le sol s'écroule ! Reste sur les chemins qui tiennent. Quand il redescend, saute-lui sur la tête." },
      { nom: 'Mode Maths Expert',        aide: "Il est devenu ÉNORME. Attrape les bulles de tes potes : chacun vient l'aider à sa façon." }
    ],
    // ses démonstrations (phases 1 et 2)
    demos: ["Soit 67 cookies...", "Par récurrence sur 6 et 7...", "Or 6,7 est dérivable...", "Il est trivial que 67 > 6,7...", "Je vous laisse le 7 en exercice.", "D'après le lemme du 6...", "On pose x = 67. Puis x = 6,7."],
    mission: "Je pars en mission !",
    touche: ["Aïe ! Ma démonstration !", "Ce n'est pas rigoureux !", "Hors programme !", "Vous n'avez pas le droit de calculatrice !"],
    // le coup de main de chaque pote (phase 3)
    aides: {
      mm: "SMAAASH !", camille: "Tiens, un citron. Bon débarras !", callipyge: "Plus vite que ton chemin !", lawisse: "Facture envoyée !",
      berline: "Une vanne en pleine tête !", elais: "Coup de ciseaux !", emma: "Je corrige votre copie.", lilie: "Cette cravate : NON.",
      noe: "Ça, c'est pour la place 6.", tristan: "PLAN Z !", noah: "BASSES À FOND !", naomi: "Fausse note !", sinclair: "Je vois tout. Surtout ton point faible."
    },
    sonnette: "La sonnerie de fin de cours ! Saute dessus !",
    nonSonnette: "Non ! Pas la sonnerie ! Le cours n'est pas fini !",
    defaite: "La démonstration t'a eu... La bande te relève et recommence cette phase avec toi."
  },

  /* ---------- ACTE 4 : les aveux ---------- */
  aveux: [
    ['griz', "...D'accord. D'accord. Je vais tout vous dire."],
    ['griz', "Ce soir-là, je passais près du local. Et j'ai senti une odeur."],
    { fx: 'flashback' },
    ['narr', "Il y a longtemps, dans une petite cuisine, un petit garçon à lunettes attendait devant le four."],
    ['mamie', "Tiens, mon grand. Ils sortent tout juste. Il y en a six... ou sept."],
    ['petit', "Mamie, c'est les meilleurs cookies du monde."],
    ['mamie', "Le secret, ce n'est pas le cookie. C'est le chemin qui te ramène à la maison."],
    ['narr', "Des années plus tard, à 22h13, la porte du local n'était pas fermée."],
    { fx: 'local' },
    ['griz', "La même odeur. Exactement la même. Je n'ai pas réfléchi."],
    { fx: 'silence' },
    ['griz', "C'était un chemin vers le passé à explorer.", { cri: 1 }],
    { fx: 'retour' },
    ['griz', "Après, j'ai eu honte. Alors j'ai fait ce que je sais faire : j'ai compliqué les choses. Beaucoup."],
    ['griz', "Je suis désolé. Ma grand-mère n'est plus là. Pendant une bouchée, je l'avais retrouvée."],
    ['berline', "...Vous avez encore sa recette ?"],
    ['griz', "Uniquement de tête. Sous forme de démonstration."],
    ['emma', "Évidemment."],
    ['berline', "On la traduira. Ensemble."]
  ],

  /* ---------- ACTE 5 : le Grand Feu ---------- */
  cuisine: [
    ['narr', "Perline et Monsieur Grizonnet passent l'après-midi en cuisine. Il pèse 67 grammes de farine. Elle laisse faire."],
    ['narr', "Et le soir venu, la boîte est de retour. Pleine."]
  ],
  feu: [
    { fx: 'allume' },
    ['mm', "J'ai allumé le feu ! Enfin, j'ai regardé Coco l'allumer."],
    ['noe', "Le cookie est bon."],
    ['berline', "Le meilleur cookie, c'est celui qu'on ne mange pas tout seul."],
    ['lawisse', "Registre : un cookie, quatorze parts, plus une pour le prof. Signé."],
    ['camille', "Et sans citron. Merci."],
    ['callipyge', "On a couru six mois les uns après les autres. Là, on s'assoit."],
    ['elais', "La coupe de Monsieur Grizonnet, je m'en occupe mardi."],
    ['lilie', "Et ses chaussettes, moi."],
    ['noah', "Et cette fois, je ne mets pas pause."],
    ['tristan', "Prochaine fête : un plan de A à Z. Avec un plan pour les profs."],
    ['sinclair', "Je vois tout. Et là, je vois que c'est cool."],
    ['emma', "Bon. J'avoue. C'est une bonne soirée. Ne le répétez pas."],
    ['naomi', "Écoutez : c'est le son d'une bande qui va bien."],
    ['griz', "Sur ce, je pars en mission. Chercher des chaises. Il m'en faut 6 ou 7."],
    ['coco', "La Z'aumunauté dez Z'Agneaux. Au complet."]
  ],

  photo: "La Z'aumunauté dez Z'Agneaux",
  photoSous: "le soir où le Grand Feu s'est rallumé",
  fin: 'FIN'
};
