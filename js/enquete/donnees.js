/* ============================================================
   js/enquete/donnees.js — L'Affaire du Vendredi 13 : indices (CASE_INDICES), textes des traits, suspects tirés du tableau, témoignages des potes (sans indice). Les 45 suspects viennent de suspects-data.js.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   L'AFFAIRE DU VENDREDI 13 — fil conducteur narratif du jeu (refondu en v20.35).
   Il y a six mois, le soir de la Grande Surprise, le Cookie Sacré a disparu à 22h13, et la bande s'est dispersée.
   RÈGLE : AUCUN pote ne donne d'indice. Réconcilier les potes (les recruter) sert à OUVRIR les zones (lieux.js) ; ce sont les zones
   qui cachent les indices (une quête par indice : chacune est un mini-jeu).
   Un indice = un trait du coupable (colonne du tableau). Chaque indice trouvé élimine les suspects qui n'ont pas ce trait.
   À la fin (tous les indices trouvés) il reste le coupable ET quelques suspects qui lui ressemblent : c'est là que ça se joue (accusation).
   Les suspects, leurs traits et le coupable viennent du TABLEAU : on le modifie, on relance outils/importer-tableau.py, et on
   contrôle avec `node outils/verifier-enquete.js`. (Ton : mystérieux pendant l'enquête, fin drôle.)
   ===================================================================== */
const CASE_INTRO = "Il y a six mois, un Vendredi 13, la Z'aumunauté préparait sa Grande Surprise. Au cœur du dispositif : le Cookie Sacré, cuisiné par Perline, caché par Lawisse. À 22h13, la boîte a disparu. Le lendemain, plus personne ne se parlait. Et pendant que la bande s'accusait en silence, personne n'a pensé à regarder DEHORS. Ce dossier recense les suspects extérieurs : les gens de l'école, des familles, des amis d'amis. Le vrai coupable est quelque part dans cette liste. Aucun pote n'a d'indice : il faut les réconcilier pour rouvrir les zones où ils se cachent.";

// Ce que dit chaque trait du tableau quand il devient un indice (selon la valeur chez le coupable) + son nom court (cartes des suspects).
const CASE_TRAITS = {
  adulte:         { nom: 'Adulte',          vrai: "c'est un ADULTE (ni un enfant, ni un ado)",                  faux: "ce n'est PAS un adulte (c'est un enfant ou un ado)" },
  chauve:         { nom: 'Chauve',          vrai: "il est CHAUVE ou dégarni (sa tête brille sous la lune)",       faux: "il a des CHEVEUX sur tout le crâne (il n'est pas chauve)" },
  lunettes:       { nom: 'Lunettes',        vrai: "il porte des LUNETTES",                                       faux: "il ne porte PAS de lunettes" },
  barbe:          { nom: 'Barbe',           vrai: "il porte une BARBE ou une MOUSTACHE",                         faux: "il n'a NI barbe NI moustache" },
  grand:          { nom: 'Grand',           vrai: "il est GRAND",                                                faux: "il n'est PAS grand" },
  cheveux_longs:  { nom: 'Cheveux longs',   vrai: "il a les cheveux LONGS ou ATTACHÉS",                          faux: "il n'a NI les cheveux longs NI attachés" },
  cheveux_clairs: { nom: 'Cheveux clairs',  vrai: "il a les cheveux CLAIRS",                                     faux: "il n'a PAS les cheveux clairs (foncés, ou blancs)" },
  sportif:        { nom: 'Sportif',         vrai: "il est SPORTIF",                                              faux: "il n'est PAS sportif" },
  entourage:      { nom: 'Proche des potes', vrai: "il est PROCHE de l'un des potes",                            faux: "il n'est proche d'AUCUN des potes" },
  sourire:        { nom: 'Souriant',        vrai: "il a SOUVENT le sourire",                                     faux: "il ne sourit presque JAMAIS (plutôt aigri)" },
  proche_ecole:   { nom: "Près de l'école", vrai: "il habite près de l'école",                                   faux: "il n'habite PAS près de l'école" }
};

