/* ============================================================
   js/enquete/journal.js — Dossier d'enquête (touche J) : indices trouvés, suspects restants, zones, témoignages. Calcul du « qui reste ? ».
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

let pendingTemoignage = null;
let pendingLieux = [];     // zones qui viennent de s'ouvrir : annoncées après le témoignage du pote (voir noyau.js)
let caseSolved = false;    // réservé à la future scène d'accusation (pas encore jouable : reste toujours false pour l'instant)

// ---- Le calcul des suspects (v20.35) ----
// Un indice = un trait du coupable (colonne du tableau). Quand il est trouvé, il élimine tous les suspects dont la valeur pour ce trait
// est SÛRE et différente de celle du coupable. Un « Pas sûr » (null) n'élimine personne : le suspect reste « à confirmer ».
function caseCoupable() { return CASE_SUSPECTS.find(s => s.coupable); }
function indiceDef(trait) { return CASE_INDICES.find(i => i.trait === trait); }
function indiceTrouve(trait) { return state.indices.includes(trait); }
// Enregistre un indice trouvé (une seule fois). Renvoie true si c'est un nouvel indice.
function trouverIndice(trait) {
  if (!indiceDef(trait) || indiceTrouve(trait)) return false;
  state.indices.push(trait);
  saveGame();
  return true;
}
function suspectDiffere(s, trait) {
  const c = caseCoupable();
  return s.traits[trait] != null && c.traits[trait] != null && s.traits[trait] !== c.traits[trait];
}
// Le premier indice trouvé qui élimine ce suspect (null = toujours dans le coup).
function suspectEliminePar(s) {
  if (s.coupable) return null;
  return state.indices.find(t => suspectDiffere(s, t)) || null;
}
function casePool() { return CASE_SUSPECTS.filter(s => !suspectEliminePar(s)); }
function caseSuspectsRestants() { return casePool().length; }
function caseTousIndices() { return CASE_INDICES.every(i => indiceTrouve(i.trait)); }
// La phrase de l'indice, selon la valeur du coupable (« il est GRAND » / « il n'est PAS grand »).
function phraseIndice(trait) {
  const t = CASE_TRAITS[trait], c = caseCoupable();
  return c.traits[trait] ? t.vrai : t.faux;
}
function caseEsc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function lieuPar(id) { return lieux.find(l => l.id === id); }

function suspectLigneHtml(s) {
  const nom = '<b>' + caseEsc(s.court) + '</b>' + (s.relation ? ' (' + caseEsc(s.relation) + ')' : '');
  const par = suspectEliminePar(s);
  if (par) {
    const c = caseCoupable(), t = CASE_TRAITS[par];
    return '<div class="caseItem missing">❌ ' + nom + ' — éliminé : ' + caseEsc(t.nom) + ' ' + (s.traits[par] ? '✔' : '✘') + ' (le coupable : ' + (c.traits[par] ? '✔' : '✘') + ')</div>';
  }
  const aConfirmer = state.indices.filter(t => s.traits[t] == null).map(t => CASE_TRAITS[t].nom);
  return '<div class="caseItem">🔍 ' + nom + ' — ' + caseEsc(s.note) +
    (aConfirmer.length ? '<br><span class="casePiece">⚠️ à confirmer : « Pas sûr » pour ' + caseEsc(aConfirmer.join(', ')) + '</span>' : '') + '</div>';
}

function caseJournalHtml() {
  const recruited = PERSONNAGES.filter(p => p.id !== 'coco' && state.persosDebloques.includes(p.id));
  const pool = casePool();
  const tous = caseTousIndices();
  const nbInd = CASE_INDICES.length, trouves = CASE_INDICES.filter(i => indiceTrouve(i.trait)).length;
  let h = '';
  h += '<span class="caseStamp">' + (caseSolved ? '✔ AFFAIRE CLASSÉE' : (tous ? 'DERNIÈRE LIGNE DROITE' : 'ENQUÊTE EN COURS')) + '</span>';
  h += '<p class="caseIntro">' + caseEsc(CASE_INTRO) + '</p>';

  // --- les indices : un par trait du coupable, cachés dans les zones
  h += '<h4>INDICES SUR LE COUPABLE (' + trouves + '/' + nbInd + ')</h4>';
  for (const ind of CASE_INDICES) {
    const l = lieuPar(ind.lieu);
    if (indiceTrouve(ind.trait)) {
      h += '<div class="caseItem">✔ INDICE : ' + caseEsc(phraseIndice(ind.trait)) + '.<br><span class="casePiece">trouvé dans : ' + (l ? caseEsc(l.emoji + ' ' + l.nom) : '?') + '</span></div>';
    } else if (l && lieuOuvert(l)) {
      h += '<div class="caseItem missing">🔎 Pas encore trouvé : il se cache dans « ' + caseEsc(l.nom) + ' » (zone ouverte, va fouiller).</div>';
    } else {
      h += '<div class="caseItem missing">🔒 Indice caché dans « ' + caseEsc(l ? l.nom : '?') + ' » (zone fermée).</div>';
    }
  }

  // --- les zones d'enquête
  h += '<h4>LES ZONES D\'ENQUÊTE (' + lieux.filter(lieuOuvert).length + '/' + lieux.length + ' ouvertes)</h4>';
  for (const l of lieux) {
    const n = CASE_INDICES.filter(i => i.lieu === l.id), nt = n.filter(i => indiceTrouve(i.trait)).length;
    if (lieuOuvert(l)) {
      h += '<div class="caseItem">🔓 <b>' + caseEsc(l.emoji + ' ' + l.nom) + '</b> — ' + caseEsc(l.ambiance) + '<br><span class="casePiece">' + nt + '/' + n.length + ' indice' + (n.length > 1 ? 's' : '') + ' trouvé' + (nt > 1 ? 's' : '') + ' · ' + l.nbSuspects + ' suspects</span></div>';
    } else {
      const man = lieuManquants(l).map(p => p.surnom);
      h += '<div class="caseItem missing">🔒 <b>' + caseEsc(l.emoji + ' ' + l.nom) + '</b> — fermée. À réconcilier : ' + caseEsc(man.length ? man.join(', ') : '…') + '.</div>';
    }
  }

  // --- les suspects, par zone (chapitres) : seules les zones ouvertes montrent leurs suspects
  h += '<h4>LES SUSPECTS — ' + pool.length + ' encore dans le coup (sur ' + CASE_SUSPECTS.length + ')</h4>';
  for (const l of lieux) {
    const sl = CASE_SUSPECTS.filter(s => s.lieu === l.id);
    if (!lieuOuvert(l)) {
      h += '<div class="caseItem missing">🔒 ' + caseEsc(l.emoji + ' ' + l.nom) + ' : ' + sl.length + ' suspects à rencontrer (zone fermée).</div>';
      continue;
    }
    const restants = sl.filter(s => !suspectEliminePar(s)).length;
    h += '<div class="caseItem caseZone"><b>' + caseEsc(l.emoji + ' ' + l.nom) + '</b> — ' + restants + '/' + sl.length + ' encore dans le coup</div>';
    for (const s of sl.filter(s => !suspectEliminePar(s))) h += suspectLigneHtml(s);
    for (const s of sl.filter(s => suspectEliminePar(s))) h += suspectLigneHtml(s);
  }

  // --- les témoignages (aucun indice dedans)
  h += '<h4>TÉMOIGNAGES DE LA BANDE (' + recruited.length + '/' + (PERSONNAGES.length - 1) + ')</h4>';
  for (const p of PERSONNAGES) {
    if (p.id === 'coco') continue;
    if (state.persosDebloques.includes(p.id)) {
      const t = CASE_TEMOIGNAGES[p.id];
      h += '<div class="caseItem"><b>' + caseEsc(p.surnom) + '</b> — ' + caseEsc(t.court) + '<br><span class="casePiece">📎 ' + caseEsc(t.piece) + '</span></div>';
    } else {
      h += '<div class="caseItem missing">' + caseEsc(p.surnom) + ' — pas encore entendu.</div>';
    }
  }

  // --- la note du dossier
  h += '<h4>NOTE DU DOSSIER</h4>';
  if (tous) {
    h += '<div class="caseItem">🧩 <b>Tous les indices sont réunis.</b> Il reste ' + pool.length + ' suspect' + (pool.length > 1 ? 's' : '') + ' que ces indices ne départagent pas : <b>' +
      caseEsc(pool.map(s => s.court).join(', ')) + '</b>. Un seul est le coupable. C\'est là que ça va se jouer (la suite arrive bientôt).</div>';
  } else {
    h += '<div class="caseItem">' + (lieux.some(lieuOuvert)
      ? 'Aucun pote ne donne d\'indice : ils ouvrent des zones, et ce sont les zones qui cachent les indices. Va fouiller les zones ouvertes (touche E devant l\'entrée), et réconcilie le reste de la bande pour ouvrir les autres.'
      : 'Aucun pote ne donne d\'indice : réconcilie-les pour ouvrir les zones (la carte, touche M, les montre). Ce sont les zones qui cachent les indices.') + '</div>';
  }
  return h;
}
function toggleCaseJournal() {
  const el = document.getElementById('caseJournal');
  if (el.classList.contains('active')) {
    el.classList.remove('active');
    if (gameState === 'caseJournal') gameState = 'playing';
  } else {
    document.getElementById('caseContent').innerHTML = caseJournalHtml();
    el.classList.add('active');
    gameState = 'caseJournal';
  }
}
document.getElementById('btnCaseClose').addEventListener('click', () => { if (gameState === 'caseJournal') toggleCaseJournal(); });
document.getElementById('caseJournal').addEventListener('click', (e) => {
  if (e.target.id === 'caseJournal' && gameState === 'caseJournal') toggleCaseJournal();
});
