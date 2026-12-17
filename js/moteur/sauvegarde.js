/* ============================================================
   js/moteur/sauvegarde.js — Sauvegarde automatique (localStorage) : saveGame, loadGame, resetGame.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

// ---- SAUVEGARDE AUTOMATIQUE (v20.23) ----
// Réactivée à ta demande (elle était coupée avant). Tout est gardé dans le navigateur
// (localStorage) : potes recrutés, perso actif, records, indices trouvés dans les zones d'enquête, affaire classée,
// Grand Feu. Le bouton « Nouvelle partie » de l'écran-titre efface tout.
const SAVE_KEY = 'zaumunaute_save_v2';
// indices : les traits du coupable déjà découverts dans les zones d'enquête (voir CASE_INDICES, enquete/donnees.js).
// v21 (« L'Après-Feu ») : le combat et le butin vivent dans la même sauvegarde.
//   combat.equipe : les ids des potes qui combattent (1 à 4) · combat.niveaux / combat.xp : niveaux et XP de chaque pote
//   combat.pv : les PV actuels de chaque pote (ils restent d'un combat à l'autre) · combat.upg : les améliorations achetées
//   butin : les ressources (🍪 guimauves, 🪵 bois, ⭐ étoiles) · tutoCombat / cbIntro : tutos déjà vus · bossBattus : les boss déjà vaincus
let state = { persosDebloques: [], persoActif: 'coco', feuAllume: false, records: {}, indices: [],
  combat: { equipe: [], niveaux: {}, xp: {}, pv: {}, upg: {} },
  butin: { guimauves: 0, bois: 0, etoiles: 0 },
  tutoCombat: false, cbIntro: false, bossBattus: {} };
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 4,
      persosDebloques: state.persosDebloques,
      persoActif: state.persoActif,
      feuAllume: state.feuAllume,
      records: state.records,
      indices: state.indices,
      caseSolved: caseSolved,
      tutorialDone: tutorialDone,
      combat: state.combat,
      butin: state.butin,
      tutoCombat: state.tutoCombat,
      cbIntro: state.cbIntro,
      bossBattus: state.bossBattus
    }));
  } catch (e) { /* navigation privée / stockage bloqué : le jeu marche quand même, sans sauvegarde */ }
}
function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return (d && (d.v === 2 || d.v === 3 || d.v === 4) && Array.isArray(d.persosDebloques)) ? d : null;
  } catch (e) { return null; }
}
function hasSave() { const d = readSave(); return !!(d && d.persosDebloques.length); }
function loadGame() {
  const d = readSave();
  if (!d) return false;
  const ids = new Set(PERSONNAGES.map(p => p.id));
  state.persosDebloques = d.persosDebloques.filter(id => ids.has(id));
  state.persoActif = (ids.has(d.persoActif) && state.persosDebloques.includes(d.persoActif)) ? d.persoActif : 'coco';
  state.feuAllume = !!d.feuAllume;
  state.records = {};
  // On ne garde que les records des persos qui existent encore (un perso retiré du jeu ne doit pas laisser de trace dans une vieille sauvegarde).
  // v20.37 : les quêtes d'indices (mini-jeux des zones) rangent leur record sous « indice:<trait> » ; on ne garde que ceux dont l'indice existe encore.
  const traitsRec = new Set(CASE_INDICES.map(i => 'indice:' + i.trait));
  if (d.records && typeof d.records === 'object') Object.keys(d.records).forEach(k => { if (ids.has(k) || traitsRec.has(k)) state.records[k] = d.records[k]; });
  // v20.25 : avant, les étoiles dépendaient du nombre d'essais. Désormais elles mesurent la performance :
  // les anciens records repartent à 1★ (victoire) et se rattrapent en rejouant.
  if (d.v < 3) Object.keys(state.records).forEach(k => { const r = state.records[k]; if (r) r.stars = r.wins ? 1 : 0; });
  // v20.35 : les « recoupements » (d.recrops) n'existent plus, on les ignore. Les indices viennent des zones ; on ne garde que ceux qui existent encore.
  const traitsOk = new Set(CASE_INDICES.map(i => i.trait));
  state.indices = Array.isArray(d.indices) ? d.indices.filter((t, k, a) => traitsOk.has(t) && a.indexOf(t) === k) : [];
  // v21 : le combat, le butin et les boss (vieilles sauvegardes = valeurs par défaut, rien à recalculer).
  const combat = (d.combat && typeof d.combat === 'object') ? d.combat : {};
  state.combat = {
    equipe: Array.isArray(combat.equipe) ? combat.equipe.filter(id => ids.has(id)).slice(0, 4) : [],
    niveaux: combat.niveaux && typeof combat.niveaux === 'object' ? combat.niveaux : {},
    xp: combat.xp && typeof combat.xp === 'object' ? combat.xp : {},
    pv: combat.pv && typeof combat.pv === 'object' ? combat.pv : {},
    upg: combat.upg && typeof combat.upg === 'object' ? combat.upg : {}
  };
  // On ne garde les niveaux / XP / PV / améliorations que des persos qui existent encore.
  ['niveaux', 'xp', 'pv', 'upg'].forEach(cle => {
    Object.keys(state.combat[cle]).forEach(id => { if (!ids.has(id)) delete state.combat[cle][id]; });
  });
  const butin = (d.butin && typeof d.butin === 'object') ? d.butin : {};
  state.butin = {
    guimauves: Math.max(0, Math.floor(butin.guimauves) || 0),
    bois: Math.max(0, Math.floor(butin.bois) || 0),
    etoiles: Math.max(0, Math.floor(butin.etoiles) || 0)
  };
  state.tutoCombat = !!d.tutoCombat;
  state.cbIntro = !!d.cbIntro;
  state.bossBattus = (d.bossBattus && typeof d.bossBattus === 'object') ? d.bossBattus : {};
  lieuxMemoriser();   // les zones déjà ouvertes ne sont pas ré-annoncées
  caseSolved = !!d.caseSolved;
  // Coco recruté = la course du tuto a été gagnée : on ne rejoue pas l'intro.
  tutorialDone = !!d.tutorialDone || state.persosDebloques.includes('coco');
  return true;
}
function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  state.persosDebloques = []; state.persoActif = 'coco'; state.feuAllume = false; state.records = {}; state.indices = [];
  state.combat = { equipe: [], niveaux: {}, xp: {}, pv: {}, upg: {} };
  state.butin = { guimauves: 0, bois: 0, etoiles: 0 };
  state.tutoCombat = false; state.cbIntro = false; state.bossBattus = {};
  caseSolved = false; tutorialDone = false;
  pendingTemoignage = null; pendingLieux = []; bandeCompleteToast = false;
  lieuxMemoriser();
}
function fmtTime(sec) { const t = Math.max(0, Math.round(sec)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
