/* ============================================================
   js/donnees/creatures.js — Les créatures sauvages (v21) et les zones d'exploration (la Lisière des Ombres).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LES CRÉATURES (v21, « L'Après-Feu ») — depuis que le Grand Feu s'est allumé, des
   Ombres sont revenues rôder autour du camp. Trois familles :
     ombre    : les monstres des Ténèbres (éléments Ténèbres / Nuit)
     bestiole : les petites bêtes nouvelles du camp (éléments variés, plus rigolos)
     pote     : les versions MALÉFIQUES des potes — rares, fortes, en boss de zone.
   Le dessin de chaque créature est dans le code (js/rendu/creatures.js), via son champ `look`.
   `stats(niv)` (combat-moteur.js) fait monter les stats avec le niveau.
   ===================================================================== */
const CREATURES = [
  /* ---- Les Ombres des Ténèbres ---- */
  { id: 'rampouille', nom: 'Rampouille', famille: 'ombre', elem: 'tenebres',
    base: { pv: 34, att: 11, def: 11, vit: 8 },
    coups: [{ nom: 'Étreinte Sombre', puiss: 42 }, { nom: 'Souffle de Gouffre', puiss: 52 }],
    butin: { guimauves: [2, 4], bois: [1, 2] },
    look: { forme: 'blob', corps: '#4b3f6e', ombre: '#2c2347', yeux: '#c9a2ff', taille: 1 } },
  { id: 'ombrelle', nom: 'Ombrelle', famille: 'ombre', elem: 'nuit',
    base: { pv: 30, att: 12, def: 9, vit: 12 },
    coups: [{ nom: 'Coup de Parapluie', puiss: 44 }, { nom: 'Brume Froide', puiss: 50 }],
    butin: { guimauves: [2, 4], bois: [0, 2] },
    look: { forme: 'fantome', corps: '#5a5f8f', ombre: '#343a5e', yeux: '#b8c4ff', taille: 1, extra: 'pointe' } },
  { id: 'crachou', nom: 'Crachou', famille: 'ombre', elem: 'tenebres',
    base: { pv: 32, att: 14, def: 8, vit: 10 },
    coups: [{ nom: 'Crachat d\'Ombre', puiss: 46 }, { nom: 'Griffure Nerveuse', puiss: 50 }],
    butin: { guimauves: [2, 5], bois: [1, 2] },
    look: { forme: 'pointu', corps: '#6b3f8e', ombre: '#3a2352', yeux: '#ffd76b', taille: 0.9, extra: 'cornes' } },
  { id: 'veilleur', nom: 'Le Veilleur', famille: 'ombre', elem: 'nuit',
    base: { pv: 40, att: 12, def: 12, vit: 6 },
    coups: [{ nom: 'Regard Lourd', puiss: 44 }, { nom: 'Poids de la Nuit', puiss: 56 }],
    butin: { guimauves: [3, 5], bois: [1, 3] },
    look: { forme: 'fantome', corps: '#3d4468', ombre: '#222642', yeux: '#ffe9a6', taille: 1.2 } },
  { id: 'nimbus', nom: 'Nimbus Noir', famille: 'ombre', elem: 'tenebres',
    base: { pv: 28, att: 12, def: 8, vit: 14 },
    coups: [{ nom: 'Nuage Basse Pression', puiss: 40 }, { nom: 'Rafale Sombre', puiss: 52 }],
    butin: { guimauves: [2, 4], bois: [0, 2] },
    look: { forme: 'blob', corps: '#52506b', ombre: '#2f2e42', yeux: '#d29bff', taille: 0.95 } },
  { id: 'tenebrion', nom: 'Ténébrion', famille: 'ombre', elem: 'tenebres',
    base: { pv: 44, att: 13, def: 14, vit: 5 },
    coups: [{ nom: 'Carapace Cliquette', puiss: 42 }, { nom: 'Charge Coléoptère', puiss: 58 }],
    butin: { guimauves: [3, 6], bois: [2, 3] },
    look: { forme: 'pointu', corps: '#3a3350', ombre: '#201c30', yeux: '#ff8a5c', taille: 1.15, extra: 'carapace' } },

  /* ---- Les bestioles nouvelles du camp ---- */
  { id: 'guimauve', nom: 'Guimauve Sauvage', famille: 'bestiole', elem: 'fete',
    base: { pv: 38, att: 10, def: 10, vit: 9 },
    coups: [{ nom: 'Câlin Collant', puiss: 38 }, { nom: 'Gigote de Joie', puiss: 46 }],
    butin: { guimauves: [4, 7], bois: [0, 1] },
    look: { forme: 'blob', corps: '#ffe9d6', ombre: '#e8b896', yeux: '#5a3a2a', taille: 1, extra: 'moches' } },
  { id: 'citron', nom: 'Citron Grinçant', famille: 'bestiole', elem: 'energie',
    base: { pv: 30, att: 13, def: 8, vit: 13 },
    coups: [{ nom: 'Pulpe Acide', puiss: 44 }, { nom: 'Zeste Vulcain', puiss: 52 }],
    butin: { guimauves: [2, 5], bois: [1, 2] },
    look: { forme: 'blob', corps: '#f5d020', ombre: '#b8940a', yeux: '#4a3a00', taille: 0.9, extra: 'feuilles' } },
  { id: 'ronron', nom: 'Ronron de Minuit', famille: 'bestiole', elem: 'nuit',
    base: { pv: 34, att: 13, def: 9, vit: 12 },
    coups: [{ nom: 'Griffou', puiss: 44 }, { nom: 'Ronron Hypnotique', puiss: 50 }],
    butin: { guimauves: [2, 4], bois: [1, 2] },
    look: { forme: 'pointu', corps: '#4a4466', ombre: '#2b2740', yeux: '#ffd76b', taille: 1, extra: 'oreilles' } },
  { id: 'bougie', nom: 'Bougie Ravagée', famille: 'bestiole', elem: 'feu',
    base: { pv: 36, att: 12, def: 11, vit: 8 },
    coups: [{ nom: 'Cire Brûlante', puiss: 42 }, { nom: 'Flamme Folle', puiss: 54 }],
    butin: { guimauves: [2, 5], bois: [2, 4] },
    look: { forme: 'blob', corps: '#f3e2c0', ombre: '#c09a6a', yeux: '#7a4a26', taille: 1, extra: 'flamme' } },
  { id: 'confettimal', nom: 'Confettimal', famille: 'bestiole', elem: 'fete',
    base: { pv: 28, att: 12, def: 7, vit: 15 },
    coups: [{ nom: 'Pluie de Paillettes', puiss: 40 }, { nom: 'Serpentin Fouet', puiss: 50 }],
    butin: { guimauves: [2, 4], bois: [0, 1] },
    look: { forme: 'pointu', corps: '#ff6b9d', ombre: '#b83a68', yeux: '#fff', taille: 0.85, extra: 'confettis' } },
  { id: 'voltbourdon', nom: 'Voltbourdon', famille: 'bestiole', elem: 'energie',
    base: { pv: 30, att: 14, def: 8, vit: 14 },
    coups: [{ nom: 'Dard Statique', puiss: 46 }, { nom: 'Bourdon Choc', puiss: 52 }],
    butin: { guimauves: [2, 4], bois: [0, 2] },
    look: { forme: 'pointu', corps: '#ffd76b', ombre: '#a8871f', yeux: '#1e1612', taille: 0.8, extra: 'ailes' } },
  { id: 'braquet', nom: 'Braquet Flamboyant', famille: 'bestiole', elem: 'feu',
    base: { pv: 34, att: 14, def: 10, vit: 11 },
    coups: [{ nom: 'Roue Arrière Ardente', puiss: 46 }, { nom: 'Sillage de Braise', puiss: 54 }],
    butin: { guimauves: [3, 5], bois: [1, 3] },
    look: { forme: 'blob', corps: '#e8722c', ombre: '#9a4413', yeux: '#ffe9a6', taille: 1.05, extra: 'flamme' } },
  { id: 'nuiton', nom: 'Nuiton', famille: 'bestiole', elem: 'nuit',
    base: { pv: 36, att: 12, def: 11, vit: 10 },
    coups: [{ nom: 'Bisou de Lune', puiss: 42 }, { nom: 'Marée Nocturne', puiss: 52 }],
    butin: { guimauves: [2, 5], bois: [1, 2] },
    look: { forme: 'fantome', corps: '#6f7bb5', ombre: '#3f466e', yeux: '#e8ecff', taille: 1, extra: 'lune' } },

  /* ---- Les versions MALÉFIQUES des potes : les boss de zone ---- */
  { id: 'ombre-michel', nom: 'Ombre de Michel', famille: 'pote', elem: 'tenebres', boss: true,
    base: { pv: 62, att: 17, def: 14, vit: 11 },
    coups: [{ nom: 'Service Rebelle', puiss: 48 }, { nom: 'Spirale de Volley Noir', puiss: 62 }],
    butin: { guimauves: [14, 20], bois: [8, 12], etoiles: 2 },
    look: { forme: 'fantome', corps: '#c9622a', ombre: '#2c2347', yeux: '#ff5c5c', taille: 1.25, extra: 'moustache' } },
  { id: 'ombre-perline', nom: 'Ombre de Perline', famille: 'pote', elem: 'tenebres', boss: true,
    base: { pv: 58, att: 18, def: 13, vit: 13 },
    coups: [{ nom: 'Blague qui Pique', puiss: 48 }, { nom: 'Rire Carnavalesque', puiss: 64 }],
    butin: { guimauves: [16, 22], bois: [8, 12], etoiles: 2 },
    look: { forme: 'fantome', corps: '#8b3f8b', ombre: '#2c2347', yeux: '#ff5c5c', taille: 1.2, extra: 'masque' } },
  { id: 'ombre-coco', nom: 'Ombre de Coco', famille: 'pote', elem: 'tenebres', boss: true,
    base: { pv: 70, att: 19, def: 15, vit: 14 },
    coups: [{ nom: 'Sprint de l\'Ombre', puiss: 50 }, { nom: 'Coup de Pédales Fantômes', puiss: 66 }],
    butin: { guimauves: [18, 26], bois: [10, 14], etoiles: 3 },
    look: { forme: 'fantome', corps: '#2f5aa8', ombre: '#1a2f5c', yeux: '#ff5c5c', taille: 1.3, extra: 'casquette' } }
];
function creaturePar(id) { return CREATURES.find(c => c.id === id); }