// Les suspects : tirés tels quels du tableau (rien n'est écrit ici à la main).
// v21.9 : rangés par ordre alphabétique (dans le tableau .ods le coupable est sur la 1re ligne, ça se voyait).
const CASE_SUSPECTS = TABLEAU_SUSPECTS.map(s => ({
  id: s.id, n: s.n, court: s.nom, relation: s.relation,
  nom: s.nom + (s.relation ? ' (' + s.relation + ')' : ''),
  note: s.desc, lieu: s.lieu, traits: s.traits, coupable: !!s.coupable
})).sort((a, b) => a.court.localeCompare(b.court, 'fr'));
const CASE_COUPABLE = (CASE_SUSPECTS.find(s => s.coupable) || {}).id;

// LES INDICES, dans l'ordre où on peut les trouver. trait = la colonne du tableau ; lieu = la zone où il se cache.
// quete = la mini-quête de cet indice : PROVISOIRE (« provisoire: true » = un simple clic donne l'indice) ou VRAIE (`type: 'nom-du-minijeu'` : la
// fiche de la zone lance le mini-jeu, et sa victoire appelle trouverIndice(trait), voir mgSuccessIndice dans minijeux/noyau.js).
// Toutes les quêtes sont vraies depuis la v21.16. `dialogue` (facultatif) = la scène jouée après la victoire, sinon on lit `trouvaille`.
// Les traits qui ne sont PAS dans cette liste restent cachés : ce sont eux qui départagent les derniers suspects à la fin.
const CASE_INDICES = [
  { trait: 'grand', lieu: 'tenebres',   // v20.38 : le 1er indice est celui qui élimine le MOINS de suspects (10 sur 45), pour ne pas trop vider la liste d'entrée
    // v20.37 : VRAIE quête (mini-jeu « La Descente des Ténèbres », 3 actes : js/minijeux/tenebres*.js). `dialogue` = la scène jouée après la victoire.
    quete: { type: 'tenebres', nom: "La Descente des Ténèbres", bouton: "▶ Descendre dans les Ténèbres",
      desc: "Dans les Ténèbres, on voit mal mais tout se sait : quelqu'un a croisé une silhouette, cette nuit-là. Pour qu'il parle, il faudra descendre jusqu'à lui : une crypte à éclairer, un gouffre à traverser, puis un face-à-face avec la Voix. Trois lanternes par épreuve." },
    trouvaille: "Une voix sort de l'ombre : « J'ai vu passer une silhouette, cette nuit-là. Elle est passée sous la poutre basse sans se baisser. Un grand escogriffe se serait cogné. Pas grand, la silhouette. »",
    dialogue: [
      "Les Ténèbres se dissipent. Quelque part au fond, la Voix reprend son souffle.",
      "« J'ai vu passer une silhouette, cette nuit-là. Elle est passée sous la poutre basse sans se baisser. Un grand escogriffe se serait cogné. Là : rien. Pas grand, la silhouette. »",
      { who: 'Coco', whoId: 'coco', text: "Pas grand. Je le note. Maintenant, je vais barrer dans le tableau des suspects (touche B) tous ceux qui sont grands." }
    ] },
  { trait: 'cheveux_clairs', lieu: 'ecole',
    // v21.2 : VRAIE quête (mini-jeu « L'Interro de la salle 211 », 3 épreuves de mémoire : js/minijeux/ecole*.js). Le témoin est le Tableau noir lui-même.
    quete: { type: 'ecole', nom: "L'Interro de la salle 211", bouton: "▶ Passer l'interro", temoin: 'Le Tableau noir',
      victoire: "Tu as réussi l'interro de la salle 211 ! Le Tableau noir se souvient de quelque chose…",
      revictoire: "Tu as de nouveau réussi l'interro. L'indice est déjà dans ton dossier (J).",
      desc: "Le grand tableau noir de la salle 211 a tout vu, la nuit du Vendredi 13. Problème : on l'efface tous les soirs, et sa mémoire flanche. Il n'aide que ceux qui lui prouvent qu'ils ont de la mémoire : trois épreuves (des paires de cartes, une mélodie de cloches, un intrus dans des objets qui se mélangent), quatre crayons par épreuve." },
    trouvaille: "Collé sur l'éponge du tableau de la salle 211 : un cheveu. Sur le blanc de la craie, il se voit comme le nez au milieu de la figure : sombre. Aucune mèche blonde, rien de clair. Le voleur n'a pas les cheveux clairs.",
    dialogue: [
      "Le Tableau noir se redresse, un nuage de craie s'envole. Une voix de craie, un peu rauque : « Pas mal, la mémoire. Moi, on m'efface chaque soir, alors je retiens ce que je peux. »",
      "« Cette nuit-là, quelqu'un a fini de m'effacer en vitesse. Il a laissé l'éponge sur mon rebord. Dessus : un cheveu. Sur le blanc de la craie, il se voyait comme le nez au milieu de la figure : sombre. Aucune mèche blonde. Rien de clair. »",
      { who: 'Coco', whoId: 'coco', text: "Pas les cheveux clairs. Je le note. Direction le tableau des suspects (touche B) : je barre tous ceux qui sont blonds ou très clairs." }
    ] },
  { trait: 'sportif', lieu: 'ecole',
    // v21.15 : VRAIE quête (mini-jeu « Le Cours d'EPS », 3 épreuves de sport : js/minijeux/sport*.js). Le témoin est la machine à café du gymnase.
    quete: { type: 'sport', nom: "Le Cours d'EPS", bouton: "▶ Aller au gymnase", temoin: 'La Machine à café',
      victoire: "Tu as survécu au cours d'EPS ! La machine à café du gymnase se met à ronronner…",
      revictoire: "Tu as de nouveau survécu au cours d'EPS. L'indice est déjà dans ton dossier (J).",
      desc: "La machine à café du gymnase a vu passer quelqu'un, la nuit du Vendredi 13. Mais elle ne parle qu'aux élèves qui ont fait leur cours d'EPS en entier : des paniers à viser, un mur d'escalade à grimper et un 1, 2, 3, Soleil sous l'œil du prof. Quatre gourdes par épreuve." },
    trouvaille: "La machine à café du gymnase s'en souvient très bien : le fuyard a couru dix mètres, puis s'est arrêté devant elle, plié en deux, à bout de souffle, pour commander un café long avec trois sucres. Un sportif, ça ? Non. Pas sportif.",
    dialogue: [
      "La Machine à café clignote, crachote, puis prend une grosse voix de percolateur : « Bon. Toi au moins, tu transpires. Ça, je respecte. »",
      "« Cette nuit-là, quelqu'un a traversé le gymnase en courant. Enfin... en courant. Dix mètres plus loin, il était plié en deux devant moi, à bout de souffle. Il a commandé un café long, trois sucres, et il s'est assis. Un sportif, ça ? Jamais de la vie. »",
      { who: 'Coco', whoId: 'coco', text: "Pas sportif. Je le note. Direction le tableau des suspects (touche B) : je barre tous ceux qui sont sportifs." }
    ] },
  { trait: 'adulte', lieu: 'amis',
    // v21.5 : VRAIE quête (mini-jeu « Le Canapé de la bande », 3 épreuves avec les photos des potes : js/minijeux/amis*.js). Le témoin est le canapé lui-même.
    quete: { type: 'amis', nom: "Le Canapé de la bande", bouton: "▶ Fouiller le canapé", temoin: 'Le Canapé',
      victoire: "Tu as fait de la place dans le canapé ! Au fond, quelque chose dépasse…",
      revictoire: "Tu as de nouveau vidé le canapé. L'indice est déjà dans ton dossier (J).",
      desc: "Dans le salon des amis, le vieux canapé a tout avalé : des potes, des valises, des coussins, et peut-être un papier important. Pour atteindre le fond il faut faire de la place : trois épreuves très différentes (un puzzle de blocs pour vider les valises, un cadre photo à remplir pièce par pièce, une pyramide de potes à empiler), quatre coussins par épreuve." },
    trouvaille: "Sous un coussin du canapé : un reçu de garage, avec une vraie signature d'adulte, au stylo plume, et le tampon de l'école en prime. Pas un gamin, pas un ado : un adulte.",
    dialogue: [
      "Le canapé soupire, un nuage de poussière et de miettes de cookie s'envole. Tout au fond, coincé entre deux ressorts : un papier plié.",
      "C'est un reçu de garage, avec une vraie signature d'adulte, au stylo plume, et le tampon de l'école en prime. Pas la signature d'un gamin, ni celle d'un ado.",
      { who: 'Coco', whoId: 'coco', text: "Un adulte. Je le note. Direction le tableau des suspects (touche B) : je barre tous ceux qui ne sont pas adultes." }
    ] },
  { trait: 'cheveux_longs', lieu: 'famille',
    // v21.8 : VRAIE quête (mini-jeu « La Maison de Mamie », 3 épreuves avec les photos des potes : js/minijeux/famille*.js). Le témoin est l'album lui-même.
    quete: { type: 'famille', nom: "La Maison de Mamie", bouton: "▶ Chercher l'album", temoin: "L'Album de famille",
      victoire: "Tu as fouillé la cave, le garage et le grenier de Mamie ! L'album est enfin à portée de main…",
      revictoire: "Tu as de nouveau retourné la maison de Mamie. L'indice est déjà dans ton dossier (J).",
      desc: "L'album du repas de famille doit bien être quelque part dans la maison de Mamie... mais chaque pièce a son casse-tête : des bocaux de photos à trier à la cave, les voitures de Papy qui bouchent le garage, et des fils tout emmêlés au grenier. Trois épreuves très différentes, quatre pelotes de laine par épreuve." },
    trouvaille: "Dans l'album du repas de famille : une photo floue de 22h11, une silhouette de dos. Pas de queue-de-cheval, pas de chignon, rien qui dépasse. Les cheveux courts, donc : ni longs, ni attachés.",
    dialogue: [
      "Au fond du grenier, sous une pile de nappes, un gros album craque en s'ouvrant. Une odeur de vieux papier et de confiture de coings.",
      "Parmi les photos du repas de famille, une image floue, prise à 22h11 : une silhouette de dos, penchée sur quelque chose. Pas de queue-de-cheval. Pas de chignon. Rien qui dépasse : les cheveux sont courts.",
      { who: 'Coco', whoId: 'coco', text: "Cheveux courts, donc ni longs ni attachés. Je le note. Direction le tableau des suspects (touche B) : je barre tous ceux qui ont les cheveux longs ou attachés." }
    ] },
  { trait: 'barbe', lieu: 'famille',
    // v21.16 : VRAIE quête (mini-jeu « La Kermesse », 3 stands : js/minijeux/kermesse*.js). Le témoin est la machine à barbe à papa.
    quete: { type: 'kermesse', nom: "La Kermesse de famille", bouton: "▶ Aller à la kermesse", temoin: 'La Machine à barbe à papa',
      victoire: "Tu as fait le tour de la kermesse : fruits tranchés, Agneau géant remporté, toute la bande dans la Chenille ! La machine à barbe à papa accepte enfin de parler…",
      revictoire: "Tu as refait le tour de la kermesse. L'indice est déjà dans ton dossier (J).",
      desc: "La machine à barbe à papa a servi tout le repas de famille : elle a forcément vu passer le voleur. Mais elle ne parle qu'à ceux qui ont fait les trois stands : des fruits à trancher au vol, des peluches à empiler pour gagner le gros lot, et un manège, la Chenille, qui doit ramener toute la bande. Quatre barbes à papa par stand." },
    trouvaille: "La machine à barbe à papa s'en souvient : vers 22h15, quelqu'un est venu en douce s'en faire une géante. Il est reparti avec du sucre rose accroché aux poils, et une miette de cookie collée dedans. Sur une peau lisse, ça n'accroche pas : le voleur porte la barbe (ou au moins la moustache).",
    dialogue: [
      "La grande roue s'arrête, les guirlandes clignotent. La machine à barbe à papa ronronne et crache un petit nuage rose.",
      "« Vers 22h15, quelqu'un est venu en douce s'en faire une géante. Il est reparti avec du sucre rose accroché aux poils du menton, et une miette de cookie collée dedans. Sur une peau lisse, ça n'accroche pas, crois-moi, j'en vois passer. »",
      { who: 'Coco', whoId: 'coco', text: "Donc le voleur a de la barbe, ou au moins une moustache. Je le note. Direction le tableau des suspects (touche B) : je barre tous les visages lisses." }
    ] }
];

