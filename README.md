# 🐑 La Z'aumunauté dez Z'Agneaux

Jeu en pixel art (HTML5 canvas) sur la bande : on se balade sur la place, on recrute toute la bande en réussissant leur mini-jeu, on remplit le journal d'enquête (touche **J**), on allume le Grand Feu (bande au complet **et** tous les indices trouvés)... et la suite continue au **Camp** (v21.0) : reconstruction, cookies 🍪 et combats contre les Ombres des Ténèbres.

**Jouer :** ouvrir `index.html` (ou le lien GitHub Pages du dépôt). Au premier lancement, le jeu demande sur quel appareil tu joues : **Ordinateur** (clavier) ou **Téléphone** (commandes tactiles, joystick) ; le choix est mémorisé et on peut le changer sur l'écran-titre. La partie se sauvegarde toute seule dans le navigateur (`localStorage`) — voir « Limites de la sauvegarde » plus bas.

---

## 🗺️ Où modifier quoi (version rapide)

| Je veux… | J'ouvre |
|---|---|
| Ajouter / changer un perso (nom, couleurs, traits) | `js/donnees/personnages.js` |
| Changer la **difficulté des étoiles** (seuils ★★ / ★★★, étoiles bonus) | `js/minijeux/etoiles.js` |
| Le **style des quêtes d'indices** (couleurs des panneaux, bandeau du haut, écrans d'intro, police en pixels) | `js/minijeux/da-pixel.js`, `js/rendu/police-pixel.js` |
| Modifier **un mini-jeu** précis | `js/minijeux/<perso>-<jeu>.js` (1 fichier par jeu, voir tableau) |
| Changer ce qui se passe quand on lance / gagne / perd un mini-jeu, l'écran de fin, « Rejouer » | `js/minijeux/noyau.js` |
| Modifier les **dialogues** d'un perso | `js/donnees/dialogues-*.js` (affinités, communs, zones, ambiance) |
| Modifier la **liste des zones / maisons** et leur quête | `js/donnees/zones.js` |
| Les **suspects** et leurs traits | **le tableau** `tableau-des-100-suspects.ods` → `python3 outils/importer-tableau.py` (régénère `js/enquete/suspects-data.js`) → `node outils/verifier-enquete.js` (contrôle) |
| Les **indices** (quel trait, dans quelle zone, texte de la trouvaille), les témoignages des potes | `js/enquete/donnees.js` (`CASE_INDICES`, `CASE_TEMOIGNAGES`) |
| Les **zones d'enquête** (Ténèbres, École, Amis, Famille) : où elles sont, quand elles s'ouvrent, leur look | `js/donnees/lieux.js` (règles d'ouverture : colonnes du tableau) + `js/rendu/lieux.js` (dessin) |
| Les **images du jeu** (persos, Coco, zones, maisons, objets des mini-jeux, titre, icône) | `PROMPTS-IMAGES.md` (prompts + dimensions) ; zones : puis `python3 outils/preparer-image.py` → `assets/lieux/` |
| L'affichage du journal d'enquête (touche J) | `js/enquete/journal.js` |
| Le **tableau des suspects** (touche B : noms × caractéristiques, le joueur barre à la main) | `js/enquete/tableau.js` + `css/tableau.css` (tailles tactiles : `css/tactile.css`) |
| Les **sons** (tous générés par le code) | `js/moteur/son.js` |
| Le **zoom** du hub (ordinateur ×1,9 / téléphone ×1,6) et la **vitesse** du joueur | `js/moteur/monde.js` (`HUB_ZOOM_PC`, `HUB_ZOOM_TOUCH`, `player.speed`) |
| La **taille** du joystick et de tous les boutons sur téléphone | `css/tactile.css` (variables `--pad`, `--bigbtn`, `--smallbtn`, `--rhbtn`, `--ui-h`, `--ui-fs` en haut du fichier) |
| Les **rochers solides** / collisions du hub | `js/moteur/mise-a-jour.js` (`rockHit`) |
| La **course de Coco** : concurrents, difficulté, circuit | `js/minijeux/coco-course.js` (`COURSE`, `COURSE_RIVALS`) |
| La **quête des Ténèbres** (3 actes) : difficulté, répliques de la Voix, décors | `js/minijeux/tenebres*.js` (réglages `LAN`, `GOUF`, `VOIX` / `VOIX_SCRIPT` en haut de chaque acte ; `tenebres.js` = chef d'orchestre) |
| La **quête de l'École** « L'Interro de la salle 211 » (3 épreuves de mémoire) : difficulté, objets, mélodie | `js/minijeux/ecole*.js` (réglages `EC_PAIRES`, `EC_CLOCHES`, `EC_INTRUS` en haut de chaque épreuve ; `ecole.js` = chef d'orchestre, `EC.CRAYONS` = vies) |
| La **quête des Amis** « Le Canapé de la bande » (3 épreuves : blocs à valises, cadre photo, pyramide de potes) : difficulté, pièces, objectifs | `js/minijeux/amis-canape.js` (`AMC`), `amis-puzzle.js` (`AMP`), `amis-pyramide.js` (`AMY`), `amis-outils.js` (`AM_FORMES`, photos) |
| La **quête de la Famille** « La Maison de Mamie » (3 épreuves : bocaux à trier, garage Rush Hour, fils à démêler) : difficulté, niveaux, pelotes | `js/minijeux/famille-bocaux.js` (`FB`), `famille-garage.js` (`GA`, banque de casse-têtes `GA_BANQUE` régénérable par `node outils/generer-garage.js`), `famille-grenier.js` (`GT`), `famille.js` (`FM`, pelotes) |
| La **quête de l'École n°2** « Le Cours d'EPS » (3 épreuves : paniers, mur d'escalade, 1, 2, 3, Soleil) : difficulté, hauteur, vitesse, gourdes | `js/minijeux/sport-panier.js` (`SPB`), `sport-escalade.js` (`SPE`), `sport-soleil.js` (`SPS`), `sport.js` (`SP`, gymnase) |
| La **quête de la Famille n°2** « La Kermesse » (3 stands : fruits à trancher, peluches à fusionner, la Chenille) : difficulté, tailles, vitesse, barbes à papa | `js/minijeux/kermesse-fruits.js` (`KMF`), `kermesse-peluches.js` (`KMP`), `kermesse-chenille.js` (`KMC`), `kermesse.js` (`KM`, décor de foire) |
| La **sauvegarde** | `js/moteur/sauvegarde.js` |
| Le **look du décor** (sol, arbres, maisons, place, persos) | `js/rendu/*.js` |
| Les **couleurs / tailles / mise en page** d'un écran | `css/*.css` (voir tableau CSS) |
| L'écran-titre (question Ordinateur / Téléphone, textes, note de sauvegarde, boutons) | `index.html` + `css/titre.css` (logique : `js/moteur/tactile.js`) |
| Les commandes tactiles (joystick, boutons) | `js/moteur/tactile.js` + `css/tactile.css` |
| La **taille de l'écran**, le **plein écran** et l'orientation (téléphone) | `js/moteur/ecran.js` |
| La mise en page des **petits écrans** (téléphone en paysage) | `css/petit-ecran.css` (+ `css/tactile.css`) |
| Le panneau **🛠 Développeur** (débloquer potes / zones / indices sans refaire les quêtes, téléportation) | `js/interface/developpeur.js` + `#devPanel` dans `index.html` (accès : bouton dans le menu équipe R, lien discret sur l'écran-titre) |
| « Passer » les dialogues | `js/interface/dialogue.js` (`skipDialogue`) + bouton `#dialogueSkip` dans `index.html` |
| **Le Procès du Cookie Sacré** (la fin : accusation, combat contre Grizonnet, aveux, photo) : textes, dessins, difficulté | `js/finale/histoire.js` (toutes les répliques), `boss.js` (`BS` et `bsInit` : cœurs, vitesse, pièges), `decors.js` (personnages et décors), `finale.js` (enchaînement) ; images facultatives dans `assets/finale/` (`PROMPTS-IMAGES.md`, section 10) |
| Le **Camp** (mode après le Grand Feu) : cookies, chantiers, équipe, combats | `js/camp/donnees.js` (données et équilibre) + `js/camp/panneau.js` (panneau 🏕️) + `js/camp/combat.js` (combats tour par tour) + `js/camp/portail.js` (dessin du Portail des Ombres, à l'ouest) |
| L'**icône / l'installation** du jeu sur l'écran d'accueil du téléphone | `manifest.webmanifest`, `sw.js`, `assets/icones/` |
| Les textes fixes de l'interface (boutons, bulles…) | `index.html` |
| Publier une nouvelle version | `python3 outils/changer-version.py 20.27` |

---

## 📁 Les fichiers

```
index.html          La structure de la page (le « squelette » : écrans, boutons, canvas) + la liste des fichiers à charger
css/                Le design : 1 fichier par grande famille d'écrans
js/                 Le code du jeu, rangé par rôle :
  donnees/            les données et les textes (persos, zones, dialogues)
  moteur/             le fonctionnement (sauvegarde, entrées clavier/tactile, sons, boucle, démarrage)
  interface/          les panneaux (dialogue, menu équipe, carte, liste « À faire »…)
  camp/               le mode « après le Grand Feu » : cookies, chantiers, Portail des Ombres, combats
  enquete/            l'enquête (suspects, journal)
  finale/             la fin du jeu : le procès, le combat de boss, la cinématique
  rendu/              le dessin de la scène (sol, arbres, maisons, persos…)
  minijeux/           le cœur des mini-jeux + 1 fichier par mini-jeu
assets/             Les images (portraits, sprites, illustrations de mini-jeux)
outils/             Petits utilitaires (numéro de version, import du tableau des suspects, contrôle de l'enquête, mise au format des images)
manifest.webmanifest + sw.js   Pour « Installer l'application » / « Sur l'écran d'accueil » (le jeu s'ouvre alors en plein écran, sans barre d'adresse)
tableau-des-100-suspects.ods    Le tableau des suspects, des traits et des zones (c'est LUI la source : le jeu s'en nourrit)
PROMPTS-IMAGES.md              Les prompts (+ dimensions exactes) pour fabriquer TOUTES les images du jeu avec un générateur (style du jeu inclus)
```

### CSS (`css/`)
Chargés dans cet ordre (le dernier gagne en cas d'égalité, d'où `tactile.css` en dernier).

| Fichier | Contenu |
|---|---|
| `css/base.css` | Fondations : remise à zéro, page, conteneur du jeu, canevas (taille 4:3 plein écran). |
| `css/titre.css` | Écran-titre : titre, boutons Commencer / Nouvelle partie, version, note sur la sauvegarde. |
| `css/ecrans.css` | Écrans simples : chargement, fin (Grand Feu), avertissement images, diagnostic (touche D), toast. |
| `css/dialogue.css` | Boîte de dialogue, portraits et grande image d'expression de Coco. |
| `css/hud.css` | Interface en jeu : bulle « Appuie sur E », bandeau du haut, aide touches, mini-carte, liste « À faire », bouton son. |
| `css/panneaux.css` | Panneaux plein écran : grande carte, menu équipe (cartes persos), fiche de zone, dossier d'enquête. |
| `css/tableau.css` | Tableau des suspects (touche B) : grand tableau noms × caractéristiques, suspects barrés à la main (js/enquete/tableau.js). |
| `css/camp.css` | Le Camp (v21.0) : panneau 🏕️ (chantiers, cookies, équipe) et combat du Portail des Ombres (tour par tour). |
| `css/minijeux.css` | Tout ce qui touche aux mini-jeux : conteneur, tuto, message de fin + étoiles, quiz, boutons, cartes, secousse. |
| `css/petit-ecran.css` | Écrans peu hauts (≤ 460 px : téléphone en paysage, petite fenêtre) : panneaux, mini-jeux et menus compacts. |
| `css/tactile.css` | Écran tactile (téléphone) : joystick, boutons, touches de rythme, « tourne ton téléphone ». Chargé en dernier (il surcharge le reste). |

### JavaScript (`js/`)
Les fichiers sont chargés **dans cet ordre** (celui d'`index.html`). Ce sont des scripts « classiques » : ils partagent les mêmes variables globales, donc **l'ordre compte**. Les tableaux ci-dessous suivent cet ordre.

#### Données (textes, persos, zones)
| Fichier | Rôle |
|---|---|
| `js/donnees/personnages.js` | Liste des persos (id, surnom, couleurs, traits). C'est ICI qu'on ajoute / change un perso. |
| `js/donnees/dialogues-ambiance.js` | Blagues privées et petites discussions d'ambiance entre persos (PRIVATE_JOKES, CASUAL_CHATS). |
| `js/donnees/dialogues-affinites.js` | Dialogues d'affinité : ce que chaque perso dit selon QUI joue (AFFIN_DIAL). Gros fichier de texte. |
| `js/donnees/dialogues-communs.js` | Répliques générales de chaque perso, quand il n'y a rien de spécial à dire (AFFIN_COMMON). |
| `js/donnees/dialogues-zones.js` | Répliques devant la maison / zone de chaque perso, à propos de sa quête (AFFIN_ZONE). |
| `js/donnees/zones.js` | Les zones du monde : position des maisons, quête associée à chaque perso (type de mini-jeu, texte). |
| `js/donnees/lieux.js` | Les zones de l'enquête (Ténèbres, École, Amis, Famille) : position dans le monde, règle d'ouverture, look. Distinct des « zones » = maisons des potes (zones.js). |

#### Moteur
| Fichier | Rôle |
|---|---|
| `js/moteur/ecran.js` | Taille réelle de l'écran, plein écran et orientation (surtout pour le téléphone). |
| `js/moteur/sprites.js` | Chargement des sprites PNG des persos (grille 4×5) et calibrage. |
| `js/moteur/dialogues-outils.js` | Outils pour choisir / formater les dialogues d'affinité (persoNom, formatAffin, …). |
| `js/moteur/sauvegarde.js` | Sauvegarde automatique (localStorage) : saveGame, loadGame, resetGame. |
| `js/moteur/monde.js` | Canevas, état global du jeu, joueur, caméra. |
| `js/moteur/pnj-et-decor-hub.js` | PNJ qui se promènent sur la place + positions du décor du hub (arbres, fleurs, rochers…). |
| `js/moteur/son.js` | Sons générés par le code (WebAudio) : Snd.play('nom'), bouton muet. |
| `js/moteur/effets.js` | Effets : confettis, éclats, secousses d'écran. |
| `js/moteur/tactile.js` | Commandes tactiles : joystick, boutons, détection du téléphone. |
| `js/moteur/entrees.js` | Clavier (flèches, E, R, M, J, N…) et clics sur les boutons de l'interface. |
| `js/moteur/partie.js` | Démarrer / recommencer une partie, intro de Coco, mise à jour du HUD. |
| `js/moteur/interaction.js` | Touche E : parler à un perso, entrer dans une zone, fouiller une zone d'enquête, allumer le Grand Feu (vraie fin). |
| `js/moteur/mise-a-jour.js` | update() : déplacement du joueur, collisions, PNJ, détection de ce qui est à portée, HUD. |
| `js/moteur/boucle.js` | Boucle principale du jeu (requestAnimationFrame). |
| `js/moteur/verif-version.js` | Détecte qu'une nouvelle version du jeu est en ligne (un téléphone garde parfois l'ancienne en mémoire, surtout en plein écran sans bouton « actualiser ») et recharge : tout seul sur l'écran-titre, via un bandeau « Mettre à jour » pendant la partie, ou avec le bouton 🔄 de l'écran-titre. |
| `js/moteur/demarrage.js` | Démarrage : version du jeu, diagnostic des images (touche D), init() et écran-titre (simple dégradé, voir css/titre.css). Chargé EN DERNIER. |

#### Interface
| Fichier | Rôle |
|---|---|
| `js/interface/a-faire.js` | Liste « À faire » (guidage du joueur, en haut à gauche). |
| `js/interface/dialogue.js` | Boîte de dialogue : portraits, ouverture, réplique suivante, fermeture. |
| `js/interface/fiche-zone.js` | Fiche de zone (devant une maison) : description de la quête, bouton Lancer. |
| `js/interface/fiche-lieu.js` | Fiche d'une zone d'enquête (touche E devant son entrée) : zone fermée = qui réconcilier ; zone ouverte = les quêtes d'indices. |
| `js/interface/cartes.js` | Grande carte (M) et mini-carte en coin. |
| `js/interface/menu-equipe.js` | Menu équipe (touche R) : grille des persos débloqués. |
| `js/interface/developpeur.js` | Panneau 🛠 Développeur : débloquer des potes, des zones d'enquête et des indices sans refaire les quêtes (pour tester vite). |
| `js/interface/toast.js` | Petits messages qui apparaissent en haut (showToast). |

#### Camp (mode « après le Grand Feu », v21.0)
| Fichier | Rôle |
|---|---|
| `js/camp/donnees.js` | Les données du Camp : les chantiers (CHANTIERS), stats et attaques de combat des potes (STATS_POTES), Ombres des Ténèbres (ombreVague, ombreButin), état `state.camp` (campParDefaut, campFusionner). C'est ICI qu'on règle l'équilibre. |
| `js/camp/panneau.js` | Le panneau 🏕️ Le Camp (touche C, ou E devant le Grand Feu allumé / le Portail) : compteur de cookies, production temps réel + hors ligne (campTick, campAppliquerProduction), construction des chantiers, choix de l'équipe (4 potes max). |
| `js/camp/portail.js` | Le Portail des Ombres, dessiné en code à l'ouest du hub (vortex violet animé une fois le Grand Feu allumé, dalle scellée avant) + sa pancarte. |
| `js/camp/combat.js` | Les combats tour par tour façon Pokémon : la bande (4) contre 1 à 3 Ombres par vague, boss « Écho de la Voix » toutes les 5 vagues, cookies à chaque vague nettoyée, fuite sans pénalité. Logique pure séparée (combatDegats, combatCibleIA, combatCalculerOrdre) pour tester sans navigateur. |

#### Enquête
| Fichier | Rôle |
|---|---|
| `js/enquete/suspects-data.js` | GÉNÉRÉ depuis tableau-des-100-suspects.ods par outils/importer-tableau.py : NE PAS MODIFIER À LA MAIN (modifier le tableau, puis relancer le script). |
| `js/enquete/donnees.js` | L'Affaire du Vendredi 13 : indices (CASE_INDICES), textes des traits, suspects tirés du tableau, témoignages des potes (sans indice). Les 45 suspects viennent de suspects-data.js. |
| `js/enquete/journal.js` | Dossier d'enquête (touche J) : indices trouvés, zones, témoignages, résumé des suspects (barrés à la main dans le tableau, touche B). |
| `js/enquete/tableau.js` | Tableau des suspects (touche B) : tous les suspects (noms seulement) avec leurs caractéristiques ; le joueur les barre À LA MAIN. |

#### Finale
| Fichier | Rôle |
|---|---|
| `js/finale/histoire.js` | Le Procès du Cookie Sacré : TOUT le texte (prologue, accusation, mauvais choix, révélation, combat, aveux, cuisine, Grand Feu, photo). |
| `js/finale/decors.js` | Les dessins de la fin : Grizonnet, les suspects, Naomi, la grand-mère, les décors, le cookie, les images facultatives. |
| `js/finale/boss.js` | Le combat contre Grizonnet en 3 phases (façon Mario contre Bowser) : logique sans navigateur (`bsStep`) puis dessin (`bsDraw`). |
| `js/finale/finale.js` | Le chef d'orchestre (type 'finale') : scènes, choix de l'accusé, combat, reprise, fin de partie. |

#### Rendu (dessin)
| Fichier | Rôle |
|---|---|
| `js/rendu/camera.js` | Conversion monde → écran, test « est-ce visible ? ». |
| `js/rendu/art-pixel.js` | Boîte à outils pixel art : couleurs, bruit déterministe, mini-canevas, contours. |
| `js/rendu/sol.js` | Sol : herbe, chemins de terre, place pavée (rendu par morceaux de 256 px, mis en cache). |
| `js/rendu/arbres.js` | Arbres, buissons, rochers. |
| `js/rendu/emoji-pixel.js` | Emojis redessinés en gros pixels avec contour. |
| `js/rendu/police-pixel.js` | La police en gros pixels du jeu pour les canevas (lettres « Jersey 10 », licence OFL, recopiées en code) : daTexte, daMesure, daCoupe. |
| `js/rendu/maisons.js` | Maisons des persos (verrouillée = volets clos et cadenas ; recrutée = fenêtres allumées). |
| `js/rendu/lieux.js` | Dessin des zones d'enquête dans le hub (portail des Ténèbres, école, maisons des amis / de la famille) + leur pancarte. |
| `js/rendu/place.js` | La place centrale : fontaine, Grand Feu, bancs, lampadaires. |
| `js/rendu/pancartes-papillons.js` | Pancartes (rejouer un mini-jeu), poussière, bulle « ! », papillons. |
| `js/rendu/scene.js` | draw() : toute la scène triée par profondeur (devant / derrière). |
| `js/rendu/personnages.js` | Dessin des persos (sprite PNG) et petits utilitaires de sprites en pixels. |

#### Mini-jeux
| Fichier | Rôle |
|---|---|
| `js/minijeux/noyau.js` | Cœur des mini-jeux : lancement, tutoriel, victoire / défaite (mgSuccess, mgFail), bouton Rejouer, écran de fin. |
| `js/minijeux/etoiles.js` | ÉTOILES : règles de chaque mini-jeu (seuils 2★ / 3★), étoiles bonus ⭐. C'est ICI qu'on règle la difficulté des étoiles. |
| `js/minijeux/outils.js` | Petits outils partagés par les mini-jeux : mélange (mgShuffle), position du pointeur, retour à la ligne, rectangles arrondis. |
| `js/minijeux/da-pixel.js` | DA pixel art des quêtes d'indices : canevas net en double définition, thèmes (bois, ardoise, pierre, gym, foire), bandeau, cartes d'intro, panneaux, jauges, icônes de vies, perso du hub. |
| `js/minijeux/coco-course.js` | Mini-jeu de Coco : la course à vélo contre 5 concurrents, en pixel art (type 'course'). Podium obligatoire : 1er ★★★, 2ᵉ ★★, 3ᵉ ★. |
| `js/minijeux/camille-esquive.js` | Mini-jeu de Camille : esquive des citrons (type 'esquive', étoiles bonus). |
| `js/minijeux/emma-enigmes.js` | Mini-jeu d'Emma : énigmes du sarcasme (type 'enigmes', 3 vies). |
| `js/minijeux/lilie-defile.js` | Mini-jeu de Lilie : défilé éclair (type 'mode'). |
| `js/minijeux/tristan-moto.js` | Mini-jeu de Tristan : course de moto à 3 voies (type 'moto', étoiles bonus). |
| `js/minijeux/noah-avis.js` | Mini-jeu de Noah : l'avis de la honte (type 'avis', 3 vies). |
| `js/minijeux/naomi-rythme.js` | Mini-jeu de Naomi : concert improvisé, jeu de rythme (type 'rythme'). |
| `js/minijeux/saint-pierre-charme.js` | Mini-jeu de Saint-Pierre : la soirée mondaine, 3 jauges de séduction (type 'charme'). |
| `js/minijeux/mm-volley.js` | Mini-jeu de M.M. : volley (type 'volley', étoiles bonus). |
| `js/minijeux/magir-quiz.js` | Mini-jeu de Magir : quiz des private jokes (type 'meme', 3 vies). |
| `js/minijeux/lawisse-collecte.js` | Mini-jeu de Lawisse : collecte de pièces d'or (type 'collecte'). |
| `js/minijeux/callipyge-endurance.js` | Mini-jeu de Callipyge : course d'endurance, sauts par-dessus les cailloux (type 'endurance', étoiles bonus). |
| `js/minijeux/perline-blagues.js` | Mini-jeu de Perline : les blagues (type 'blagues'). |
| `js/minijeux/elais-coiffure.js` | Mini-jeu d'Elaïs : la coiffure (type 'coiffure'). |
| `js/minijeux/tenebres.js` | Quête d'indice des Ténèbres « La Descente » (type 'tenebres') : chef d'orchestre des 3 actes (cartes, lanternes, effets, barre du haut). |
| `js/minijeux/tenebres-lanterne.js` | Ténèbres, acte I « La Lanterne » : crypte dans le noir, 6 lucioles à ramasser, Ombres qui chassent. |
| `js/minijeux/tenebres-gouffre.js` | Ténèbres, acte II « Le Gouffre » : chute dans un puits, on glisse à gauche / droite entre dents de pierre et chauves-souris. |
| `js/minijeux/tenebres-voix.js` | Ténèbres, acte III « La Voix » : esquive dans une boîte face à la Voix des Ténèbres, 4 épreuves, puis elle parle. |
| `js/minijeux/ecole.js` | Quête d'indice de l'École « L'Interro de la salle 211 » (type 'ecole') : chef d'orchestre des 3 épreuves de mémoire (cartes, crayons, effets, barre du haut). |
| `js/minijeux/ecole-paires.js` | École, épreuve 1 « Les Paires » : 12 cartes à retourner, 6 paires d'objets du cartable à retrouver (jeu de mémoire). |
| `js/minijeux/ecole-cloches.js` | École, épreuve 2 « Les Cloches » : une mélodie de 5 cloches qui s'allonge (3 à 7 notes), à écouter puis rejouer (jeu de mémoire). |
| `js/minijeux/ecole-intrus.js` | École, épreuve 3 « L'Intrus » : mémoriser des objets posés sur des pupitres, un rideau tombe, tout se mélange, puis trouver l'objet intrus. |
| `js/minijeux/amis.js` | Quête d'indice des Amis « Le Canapé de la bande » (type 'amis') : chef d'orchestre des 3 épreuves de blocs (coussins, glisser-déposer, effets, barre du haut). |
| `js/minijeux/amis-outils.js` | Quête des Amis (Le Canapé de la bande) : outils communs aux 3 épreuves (têtes des potes en pixels, pièces de puzzle, grille, dessin des tuiles). |
| `js/minijeux/amis-canape.js` | Amis, épreuve 1 « Le grand rangement » : puzzle de blocs façon Block Blast (glisser des pièces à photos de potes sur une grille 8×8 encombrée de valises, lignes pleines effacées). |
| `js/minijeux/amis-puzzle.js` | Amis, épreuve 2 « La photo de groupe » : remplir exactement un cadre avec toutes les pièces (photos de potes) avant la fin du temps. |
| `js/minijeux/amis-pyramide.js` | Amis, épreuve 3 « La pyramide de la bande » : empiler des étages de potes qui glissent (jeu de timing, façon « Stack »), ce qui dépasse tombe. |
| `js/minijeux/famille.js` | Quête d'indice de la Famille « La Maison de Mamie » (type 'famille') : chef d'orchestre des 3 épreuves (pelotes de laine, entrées souris/doigt, effets, barre du haut). |
| `js/minijeux/famille-bocaux.js` | Famille, épreuve 1 « La cave : les bocaux » : tri façon Water Sort (verser les rangées de photos d'un bocal à l'autre, un seul pote par bocal). |
| `js/minijeux/famille-garage.js` | Famille, épreuve 2 « Le garage de Papy » : voitures qui bloquent façon Rush Hour (glisser les voitures, libérer la sortie pour la voiture de Coco). |
| `js/minijeux/famille-grenier.js` | Famille, épreuve 3 « Le grenier emmêlé » : démêler des fils façon Tangle Master (déplacer les photos des potes pour qu'aucun fil ne se croise). |
| `js/minijeux/sport.js` | Quête d'indice de l'École « Le Cours d'EPS » (type 'sport') : chef d'orchestre des 3 épreuves (gourdes, entrées, gymnase, écrans de fin). |
| `js/minijeux/sport-panier.js` | École, EPS, épreuve 1 « Le Panier » : tirer en arrière puis lâcher pour mettre 6 paniers (façon Dunk Shot / Angry Birds). |
| `js/minijeux/sport-escalade.js` | École, EPS, épreuve 2 « Le Mur d'escalade » : rebondir de prise en prise jusqu'à la cloche (façon Doodle Jump). |
| `js/minijeux/sport-soleil.js` | École, EPS, épreuve 3 « 1, 2, 3, Soleil ! » : courir tant que le prof a le dos tourné (façon Squid Game). |
| `js/minijeux/kermesse.js` | Quête d'indice de la Famille « La Kermesse » (type 'kermesse') : chef d'orchestre des 3 stands (barbes à papa, entrées, décor, écrans de fin). |
| `js/minijeux/kermesse-fruits.js` | Famille, Kermesse, stand 1 « Le Coupe-Fruits » : trancher d'un geste les fruits qui sautent, sans toucher les pétards (façon Fruit Ninja). |
| `js/minijeux/kermesse-peluches.js` | Famille, Kermesse, stand 2 « La Pile de Peluches » : lâcher des peluches qui fusionnent quand elles sont pareilles (façon Suika, le jeu de la pastèque). |
| `js/minijeux/kermesse-chenille.js` | Famille, Kermesse, stand 3 « La Chenille » : ramasser toute la bande sans se mordre la queue ni rentrer dans le décor (façon Snake / Slither.io). |

---

## 💾 Limites de la sauvegarde

La partie est enregistrée automatiquement dans le **navigateur** de l'appareil (`localStorage`, clé `zaumunaute_save_v2`). Conséquences, que le joueur est prévenu de lire sur l'écran-titre :

- elle reste **sur cet appareil et dans ce navigateur** : pas de passage d'un téléphone à l'autre, ni d'ordinateur à téléphone ;
- elle **disparaît** si on vide les données du navigateur, ou en navigation privée ;
- sur iPhone, Safari peut **l'effacer après environ une semaine sans jouer** ;
- si le stockage est bloqué, le jeu démarre quand même, simplement sans sauvegarde.

Pour une sauvegarde qui voyage entre appareils, il faudrait un **code de sauvegarde à copier/coller** (pas encore fait).

---

## 🧪 Tester en local

Il suffit d'ouvrir `index.html` dans le navigateur. Si les images ne s'affichent pas (certains navigateurs bloquent `file://`), lancer un petit serveur dans le dossier :

```
python3 -m http.server 8000      # puis ouvrir http://localhost:8000
```

Dans le jeu, **D** (ou **F2**) affiche le diagnostic des images.

## 🌐 Publier sur GitHub Pages

*Settings → Pages → Source : « Deploy from a branch » → branche `main`, dossier `/ (root)`*. Le jeu est alors en ligne à `https://<compte>.github.io/<dépôt>/`. GitHub garde les fichiers en cache ~10 min : après une mise à jour, lancer `outils/changer-version.py` (ça change les `?v=…` qui forcent le rechargement) et recharger sans cache.
