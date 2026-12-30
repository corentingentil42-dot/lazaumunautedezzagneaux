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
// v21.0 : `camp` = l'état du mode « après le Grand Feu » (cookies, chantiers, équipe, record de vagues — voir js/camp/donnees.js).
// Il est null tant que le Grand Feu n'est pas allumé : les anciennes sauvegardes se chargent à l'identique.
let state = { persosDebloques: [], persoActif: 'coco', feuAllume: false, records: {}, indices: [], elimines: [], camp: null, finaleEtape: '' };
function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      v: 3,
      persosDebloques: state.persosDebloques,
      persoActif: state.persoActif,
      feuAllume: state.feuAllume,
      records: state.records,
      indices: state.indices,
      elimines: state.elimines,   // v20.44 : les suspects que le JOUEUR a barrés dans le tableau (js/enquete/tableau.js)
      camp: state.camp,
      caseSolved: caseSolved,
      finaleEtape: state.finaleEtape,   // v21.17 : où on en est dans le procès, pour reprendre si on a quitté
      tutorialDone: tutorialDone
    }));
  } catch (e) { /* navigation privée / stockage bloqué : le jeu marche quand même, sans sauvegarde */ }
}
function readSave() {
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    return (d && (d.v === 2 || d.v === 3) && Array.isArray(d.persosDebloques)) ? d : null;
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
  // v20.44 : suspects barrés à la main (absent des vieilles sauvegardes = aucun) ; on ne garde que ceux qui existent encore.
  const idsSusp = new Set(CASE_SUSPECTS.map(s => s.id));
  state.elimines = Array.isArray(d.elimines) ? d.elimines.filter((id, k, a) => idsSusp.has(id) && a.indexOf(id) === k) : [];
  // v21.0 : l'état du Camp (champ facultatif : une sauvegarde d'avant le Grand Feu n'en a pas).
  state.camp = state.feuAllume ? campFusionner(d.camp) : null;
  lieuxMemoriser();   // les zones déjà ouvertes ne sont pas ré-annoncées
  caseSolved = !!d.caseSolved;
  state.finaleEtape = !caseSolved && FIN_ETAPES.includes(d.finaleEtape) ? d.finaleEtape : '';
  // Coco recruté = la course du tuto a été gagnée : on ne rejoue pas l'intro.
  tutorialDone = !!d.tutorialDone || state.persosDebloques.includes('coco');
  return true;
}
function resetGame() {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  state.persosDebloques = []; state.persoActif = 'coco'; state.feuAllume = false; state.records = {}; state.indices = []; state.elimines = [];
  state.camp = null;   // v21.0 : le Camp repart de zéro avec le reste
  state.finaleEtape = '';
  caseSolved = false; tutorialDone = false;
  pendingTemoignage = null; pendingLieux = []; bandeCompleteToast = false;
  lieuxMemoriser();
}
function fmtTime(sec) { const t = Math.max(0, Math.round(sec)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