// ---- Les témoignages des potes : leur version de la soirée, versée au dossier quand ils sont réconciliés. ----
// AUCUN indice là-dedans (ni sur le coupable, ni pour blanchir quelqu'un). Quatre d'entre eux (Noah, Magir, M.M., Lawisse) parlent de la Zone des Ténèbres.
const CASE_TEMOIGNAGES = {
  lawisse: {
    court: "Un registre complet, colonne par colonne, qui s'arrête pile à 22h12. Aucun indice.",
    piece: "Le registre du Vendredi 13 (très complet, sauf le moment qui compte)",
    lines: [
      "« Le Vendredi 13 ? Je m'en souviens parfaitement. Dossier ouvert. »",
      "« 22h05 : la boîte au local à provisions. Rangement, étiquetage, logistique. Tout est dans mon registre. »",
      "« 22h12 : on va la chercher. Local vide. Et là, mon registre s'arrête. Je n'ai rien vu, rien noté. Un indice ? Pas dans mes colonnes. »",
      "« Par contre, je connais un endroit où tout se sait : la Zone des Ténèbres. Elle s'ouvre quand Noah, Magir, M.M. et moi sommes de nouveau réconciliés. Je l'ai mis dans le planning. »",
      "📎 Version de Lawisse versée au dossier. Aucun indice dedans : c'est lui qui l'a dit."
    ]
  },
  mm: {
    court: "Il a veillé. Enfin, regardé. Enfin, beaucoup applaudi. Aucun indice.",
    piece: "Un dessin du cookie (très ressemblant, c'est le seul de la soirée)",
    lines: [
      "« On m'avait dit : M.M., tu veilles sur la fête. Alors j'ai veillé. Enfin, j'ai regardé. Enfin, j'ai beaucoup applaudi. »",
      "« À un moment j'ai vu un mouvement près du mur du sud. J'ai dit : halte ! Il y avait personne. J'ai dit : parfait, tout va bien. »",
      "« Ce soir-là, le cookie existait. Après, il existait plus. Voilà mon témoignage complet. Aucun indice, je signe où ? »",
      "« Paraît que la Zone des Ténèbres s'ouvre avec Noah, Magir, Lawisse ET moi. Je suis un initié. Ça veut dire que je suis important, non ? »",
      "📎 Version de M.M. versée au dossier : un dessin du cookie. Aucun indice."
    ]
  },
  callipyge: {
    court: "À l'entraînement, comme tous les vendredis. Elle a dépassé Lawisse et sa boîte, puis elle a regardé devant elle. Aucun indice.",
    piece: "Une miette, au pied de la piste",
    lines: [
      "« Moi j'étais à l'entraînement, ce soir-là. Tour du quartier, comme tous les vendredis. »",
      "« Je dépasse quelqu'un qui court avec une boîte. Vite. Très vite. C'était Lawisse, qui allait la cacher. Un coureur plus innocent que lui, tu meurs. »",
      "« Après, j'ai pas regardé derrière moi. Quand on court, on regarde devant. C'est la règle. Donc zéro indice de mon côté, désolée. »",
      "« La course m'a appris une chose : les souvenirs courent plus vite que nous. »",
      "📎 Version de Callipyge versée au dossier : une miette au pied de la piste. Aucun indice."
    ]
  },
  berline: {
    court: "Le cookie était sa pièce maîtresse : recette, papier doré, boîte. Aucun indice, du beurre partout.",
    piece: "La recette secrète, annotée top secret",
    lines: [
      "« Le Cookie Sacré, c'était MON cookie. Enfin, notre cookie. Enfin, la pièce maîtresse de la Grande Surprise, cuisinée par mes soins. »",
      "« J'avais tout prévu : la recette, le papier doré, la boîte, la musique, les miettes réglementaires. »",
      "« Ce soir-là j'ai perdu deux choses : la Grande Surprise, et la blague que je voulais faire après. La blague, je l'ai refaite. Le cookie, lui... »",
      "« Un indice ? Moi ? Non. Les seules traces que j'ai laissées, c'est du beurre. »",
      "📎 Version de Perline versée au dossier : la recette secrète (ingrédient principal : du beurre, et de l'amour). Aucun indice."
    ]
  },
  elais: {
    court: "Soirée franges au salon : le cookie n'est jamais entré en scène. Aucun indice, mais une frange parfaite.",
    piece: "Une frange, coupée trop net",
    lines: [
      "« Ce soir-là : salon de coiffure, soirée franges. J'avais les mains dedans, littéralement. »",
      "« Le cookie devait arriver à 22h13. L'ambiance était prête. Le public était coiffé. Tout était prêt, tu vois l'image ? »",
      "« Déclaration officielle du salon : nous sommes innocents, nous n'avons aucun indice, et la frange était parfaite. »",
      "📎 Version d'Elaïs versée au dossier : une frange coupée net. Aucun indice."
    ]
  },
  camille: {
    court: "Assise sur le banc (enfin, sur quelqu'un). Vue imprenable sur le mur du sud, regard ailleurs. Aucun indice.",
    piece: "Une photo floue, prise de beaucoup trop près",
    lines: [
      "« Ce soir-là, je n'ai touché personne. Enfin, presque personne. Enfin personne de mal, et personne de cookie. »",
      "« J'étais assise sur le banc. Enfin, sur quelqu'un qui était sur le banc. Vue imprenable sur le mur du sud. »",
      "« ...Et j'avoue que je regardais pas le mur. Un indice ? Aucun. Un souvenir ? Un très bon. Mais pas pour le dossier. »",
      "📎 Version de Camille versée au dossier : une photo floue (c'est surtout un selfie). Aucun indice."
    ]
  },
  emma: {
    court: "Elle lisait. Elle a consigné le silence soudain. Aucun indice, aucun alibi, le témoignage le plus honnête du dossier.",
    piece: "Un marque-page, glissé à la page 13",
    lines: [
      "« Je lisais. »",
      "« ...Non mais je vois ta tête. Je lisais VRAIMENT. À 22h, tout le monde crie, et moi je lis. C'est mon rythme. »",
      "« J'ai relevé les yeux UNE fois, parce que le silence devenait soudain. Rien vu, rien entendu, aucun alibi. C'est le témoignage le plus honnête que tu auras aujourd'hui. »",
      "📎 Version d'Emma versée au dossier : un marque-page, glissé exactement à la page 13. Aucun indice."
    ]
  },
  lilie: {
    court: "Le papier doré ne brillait plus nulle part. Des avis sur tout le monde, des indices sur personne.",
    piece: "Un bout de papier doré, près de l'école",
    lines: [
      "« Le cookie était MAGNIFIQUE. Papier doré, boîte coordonnée, tu vois le niveau de la soirée ? Tout brillait. »",
      "« 22h13 : tout le monde crie. Le papier doré ne brillait plus nulle part. J'ai dit : catastrophe. Personne ne m'a entendue : tout le monde criait. »",
      "« Des soupçons ? Aucun. Des indices ? Encore moins. Par contre, j'ai des avis sur tout le monde. Mais c'est pas recevable. »",
      "📎 Version de Lilie versée au dossier : un bout de papier doré. Aucun indice."
    ]
  },
  noe: {
    court: "« Le cookie était bon. » C'est tout. C'est tout le témoignage. Aucun indice.",
    piece: "Un silence, consigné par écrit",
    lines: [
      "« ... »",
      "« Le cookie était bon. »",
      "« ...Le Barça jouait ce soir-là. On a gagné. Voilà. »",
      "« La Zone des Ténèbres, c'est nous quatre : Noah, M.M., Lawisse, moi. Je dis rien. Mais je suis là. »",
      "« C'est mon témoignage entier. Bon. Disparu. Comme le cookie. »",
      "📎 Version de Magir versée au dossier : un silence entier, consigné par écrit. Aucun indice."
    ]
  },
  tristan: {
    court: "Un plan A, B, C, D, E, F, G... et aucun plan pour un voleur. Aucun indice.",
    piece: "Le planning de la soirée, annoté jusqu'au plan G",
    lines: [
      "« Il y avait un PLAN ! Le cookie entrait en scène à 22h13, sur le morceau de Naomi. Timing béton. J'avais le plan A, le plan B, le plan C, et le plan du plan ! »",
      "« À 22h12, Lawisse devait rapporter la boîte. Résultat : le local est vide. Un plan sans cookie, ça fait juste des gens qui regardent leur montre. »",
      "« Un indice ? Mon plan en avait quarante-deux. Aucun sur le voleur : on n'avait pas prévu le voleur. »",
      "« Et l'école ? Les profs m'ont dit qu'ils n'avaient pas besoin de moi pour rouvrir. J'ai pris ça pour un compliment. »",
      "📎 Version de Tristan versée au dossier : le planning annoté jusqu'au plan G. Aucun indice."
    ]
  },
  noah: {
    court: "Il a tout enregistré, rien identifié : le son d'une bouchée ne dit pas QUI a mordu. Aucun indice.",
    piece: "L'enregistrement de la soirée (avec une bouchée audible)",
    lines: [
      "« L'enceinte jouait. Un morceau grave, mystérieux, parfait pour l'entrée d'un cookie. L'ambiance était ÉNORME. »",
      "« Entre deux morceaux, j'ai mis une pause. C'est pendant MA pause qu'une bouchée s'est fait entendre. Une bouchée, croquée en plein dans mon set ! »",
      "« Mais attention : une bouchée, ça ne dit pas QUI a mordu. J'ai l'oreille absolue, pas la mémoire des visages. Zéro indice sur le coupable. »",
      "« Par contre, la Zone des Ténèbres, je la connais : mes sons y résonnent. Elle s'ouvre quand Magir, M.M., Lawisse et moi sommes réconciliés. C'est qui, les initiés ? Nous. »",
      "📎 Version de Noah versée au dossier : l'enregistrement de la soirée. Aucun indice."
    ]
  },
  naomi: {
    court: "Elle a joué le moment exact et écouté le silence. Écouter une bouchée ne dit pas qui mord. Aucun indice.",
    piece: "Une note grave : le moment exact de la morsure",
    lines: [
      "« Un cookie ne disparaît pas. Il se fait manger. C'est la seule loi. »",
      "« Ce soir-là, j'ai joué le moment exact. Et pendant le grand silence, quelque chose a mordu. Le son d'une bouchée, ça s'entend, si tu écoutes vraiment. »",
      "« Mais écouter une bouchée, ça ne dit pas qui mord. Tout le monde criait. Personne n'écoutait. Moi, j'ai écouté. Et je n'ai aucun indice. »",
      "📎 Version de Naomi versée au dossier : une note grave, consignée « le moment exact de la morsure ». Aucun indice."
    ]
  },
  sinclair: {
    court: "Il voit tout de partout, donc il n'a rien vu en détail. Aucun indice, mais un grand sourire.",
    piece: "Un ticket de bus, jamais utilisé",
    lines: [
      "« Officiellement, j'étais pas là. Officieusement, je vois tout de partout, tu me connais. Donc ma présence compte double. »",
      "« Ce soir-là, j'ai vu des tas de choses. Aucune qui serve. J'ai la vue d'ensemble, pas le détail. C'est la rançon du talent. »",
      "« Un indice ? Je les garde pour moi. Ou plutôt : j'en ai pas. Mais je souris, ça donne l'impression. »",
      "📎 Version de Saint-Pierre versée au dossier : un ticket de bus, jamais utilisé. Aucun indice."
    ]
  }
};
