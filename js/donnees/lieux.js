/* ============================================================
   js/donnees/lieux.js — Les zones de l'enquête (Ténèbres, École, Amis, Famille) : position dans le monde, règle d'ouverture, look. Distinct des « zones » = maisons des potes (zones.js).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LES ZONES DE L'ENQUÊTE (v20.35) — dans le code on les appelle « lieux » pour ne pas les confondre avec les `zones` (= les maisons des potes).
   La liste, les noms, les ambiances et les règles d'ouverture viennent du tableau (TABLEAU_LIEUX, fabriqué par outils/importer-tableau.py).
   Ici : ce que le tableau ne dit pas — où elles se trouvent, leur couleur, leur emblème, l'image éventuelle.
   Une zone s'ouvre quand les potes demandés sont réconciliés (recrutés). Les indices qu'on y trouve : voir CASE_INDICES (enquete/donnees.js).
   ===================================================================== */

// Le look de chaque zone. image : PNG facultatif (voir PROMPTS-IMAGES.md) ; sans fichier, le jeu dessine tout seul (js/rendu/lieux.js).
// pref : direction voulue autour du hub, en degrés (0 = est, 90 = sud, -90 = nord) ; la zone se pose dans la « trouée » la plus proche entre deux maisons.
const LIEUX_STYLE = {
  tenebres: { emoji: '🌑', forme: 'portail', pref: -135, pierre: '#4b3f6e', lueur: '#b07cff', toit: '#2c2347', image: 'assets/lieux/tenebres.png' },
  ecole:    { emoji: '🏫', forme: 'ecole',   pref: -45,  pierre: '#b4553a', lueur: '#ffd76b', toit: '#7a3a2a', image: 'assets/lieux/ecole.png' },
  amis:     { emoji: '🤝', forme: 'maison',  pref: 135,  pierre: '#4d8f9c', lueur: '#ffcf6b', toit: '#2f6a78', image: 'assets/lieux/amis.png' },
  famille:  { emoji: '🏡', forme: 'maison',  pref: 45,   pierre: '#c08a52', lueur: '#ffb86b', toit: '#8a4f2b', image: 'assets/lieux/famille.png' }
};
const LIEU_STYLE_DEFAUT = { emoji: '📍', forme: 'portail', pref: 0, pierre: '#7a7a8a', lueur: '#ffffff', toit: '#444455', image: '' };

const LIEU_RADIUS = 800;      // distance du hub (les maisons des potes sont à 1050) : les zones se posent à l'intérieur du cercle, entre deux routes
const LIEU_W = 220, LIEU_H = 150;   // emprise au sol (solide, comme une maison). Le dessin fait 240 × 184 (voir rendu/lieux.js)

// Dit si la règle d'ouverture d'une zone est remplie. Coco (le joueur) est toujours là, mais il doit avoir fini le tuto.
function lieuRegleOk(regle) {
  const ids = (state.persosDebloques || []);
  if (!ids.includes('coco')) return false;
  const amis = PERSONNAGES.filter(p => p.id !== 'coco').map(p => p.id);
  if (!regle || regle.type === 'aucun') return false;
  if (regle.type === 'liste') return regle.ids.every(id => ids.includes(id));
  if (regle.type === 'tous-sauf') return amis.filter(id => !regle.ids.includes(id)).every(id => ids.includes(id));
  return amis.every(id => ids.includes(id));   // 'tous'
}
// Les amis qu'il reste à réconcilier pour ouvrir la zone (liste de persos).
function lieuManquants(l) {
  const ids = (state.persosDebloques || []);
  const r = l.requis;
  let requis;
  if (r.type === 'liste') requis = r.ids;
  else if (r.type === 'tous-sauf') requis = PERSONNAGES.filter(p => p.id !== 'coco' && !r.ids.includes(p.id)).map(p => p.id);
  else requis = PERSONNAGES.filter(p => p.id !== 'coco').map(p => p.id);
  return requis.filter(id => !ids.includes(id)).map(id => PERSONNAGES.find(p => p.id === id)).filter(Boolean);
}
function lieuOuvert(l) { return lieuRegleOk(l.requis); }

// Placement : on prend les « trouées » entre deux maisons voisines (là où il n'y a pas de route), sauf celle du sud (maison de Coco).
function normAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a <= -Math.PI) a += Math.PI * 2; return a; }
function lieuxTrouees() {
  const angs = zones.filter(z => !z.isHome).map(z => normAngle(z.angle)).sort((a, b) => a - b);
  const t = [];
  for (let i = 0; i < angs.length; i++) {
    const a = angs[i], b = i + 1 < angs.length ? angs[i + 1] : angs[0] + Math.PI * 2;
    const m = normAngle((a + b) / 2);
    if (Math.abs(normAngle(m - Math.PI / 2)) < 0.2) continue;   // le sud est pour la maison de Coco
    t.push(m);
  }
  return t;
}
const lieux = (() => {
  const libres = lieuxTrouees();
  const actifs = TABLEAU_LIEUX.filter(l => l.actif);
  const res = [];
  for (const def of actifs) {
    const st = Object.assign({}, LIEU_STYLE_DEFAUT, LIEUX_STYLE[def.id] || {});
    // trouée la plus proche de la direction voulue
    const pref = st.pref * Math.PI / 180;
    let best = -1, bd = Infinity;
    libres.forEach((m, i) => { const d = Math.abs(normAngle(m - pref)); if (d < bd) { bd = d; best = i; } });
    const angle = best >= 0 ? libres.splice(best, 1)[0] : pref;
    const cx = HUB_X + Math.cos(angle) * LIEU_RADIUS, cy = HUB_Y + Math.sin(angle) * LIEU_RADIUS;
    const x = Math.round(cx - LIEU_W / 2), y = Math.round(cy - LIEU_H / 2);
    res.push({
      id: def.id, nom: def.nom, ambiance: def.ambiance, requis: def.requis, requisTxt: def.requisTxt, nbSuspects: def.nbSuspects,
      emoji: st.emoji, forme: st.forme, pierre: st.pierre, lueur: st.lueur, toit: st.toit, image: st.image,
      x, y, w: LIEU_W, h: LIEU_H, angle,
      entree: { x: x + LIEU_W / 2, y: y + LIEU_H + 28 }   // là où on se tient pour appuyer sur E
    });
  }
  return res;
})();

// Les indices cachés dans une zone, et combien il en reste à trouver (CASE_INDICES : enquete/donnees.js).
function lieuIndices(l) { return CASE_INDICES.filter(i => i.lieu === l.id); }
function lieuIndicesRestants(l) { return lieuIndices(l).filter(i => !indiceTrouve(i.trait)).length; }

// Zones déjà ouvertes (en mémoire : sert à annoncer « 🔓 La zone X s'ouvre ! » une seule fois, au bon moment).
let lieuxOuvertsMem = new Set();
function lieuxMemoriser() { lieuxOuvertsMem = new Set(lieux.filter(lieuOuvert).map(l => l.id)); }
// À appeler après un recrutement : renvoie les zones qui viennent de s'ouvrir.
function lieuxNouvellementOuverts() {
  const nouveaux = lieux.filter(l => lieuOuvert(l) && !lieuxOuvertsMem.has(l.id));
  nouveaux.forEach(l => lieuxOuvertsMem.add(l.id));
  return nouveaux;
}
