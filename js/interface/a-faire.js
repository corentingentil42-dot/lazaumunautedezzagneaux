/* ============================================================
   js/interface/a-faire.js — Liste « À faire » (guidage du joueur, en haut à gauche).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* ---------- LISTE « À FAIRE » ---------- */
function compassWord(dx, dy) {
  const a = Math.atan2(-dy, dx) * 180 / Math.PI; // 0 = est, 90 = nord (l'axe y du jeu va vers le bas)
  const names = ['à l\'est', 'au nord-est', 'au nord', 'au nord-ouest', 'à l\'ouest', 'au sud-ouest', 'au sud', 'au sud-est'];
  return names[((Math.round(a / 45) % 8) + 8) % 8];
}
function nearestLockedZone() {
  let best = null, bd = Infinity;
  for (const z of zones) {
    if (z.id === 'coco' || state.persosDebloques.includes(z.id)) continue;
    const dx = z.x + z.w / 2 - (player.x + player.w / 2), dy = z.y + z.h / 2 - (player.y + player.h / 2);
    const d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = { z, dx, dy, d }; }
  }
  return best;
}
// La zone ouverte la plus proche où il reste un indice à trouver (null s'il n'y en a pas).
function nearestLieuAFouiller() {
  let best = null, bd = Infinity;
  for (const l of lieux) {
    if (!lieuOuvert(l) || lieuIndicesRestants(l) === 0) continue;
    const dx = l.x + l.w / 2 - (player.x + player.w / 2), dy = l.y + l.h / 2 - (player.y + player.h / 2);
    const d = Math.hypot(dx, dy);
    if (d < bd) { bd = d; best = { l, dx, dy, d }; }
  }
  return best;
}
function todoLines() {
  const L = [];
  if (!state.persosDebloques.includes('coco')) { L.push('Gagner la course d\'entraînement de Coco'); return L; }
  const got = state.persosDebloques.filter(id => id !== 'coco').length;
  const total = PERSONNAGES.length - 1;
  if (got < total) {
    L.push(`Recruter la bande : ${got}/${total}`);
    const n = nearestLockedZone();
    if (n) L.push(`Le plus proche : ${n.z.surnom} (${n.z.zone}), ${compassWord(n.dx, n.dy)}, à ~${Math.round(n.d / 10)} m`);
    const f = nearestLieuAFouiller();
    if (f) L.push(`🔎 Zone ouverte : ${f.l.nom}, ${compassWord(f.dx, f.dy)} (E devant l'entrée)`);
  } else if (!caseTousIndices()) {
    const trouves = CASE_INDICES.filter(i => indiceTrouve(i.trait)).length;
    L.push(`Trouver les indices dans les zones : ${trouves}/${CASE_INDICES.length}`);
    const f = nearestLieuAFouiller();
    if (f) L.push(`🔎 ${f.l.nom}, ${compassWord(f.dx, f.dy)} (E devant l'entrée)`);
  } else if (finProcesPret()) {
    L.push('⚖️ Le procès t\'attend au Grand Feu (E au feu, au centre du hub)');
  } else if (!state.feuAllume) {
    L.push('Allumer le Grand Feu 🔥 au centre du hub');
  } else {
    // v21.0 : le mode Camp (après le Grand Feu)
    L.push('🏕️ Le Camp : chantiers et combats (C, ou E au feu)');
    const prod = campProdParSec();
    if (prod <= 0) L.push('🍪 Construire la Cantine de Perline (C) pour produire des cookies');
    else {
      const chAbordable = CHANTIERS.filter(c => campNiv(c.id) < CAMP_NIVEAU_MAX).sort((a, b) => campCout(a.id) - campCout(b.id))[0];
      if (chAbordable) L.push('🍪 ' + campFmt(Math.floor(state.camp.cookies)) + ' 🍪 — prochain chantier : ' + chAbordable.nom + ' (' + campFmt(campCout(chAbordable.id)) + ')');
    }
    L.push('🌀 Portail des Ombres : record ' + state.camp.vague + ' vague' + (state.camp.vague > 1 ? 's' : '') + " d'affilée — équipe de 4 potes (C)");
  }
  if (!caseSolved) L.push(`Tableau des suspects (B) : ${caseSuspectsRestants()} encore dans le coup`);
  else if (state.feuAllume) L.push('Affaire classée ✔');
  return L.slice(0, 4);
}
let todoLast = '', todoCollapsed = false;
try { todoCollapsed = localStorage.getItem('zaum_todo') === '0'; } catch (e) {}
function updateTodo(force) {
  const panel = document.getElementById('todoPanel');
  const show = (gameState === 'playing' || gameState === 'dialogue');
  if (panel.classList.contains('show') !== show) panel.classList.toggle('show', show);
  if (!show) return;
  const html = todoLines().map(t => '<li>' + pourAppareil(t).replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</li>').join('');
  if (html !== todoLast || force) { todoLast = html; document.getElementById('todoList').innerHTML = html; }
}
function toggleTodo() {
  todoCollapsed = !todoCollapsed;
  document.getElementById('todoPanel').classList.toggle('collapsed', todoCollapsed);
  document.getElementById('todoToggle').textContent = todoCollapsed ? '▸' : '▾';
  try { localStorage.setItem('zaum_todo', todoCollapsed ? '0' : '1'); } catch (e) {}
}
document.getElementById('todoHead').addEventListener('click', toggleTodo);
if (todoCollapsed) { document.getElementById('todoPanel').classList.add('collapsed'); document.getElementById('todoToggle').textContent = '▸'; }
