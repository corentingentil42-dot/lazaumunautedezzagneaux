/* ============================================================
   js/enquete/tableau.js — Tableau des suspects (touche B) : tous les suspects (noms seulement) avec leurs caractéristiques ; le joueur les barre À LA MAIN.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

// v20.44 : avant, chaque indice éliminait tout seul les suspects (calcul automatique, « c'est nul » : Coco). Maintenant le joueur compare
// les indices trouvés (bandeau du haut) aux caractéristiques de chaque suspect et BARRE les lignes en les touchant (`state.elimines`, sauvegardé).
// Aides (toutes facultatives) : colonnes des indices épinglées 📌, cases qui contredisent un indice teintées (case « 💡 Aide »), tri par colonne
// (toucher un titre), filtre par zone, « cacher les barrés ». Aucun sprite : que des noms.

let tbZone = 'tous';                    // onglet de zone : 'tous' ou l'id d'une zone
let tbTri = { trait: null, dir: 0 };    // tri par colonne : dir 0 = ordre du tableau, 1 = « Oui » d'abord, 2 = « Non » d'abord
let tbAide = true, tbCacher = false;    // préférences d'affichage (mémorisées dans ce navigateur, rien d'important)
try { tbAide = localStorage.getItem('zaum_tb_aide') !== '0'; tbCacher = localStorage.getItem('zaum_tb_cacher') === '1'; } catch (e) {}
let tbMsgTimer = null;

// Les valeurs d'une case : true = Oui, false = Non, null = Pas sûr.
const TB_ICONES = { adulte: '🧑', chauve: '🥚', lunettes: '👓', barbe: '🧔', grand: '📏', cheveux_longs: '💇', cheveux_clairs: '👱', sportif: '🏃', entourage: '🤝', sourire: '😄', proche_ecole: '🏫' };

function tbCase(v) { return v === true ? '<span class="tbOui">✔</span>' : (v === false ? '<span class="tbNon">✘</span>' : '<span class="tbPs">?</span>'); }
// Le suspect colle-t-il à TOUS les indices trouvés ? (une case « Pas sûr » ne le contredit pas)
function tbColleAuxIndices(s) { return !state.indices.some(t => suspectDiffere(s, t)); }

function tbZoneFermee(s) { const z = lieuPar(s.lieu); return z && lieuOuvert(z) ? 0 : 1; }   // 1 = zone pas encore ouverte (suspect grisé)

function tbSuspectsVisibles() {
  // v21.6 : on voit TOUS les suspects, ceux des zones pas encore ouvertes sont grisés (et ne se barrent pas) ; les zones ouvertes passent en premier
  let l = CASE_SUSPECTS.filter(s => lieuPar(s.lieu));
  if (tbZone !== 'tous') l = l.filter(s => s.lieu === tbZone);
  l = l.map((s, i) => [s, i]).sort((a, b) => (tbZoneFermee(a[0]) - tbZoneFermee(b[0])) || a[1] - b[1]).map(x => x[0]);
  if (tbTri.trait && tbTri.dir) {
    const rang = v => (tbTri.dir === 1 ? (v === true ? 0 : v === null ? 1 : 2) : (v === false ? 0 : v === null ? 1 : 2));
    l = l.map((s, i) => [s, i]).sort((a, b) => rang(a[0].traits[tbTri.trait]) - rang(b[0].traits[tbTri.trait]) || a[1] - b[1]).map(x => x[0]);
  }
  return l;
}

function tbLigneHtml(s, c) {
  const barre = suspectBarre(s), ferme = tbZoneFermee(s);
  let h = '<tr data-id="' + caseEsc(s.id) + '" class="' + (barre ? 'barre' : '') + (ferme ? ' verrou' : '') + '" title="' + caseEsc(ferme ? '🔒 Zone pas encore ouverte' : s.note) + '"><th scope="row" class="tbNom">' + (ferme ? '<span class="tbCadenas">🔒</span> ' : '') + '<b>' + caseEsc(s.court) + '</b>' +
    (s.relation ? ' <small>(' + caseEsc(s.relation) + ')</small>' : '') + '<span class="tbNote">' + caseEsc(s.note) + '</span></th>';
  for (const t of TABLEAU_TRAITS) {
    const trouve = indiceTrouve(t);
    const conflit = trouve && suspectDiffere(s, t);
    h += '<td class="' + (trouve ? 'tbIndice' : '') + (conflit && tbAide ? ' tbConflit' : '') + '">' + tbCase(s.traits[t]) + '</td>';
  }
  return h + '</tr>';
}

function tbTableHtml() {
  const c = caseCoupable();
  let h = '<thead><tr><th class="tbCoin">Suspect</th>';
  for (const t of TABLEAU_TRAITS) {
    const trouve = indiceTrouve(t), nom = CASE_TRAITS[t].nom;
    const fleche = tbTri.trait === t ? (tbTri.dir === 1 ? ' ▲' : (tbTri.dir === 2 ? ' ▼' : '')) : '';
    h += '<th scope="col" data-trait="' + t + '" class="tbTrait' + (trouve ? ' tbIndice' : '') + '"><span class="tbIco">' + (TB_ICONES[t] || '') + '</span>' + caseEsc(nom) + fleche +
      (trouve ? '<small>📌 ' + (c.traits[t] ? 'OUI' : 'NON') + '</small>' : '') + '</th>';
  }
  h += '</tr></thead><tbody>';
  const vis = tbSuspectsVisibles();
  for (const s of vis) h += tbLigneHtml(s, c);
  return h + '</tbody>';
}

function tbCompteur() {
  const total = CASE_SUSPECTS.length, restants = casePool().length, barres = total - restants;
  return '<b>' + restants + '</b> encore dans le coup · ' + barres + ' barré' + (barres > 1 ? 's' : '') + ' <span class="tbSur">(sur ' + total + ')</span>';
}

function tbRender() {
  const sc = document.getElementById('tbScroll');
  const top = sc ? sc.scrollTop : 0, left = sc ? sc.scrollLeft : 0;
  document.getElementById('tbCompteur').innerHTML = tbCompteur();

  // bandeau des indices trouvés
  const c = caseCoupable();
  let ch = '';
  for (const ind of CASE_INDICES) {
    const l = lieuPar(ind.lieu);
    if (indiceTrouve(ind.trait)) ch += '<span class="tbChip ok">📌 ' + caseEsc(CASE_TRAITS[ind.trait].nom) + ' : <b>' + (c.traits[ind.trait] ? 'OUI' : 'NON') + '</b></span>';
    else ch += '<span class="tbChip">' + (l && lieuOuvert(l) ? '🔎' : '🔒') + ' indice à trouver · ' + caseEsc(l ? l.nom : '?') + '</span>';
  }
  document.getElementById('tbIndices').innerHTML = ch;

  // onglets de zones + options
  let tabs = '<button type="button" class="tbOnglet' + (tbZone === 'tous' ? ' on' : '') + '" data-zone="tous">Tous</button>';
  for (const l of lieux) {
    const sl = CASE_SUSPECTS.filter(s => s.lieu === l.id);
    if (lieuOuvert(l)) tabs += '<button type="button" class="tbOnglet' + (tbZone === l.id ? ' on' : '') + '" data-zone="' + l.id + '">' + caseEsc(l.emoji + ' ' + l.nom) + ' <small>' + sl.filter(s => !suspectBarre(s)).length + '/' + sl.length + '</small></button>';
    else tabs += '<button type="button" class="tbOnglet ferme' + (tbZone === l.id ? ' on' : '') + '" data-zone="' + l.id + '">🔒 ' + caseEsc(l.nom) + ' <small>' + sl.length + '</small></button>';
  }
  tabs += '<span class="tbSep"></span>' +
    '<button type="button" class="tbOption' + (tbAide ? ' on' : '') + '" data-opt="aide" title="Teinte en rouge les cases qui contredisent un indice trouvé">💡 Aide</button>' +
    '<button type="button" class="tbOption' + (tbCacher ? ' on' : '') + '" data-opt="cacher">🙈 Cacher les barrés</button>' +
    '<button type="button" class="tbOption" data-opt="reset">↺ Tout remettre</button>';
  document.getElementById('tbOnglets').innerHTML = tabs;

  const tb = document.getElementById('tbTable');
  tb.className = tbCacher ? 'cacheBarres' : '';
  tb.innerHTML = tbTableHtml();

  // zones fermées + zone vide
  let bas = '';
  const fermees = lieux.filter(l => !lieuOuvert(l));
  if (!lieux.some(lieuOuvert)) bas += '<p class="tbVide">Aucune zone d\'enquête ouverte pour l\'instant : tous les suspects sont grisés. Réconcilie des potes pour ouvrir des zones (la carte, touche M, les montre) : chaque zone ouverte dégrise ses suspects.</p>';
  if (fermees.length) bas += '<p class="tbFerme">🔒 Les suspects grisés viennent de zones pas encore ouvertes (' + fermees.map(l => caseEsc(l.emoji + ' ' + l.nom)).join(', ') + ') : réconcilie d\'autres potes pour les débloquer, tu pourras alors les barrer.</p>';
  document.getElementById('tbBas').innerHTML = pourAppareil(bas);
  if (sc) { sc.scrollTop = top; sc.scrollLeft = left; }
}

function tbMsg(txt, ton) {
  const m = document.getElementById('tbMsg'); if (!m) return;
  m.textContent = txt; m.className = ton || '';
  clearTimeout(tbMsgTimer); tbMsgTimer = setTimeout(() => { m.textContent = ''; m.className = ''; }, 5200);
}

// Barrer / remettre un suspect (un seul toucher sur sa ligne)
function tbBarrer(id) {
  const s = CASE_SUSPECTS.find(x => x.id === id); if (!s) return;
  if (tbZoneFermee(s)) { tbMsg('🔒 Zone pas encore ouverte : tu pourras barrer ce suspect quand tu l\'auras débloquée.'); return; }
  const i = state.elimines.indexOf(id), barre = i < 0;
  if (barre) state.elimines.push(id); else state.elimines.splice(i, 1);
  saveGame();
  Snd.play(barre ? 'select' : 'blip');
  const tr = document.querySelector('#tbTable tr[data-id="' + id + '"]');
  if (tr) tr.classList.toggle('barre', barre);
  document.getElementById('tbCompteur').innerHTML = tbCompteur();
  // les compteurs des onglets suivent
  tbMajOnglets();
  // petit garde-fou : on vient de barrer quelqu'un qui colle à tous les indices trouvés (rien ne dit qu'il est innocent !)
  if (barre && state.indices.length && tbColleAuxIndices(s)) tbMsg('⚠️ ' + s.court + ' colle avec tous les indices trouvés. Tu es sûr de vouloir le barrer ?', 'alerte');
  else if (barre && !state.indices.length) tbMsg('Pas encore d\'indice : barrer au hasard, c\'est risqué. Fouille les zones d\'abord !', 'alerte');
}
function tbMajOnglets() {
  document.querySelectorAll('#tbOnglets .tbOnglet[data-zone]').forEach(b => {
    const z = b.dataset.zone; if (z === 'tous') return;
    const sl = CASE_SUSPECTS.filter(s => s.lieu === z), sm = b.querySelector('small');
    if (sm) sm.textContent = sl.filter(s => !suspectBarre(s)).length + '/' + sl.length;
  });
}

function tbTrier(trait) {
  if (tbTri.trait !== trait) tbTri = { trait, dir: 1 }; else tbTri.dir = (tbTri.dir + 1) % 3;
  if (!tbTri.dir) tbTri.trait = null;
  tbRender(); document.getElementById('tbScroll').scrollTop = 0;
}

function openTableau() {
  tbRender();
  document.getElementById('tableauSuspects').classList.add('active');
  gameState = 'tableau';
  document.getElementById('tbScroll').scrollTop = 0;
  const m = document.getElementById('tbMsg'); m.textContent = ''; m.className = '';
  if (state.indices.length) tbMsg('Compare les indices 📌 aux caractéristiques : touche un suspect pour le barrer (re-touche pour le remettre).');
  Snd.play('open');
}
function closeTableau() {
  document.getElementById('tableauSuspects').classList.remove('active');
  if (gameState === 'tableau') gameState = 'playing';
  Snd.play('blip');
  try { updateTodo(true); } catch (e) {}   // la ligne « Dossier : N suspects encore dans le coup » de la liste « À faire »
}
function toggleTableau() { if (document.getElementById('tableauSuspects').classList.contains('active')) closeTableau(); else openTableau(); }

document.getElementById('btnTbClose').addEventListener('click', () => { if (gameState === 'tableau') closeTableau(); });
document.getElementById('tableauSuspects').addEventListener('click', (e) => {
  if (gameState !== 'tableau') return;
  const tr = e.target.closest('tr[data-id]');
  if (tr) { tbBarrer(tr.dataset.id); return; }
  const th = e.target.closest('th[data-trait]');
  if (th) { tbTrier(th.dataset.trait); return; }
  const on = e.target.closest('.tbOnglet[data-zone]');
  if (on) { tbZone = on.dataset.zone; tbRender(); document.getElementById('tbScroll').scrollTop = 0; return; }
  const op = e.target.closest('.tbOption[data-opt]');
  if (op) {
    const o = op.dataset.opt;
    if (o === 'aide') { tbAide = !tbAide; try { localStorage.setItem('zaum_tb_aide', tbAide ? '1' : '0'); } catch (x) {} }
    else if (o === 'cacher') { tbCacher = !tbCacher; try { localStorage.setItem('zaum_tb_cacher', tbCacher ? '1' : '0'); } catch (x) {} }
    else if (o === 'reset') {
      if (!state.elimines.length) { tbMsg('Personne n\'est barré.'); return; }
      if (op.dataset.sur !== '1') { op.dataset.sur = '1'; op.textContent = '↺ Sûr ? Re-touche'; setTimeout(() => { op.dataset.sur = ''; op.textContent = '↺ Tout remettre'; }, 3000); return; }
      state.elimines = []; saveGame(); Snd.play('blip');
    }
    tbRender();
  }
});