/* =====================================================================
   LES ZONES D'EXPLORATION (v21) — des lieux posés autour du hub, comme les zones
   d'enquête, mais pour COMBATTRE des créatures sauvages. Le combat est toujours
   OPTIONNEL : rien n'est bloqué sans lui, mais le butin fait avancer bien plus vite.
   pool = créatures qui y rôdent (niveau entre nivMin et nivMax) ; boss = la rencontre
   fixe du fond de zone (niveau fixe). Battre le boss débloque la tente de repos.
   ===================================================================== */
const EXPLORATIONS = {
  lisiere: {
    id: 'lisiere', nom: 'La Lisière des Ombres', emoji: '🌫️',
    ambiance: 'Dès que le Grand Feu s\'est levé, les Ombres sont revenues rôder à sa lueur — juste au bord, là où la lumière finit.',
    pool: ['rampouille', 'ombrelle', 'crachou', 'nimbus', 'guimauve', 'citron', 'ronron', 'bougie', 'confettimal', 'nuiton'],
    nivMin: 1, nivMax: 4,
    boss: 'ombre-michel', bossNiv: 7
  }
};

// L'objet lieu (même structure que les zones d'enquête de lieux.js), posé dans la plus grande trouée
// du cercle des bâtiments. Ouvre dès que Coco est recruté (requis : rien de plus).
const EXPLORATION_LIEUX = Object.values(EXPLORATIONS).map(e => {
  // On cherche l'angle (au rayon des lieux + 80) qui est le PLUS LOIN de tout bâtiment existant.
  const rayon = LIEU_RADIUS + 80;
  let bestA = -Math.PI / 2, bestD = -1;
  for (let k = 0; k < 72; k++) {
    const a = k * Math.PI / 36;
    const x = HUB_X + Math.cos(a) * rayon, y = HUB_Y + Math.sin(a) * rayon;
    let dmin = Infinity;
    for (const z of zones) dmin = Math.min(dmin, Math.hypot(x - (z.x + z.w / 2), y - (z.y + z.h / 2)));
    for (const l of lieux) dmin = Math.min(dmin, Math.hypot(x - (l.x + l.w / 2), y - (l.y + l.h / 2)));
    if (dmin > bestD) { bestD = dmin; bestA = a; }
  }
  const x = Math.round(HUB_X + Math.cos(bestA) * rayon - LIEU_W / 2);
  const y = Math.round(HUB_Y + Math.sin(bestA) * rayon - LIEU_H / 2);
  return {
    id: e.id, nom: e.nom, ambiance: e.ambiance,
    requis: { type: 'liste', ids: [] }, requisTxt: 'finir l\'entraînement de Coco', nbSuspects: 0,
    emoji: e.emoji, forme: 'lisiere', pierre: '#3f5a46', lueur: '#8fe0a8', toit: '#22352a', image: '',
    x, y, w: LIEU_W, h: LIEU_H, angle: bestA, exploration: e,
    entree: { x: x + LIEU_W / 2, y: y + LIEU_H + 28 }
  };
});
// Branché dans la liste des lieux du hub : tout ce qui marche pour une zone d'enquête
// (dessin, carte, interaction, HUD) marche aussi pour une zone d'exploration.
EXPLORATION_LIEUX.forEach(l => lieux.push(l));
function explorationPar(lieuId) { return EXPLORATIONS[lieuId] || null; }
