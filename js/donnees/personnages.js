/* ============================================================
   js/donnees/personnages.js — Liste des persos (id, surnom, couleurs, traits). C'est ICI qu'on ajoute / change un perso.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LA Z'AUMUNAUTÉ DEZ Z'AGNEAUX
   Sprites PNG externes : grille 4 lignes × 5 colonnes
   Ligne 0 = Face (bas) | Ligne 1 = Gauche | Ligne 2 = Droite | Ligne 3 = Dos (haut)
   ===================================================================== */

/* =====================================================================
   v21 — LES COMBATS (« L'Après-Feu ») : chaque pote a un bloc `cb` pour le combat au tour par tour :
     elem  : son élément (cercle des forces : js/donnees/elements.js — feu → fete → nuit → energie → tenebres → feu)
     pv/att/def/vit : ses stats de BASE (elles montent avec le niveau, voir js/donnees/attaques.js)
     coups : ses 3 attaques, débloquées aux niveaux 1 / 5 / 12 (règles dans js/donnees/attaques.js)
   ===================================================================== */
const CB_STATS_DEFAUT = { pv: 46, att: 13, def: 10, vit: 11 };

const PERSONNAGES = [
  { id:'coco', nom:'Coco', surnom:'Coco', zone:'Le Circuit',
    theme:'course / vélo', emoji:'🚴', couleur:'#2f5aa8',
    cb:{ elem:'feu', pv:46, att:13, def:10, vit:11, coups:['Coup de Pédale','Sillage Éclair','Sprint du Chef'] },
    quete:{ nom:'La Course de Coco', desc:'Course à vélo contre 5 concurrents : évite les chutes, profite des sillages et des boosts, et termine sur le podium !', type:'course' } },
  { id:'lawisse', nom:'Lawisse', surnom:'Lawisse', zone:'La Pyramide d\'Or',
    theme:'Égypte + Israël + argent', emoji:'💰', couleur:'#3a7fb0',
    cb:{ elem:'energie', pv:44, att:13, def:11, vit:11, coups:['Pièce Filante','Coup de Clé','Pluie d\'Or'] },
    quete:{ nom:'Le Trésor Maudit', desc:'Ramasse 50 pièces d\'or en 80s en évitant bandits et pièges !', type:'collecte' } },
  { id:'mm', nom:'M.M.', surnom:'M.M.', zone:'Le Volley Dôme',
    theme:'volley magique', emoji:'🏐', couleur:'#c9622a',
    cb:{ elem:'fete', pv:52, att:12, def:13, vit:8, coups:['Smash Magique','Service Spirale','Volley Volcanique'] },
    quete:{ nom:'Tournoi de Volley Magique', desc:'Renvoie 20 ballons, la vitesse augmente au fil du temps !', type:'volley' } },
  { id:'callipyge', nom:'Callipyge', surnom:'Callipyge', zone:'La Piste Infinie',
    theme:'course à pied / dépassement de soi', emoji:'🏃‍♀️', couleur:'#e75480',
    cb:{ elem:'energie', pv:40, att:13, def:9, vit:14, coups:['Foulée de Fer','Sprint Final','Dépassement Ultime'] },
    quete:{ nom:'Le Dépassement de Soi', desc:'Cours 300m en sautant les obstacles, ta vitesse augmente au fil de la course !', type:'endurance' } },
  { id:'berline', nom:'Perline', surnom:'Perline', zone:'Le Théâtre des Mots',
    theme:'humour / jeux de mots', emoji:'🎭', couleur:'#8b3f8b',
    cb:{ elem:'fete', pv:42, att:14, def:9, vit:12, coups:['Blague Saumâtre','Clown Toile','Rire Tonnerre'] },
    quete:{ nom:'Le Rire Contagieux', desc:'Fais rire 30 spectateurs avec tes blagues !', type:'blagues' } },
  { id:'elais', nom:'Elaïs', surnom:'Elaïs', zone:'Le Salon de Coiffure',
    theme:'coiffure / frange légendaire', emoji:'💇', couleur:'#a06b34',
    cb:{ elem:'feu', pv:44, att:13, def:10, vit:12, coups:['Frange Éclair','Sèche-Cheveau','Coupe Canon'] },
    quete:{ nom:'Le Relooking Légendaire', desc:'Coupe 3 franges au bon endroit !', type:'coiffure' } },
  { id:'camille', nom:'Camille', surnom:'Camille', zone:'La Cuisine Maudite',
    theme:'cuisine / anti-agrumes', emoji:'🍋', couleur:'#f5d020',
    cb:{ elem:'fete', pv:42, att:13, def:10, vit:13, coups:['Zeste Piquant','Citron Bondissant','Esquive Suprême'] },
    quete:{ nom:'Fuir les Agrumes', desc:'Survis 30 secondes en évitant les citrons !', type:'esquive' } },
  { id:'emma', nom:'Emma', surnom:'Emma', zone:'La Grande Bibliothèque',
    theme:'intello / sarcasme', emoji:'📚', couleur:'#5a3a7a',
    cb:{ elem:'nuit', pv:38, att:15, def:9, vit:10, coups:['Réplique Cinglante','Sarcasme Aiguisé','Silence de Bibliothèque'] },
    quete:{ nom:'L\'Énigme du Sarcasme', desc:'Résous 10 énigmes sans perdre tes 3 vies !', type:'enigmes' } },
  { id:'lilie', nom:'Lilie', surnom:'Lilie', zone:'Le Défilé Éclair',
    theme:'mode', emoji:'👗', couleur:'#e75480',
    cb:{ elem:'fete', pv:44, att:12, def:11, vit:11, coups:['Paillette Étoile','Tenue de Gala','Défilé Éblouissant'] },
    quete:{ nom:'Le Défilé Éclair', desc:'Assemble la tenue parfaite : pas de chrono, le jury juge ton style !', type:'mode' } },
  { id:'noe', nom:'Magir', surnom:'Magir', zone:'Le Studio Meme',
    theme:'memes / gifs', emoji:'😂', couleur:'#4caf50',
    cb:{ elem:'nuit', pv:42, att:14, def:9, vit:12, coups:['Gif Animée','Meme Maléfique','Boucle Infinie'] },
    quete:{ nom:'Le Meme Parfait', desc:'Réponds à 10 questions sur les private jokes du groupe (3 vies) !', type:'meme' } },
  { id:'tristan', nom:'Tristan', surnom:'Tristan', zone:'L\'Autoroute Folle',
    theme:'moto / vitesse', emoji:'🏍️', couleur:'#c62828',
    cb:{ elem:'energie', pv:42, att:14, def:10, vit:13, coups:['Wheeling Étourdissant','Poussée Turbo','Nuit Blanche'] },
    quete:{ nom:'La Course de Moto', desc:'Survis 25s en esquivant les obstacles !', type:'moto' } },
  { id:'noah', nom:'Noah', surnom:'Noah', zone:'Le Terrain Maudit',
    theme:'foot / pires avis', emoji:'⚽', couleur:'#2e7d32',
    cb:{ elem:'fete', pv:46, att:13, def:11, vit:10, coups:['Tacle de la Honte','Frappe Framboise','Avis Dernier Cri'] },
    quete:{ nom:'L\'Avis de la Honte', desc:'Donne 5 avis de la honte en 5 secondes chacun !', type:'avis' } },
  { id:'naomi', nom:'Naomi', surnom:'Naomi', zone:'Le Conservatoire',
    theme:'musique', emoji:'🎻', couleur:'#8b6a3a',
    cb:{ elem:'nuit', pv:40, att:13, def:10, vit:12, coups:['Note Piquée','Valse Sombre','Concert Nocturne'] },
    quete:{ nom:'Le Concert Improvisé', desc:'Joue la mélodie en rythme (A S D F) !', type:'rythme' } },
  { id:'sinclair', nom:'Saint-Pierre', surnom:'Saint-Pierre', zone:'Le Bar Mondain',
    theme:'charme / fumée', emoji:'🍸', couleur:'#2a2a2a',
    cb:{ elem:'tenebres', pv:44, att:14, def:11, vit:9, coups:['Souffle de Fumée','Regard de Braise','Dernier Service'] },
    quete:{ nom:'La Soirée Mondaine', desc:'Remplis les jauges de 3 invités !', type:'charme' } },
  { id:'maeva', nom:'Maeva', surnom:'Maeva', zone:'Le Gymnase',
    theme:'basket', emoji:'🏀', couleur:'#e8722c',
    cb:{ elem:'energie', pv:44, att:13, def:10, vit:12, coups:['Fronde Précise','Panier Plié','Triple Étincelle'] },
    quete:{ nom:'Le Concours de Tirs', desc:'10 paniers, 3 ballons, zéro filet !', type:'basket' } }
];
