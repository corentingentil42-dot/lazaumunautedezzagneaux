/* ============================================================
   js/interface/developpeur.js — Panneau 🛠 Développeur : débloquer des potes, des zones d'enquête et des indices sans refaire les quêtes (pour tester vite).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   PANNEAU DÉVELOPPEUR (v20.41) — demande de Coco : « un petit endroit développeur pour débloquer quelqu'un sans faire sa quête »,
   par exemple tout ce qu'il faut pour tester la Zone des Ténèbres d'un seul bouton.
   Il s'ouvre depuis le menu équipe (R / bouton « Équipe ») ou depuis l'écran-titre (bouton discret « 🛠 Développeur »).
   Tout ce qu'il fait passe par la vraie sauvegarde (saveGame) : on retrouve ses changements au prochain lancement.
   Les noms (potes, zones) viennent des données du jeu (PERSONNAGES, lieux) : rien n'est écrit en dur ici,
   donc ajouter ou retirer un perso ne casse pas ce panneau.
   ===================================================================== */

let devRetour = 'playing';      // d'où on vient (et où on retourne) : 'title' | 'teamMenu' | 'playing'
function devEnJeu() { return devRetour !== 'title'; }   // sur l'écran-titre, la partie n'est pas encore lancée : pas de décor, pas de HUD à rafraîchir

function openDevPanel() {
  if (gameState !== 'title' && gameState !== 'teamMenu' && gameState !== 'playing') return;
  devRetour = gameState;
  gameState = 'devPanel';
  // Le panneau s'affiche d'abord, quoi qu'il arrive (comme le menu équipe) : même si le rendu plante, on peut le refermer.
  document.getElementById('devPanel').classList.add('active');
  document.body.classList.add('devOpen');
  try { renderDevPanel(); } catch (err) { console.error('Erreur lors de l\'affichage du panneau développeur :', err); }
}
function closeDevPanel() {
  document.getElementById('devPanel').classList.remove('active');
  document.body.classList.remove('devOpen');
  gameState = devRetour;
  if (devRetour === 'teamMenu') { try { renderTeamGrid(); } catch (err) { console.error(err); } }
  if (devRetour === 'title') majTitreSauvegarde();   // « Commencer » devient « Continuer » si on vient de créer une sauvegarde
}

// ---- Les actions (toutes finissent par devAppliquer) ----
const devAmisIds = () => PERSONNAGES.filter(p => p.id !== 'coco').map(p => p.id);

// Débloque ces potes (et Coco, indispensable : sans lui aucune zone d'enquête ne s'ouvre).
function devDebloquer(ids) {
  if (!state.persosDebloques.includes('coco')) state.persosDebloques.push('coco');
  tutorialDone = true;   // la course du tuto est « gagnée » : pas d'intro à rejouer
  ids.forEach(id => { if (PERSONNAGES.some(p => p.id === id) && !state.persosDebloques.includes(id)) state.persosDebloques.push(id); });
  devAppliquer();
}
// Reverrouille ces potes (Coco reste toujours là). Les records d'étoiles sont gardés.
function devReverrouiller(ids) {
  state.persosDebloques = state.persosDebloques.filter(id => id === 'coco' || !ids.includes(id));
  if (!state.persosDebloques.includes(state.persoActif)) state.persoActif = 'coco';
  devAppliquer();
}
function devBasculer(id) {
  if (state.persosDebloques.includes(id)) devReverrouiller([id]); else devDebloquer([id]);
}
function devIndiceSuivant() {
  const i = CASE_INDICES.find(x => !indiceTrouve(x.trait));
  if (i) trouverIndice(i.trait);
  devAppliquer();
}
function devTousIndices() { CASE_INDICES.forEach(i => trouverIndice(i.trait)); devAppliquer(); }
function devEffacerIndices() { state.indices = []; devAppliquer(); }

// Après chaque action : sauvegarde, annonce des zones qui s'ouvrent, rafraîchit le jeu derrière et le panneau.
function devAppliquer() {
  const avant = new Set(lieuxOuvertsMem);
  const nouveaux = lieuxNouvellementOuverts();     // met aussi la mémoire à jour (zones refermées comprises, voir plus bas)
  lieuxMemoriser();
  saveGame();
  if (devEnJeu()) { refreshWanderers(); updateHUD(); }
  nouveaux.forEach(l => showToast('🔓 ' + l.emoji + ' ' + l.nom + ' s\'ouvre !'));
  const fermes = [...avant].filter(id => !lieuxOuvertsMem.has(id)).map(id => lieux.find(l => l.id === id)).filter(Boolean);
  fermes.forEach(l => showToast('🔒 ' + l.emoji + ' ' + l.nom + ' se referme'));
  renderDevPanel();
}

// Téléportation (en jeu seulement) : on ferme tout et on se pose devant la porte.
function devAller(x, y) {
  if (!devEnJeu()) return;
  player.x = Math.round(x - player.w / 2); player.y = Math.round(y - player.h / 2);
  player.dir = 'down'; player.moving = false;
  document.getElementById('devPanel').classList.remove('active');
  document.getElementById('teamMenu').classList.remove('active');
  document.body.classList.remove('devOpen');
  gameState = 'playing'; devRetour = 'playing';
}

// ---- Le dessin du panneau ----
function devBouton(parent, html, classe, onClick) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'devBtn' + (classe ? ' ' + classe : '');
  b.innerHTML = html;
  b.addEventListener('click', onClick);
  parent.appendChild(b);
  return b;
}
function devSection(parent, titre, aide) {
  const s = document.createElement('section'); s.className = 'devSection';
  const h = document.createElement('h3'); h.textContent = titre; s.appendChild(h);
  if (aide) { const p = document.createElement('p'); p.className = 'devAide'; p.textContent = aide; s.appendChild(p); }
  const rang = document.createElement('div'); rang.className = 'devRang'; s.appendChild(rang);
  parent.appendChild(s);
  return rang;
}
function devEsc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function renderDevPanel() {
  const racine = document.getElementById('devContenu');
  const ancienScroll = racine.scrollTop;
  racine.innerHTML = '';
  const amis = devAmisIds();
  const nbAmis = state.persosDebloques.filter(id => id !== 'coco' && amis.includes(id)).length;
  const nbOuvertes = lieux.filter(lieuOuvert).length;
  document.getElementById('devStatut').textContent =
    `Potes : ${nbAmis}/${amis.length} · Zones d'enquête ouvertes : ${nbOuvertes}/${lieux.length} · Indices : ${state.indices.length}/${CASE_INDICES.length} · Suspects restants : ${casePool().length}/${CASE_SUSPECTS.length}`;

  // 1) Les zones d'enquête : un bouton = on recrute d'un coup tous les potes qu'il faut
  let r = devSection(racine, '🔓 Ouvrir une zone d\'enquête', 'Débloque d\'un coup les potes qu\'il faut (sans faire leurs quêtes).');
  lieux.forEach(l => {
    const ouverte = lieuOuvert(l);
    devBouton(r, `<b>${l.emoji} ${devEsc(l.nom)}</b><small>${ouverte ? '✅ ouverte' : '🔒 fermée'} · ${devEsc(l.requisTxt)}</small>`, ouverte ? 'on' : '', () => {
      const manquants = lieuManquants(l).map(p => p.id);
      if (manquants.length) devDebloquer(manquants);
      else devDebloquer([]);   // déjà ouverte : on s'assure juste que Coco est là et on rafraîchit
    });
  });

  // 2) Tout d'un coup
  r = devSection(racine, '👥 Toute la bande');
  devBouton(r, '<b>🔓 Débloquer tous les potes</b>', '', () => devDebloquer(amis));
  devBouton(r, '<b>🔒 Tout reverrouiller</b><small>garde seulement Coco</small>', 'danger', () => devReverrouiller(amis));

  // 3) Les potes un par un
  r = devSection(racine, '🐑 Les potes un par un', 'Touche un pote pour le débloquer ou le reverrouiller.');
  r.classList.add('devGrille');
  PERSONNAGES.filter(p => p.id !== 'coco').forEach(p => {
    const ok = state.persosDebloques.includes(p.id);
    devBouton(r, `<b>${ok ? '✅' : '🔒'} ${devEsc(p.surnom || p.nom)}</b>`, ok ? 'on' : '', () => devBasculer(p.id));
  });

  // 4) Les indices
  r = devSection(racine, '🔎 Indices de l\'enquête', 'Pour voir le dossier (J) se remplir sans jouer les quêtes des zones.');
  devBouton(r, '<b>🔎 Indice suivant</b>', '', devIndiceSuivant);
  devBouton(r, '<b>🔎 Tous les indices</b>', '', devTousIndices);
  devBouton(r, '<b>🧹 Effacer les indices</b>', 'danger', devEffacerIndices);

  // 5) v21.0 : le Camp (mode après le Grand Feu)
  r = devSection(racine, '🏕️ Le Camp (après le Grand Feu)', "Pour tester le Camp et le Portail des Ombres sans refaire toute l'enquête.");
  devBouton(r, '<b>🔥 Allumer le Grand Feu + ouvrir le Camp</b><small>recrute la bande au complet d\'abord</small>', state.feuAllume ? 'on' : '', () => {
    if (!state.feuAllume) {
      devDebloquer(amis);
      state.feuAllume = true;
      if (!state.camp) state.camp = campFusionner(null);
      state.camp.introVue = true;   // pas besoin de l'intro en mode test
      showToast('🔥 Le Grand Feu est allumé : le Camp est ouvert !');
    } else showToast('🔥 Le Grand Feu est déjà allumé.');
    devAppliquer();
  });
  devBouton(r, '<b>🍪 +500 cookies</b><small>pour tester les chantiers vite</small>', '', () => { if (campDispo()) { state.camp.cookies += 500; showToast('🍪 +500 cookies !'); } devAppliquer(); });
  devBouton(r, '<b>🔥 Éteindre le Grand Feu</b><small>repart avant le Grand Feu (le Camp se referme)</small>', 'danger', () => {
    if (state.feuAllume) { state.feuAllume = false; state.camp = null; showToast('Retour avant le Grand Feu : le Camp est refermé.'); }
    devAppliquer();
  });

  // Le procès (la fin du jeu, v21.17) : pour le revoir ou tester une phase du combat sans rien toucher à la sauvegarde
  if (devEnJeu()) {
    r = devSection(racine, '⚖️ Le procès (la fin)', 'Lance la scène directement, sans rien changer à ta partie.');
    [['🎬 Depuis le début', ''], ['⚔️ Combat, phase 1', 'boss1'], ['⚔️ Combat, phase 2', 'boss2'], ['⚔️ Combat, phase 3', 'boss3'], ['🍪 Les aveux et la fin', 'aveux']].forEach(([nom, etape]) =>
      devBouton(r, '<b>' + nom + '</b>', '', () => { closeDevPanel(); if (gameState === 'teamMenu') closeTeamMenu(); finLancer({ revoir: true, etape }); }));
    devBouton(r, '<b>📁 Rouvrir l\'affaire</b><small>pour rejouer le vrai procès au Grand Feu</small>', 'danger', () => { caseSolved = false; state.finaleEtape = ''; showToast('📁 Affaire rouverte : le procès t\'attend au Grand Feu.'); devAppliquer(); });
  }

  // 6) Téléportation (seulement en jeu)
  if (devEnJeu()) {
    r = devSection(racine, '🚀 Aller quelque part', 'Ferme le panneau et te pose devant l\'entrée.');
    lieux.forEach(l => devBouton(r, `<b>${l.emoji} ${devEsc(l.nom)}</b>`, '', () => devAller(l.entree.x, l.entree.y)));
    devBouton(r, '<b>🌀 Portail des Ombres</b>', '', () => devAller(PORTAIL_OMBRES.entree.x, PORTAIL_OMBRES.entree.y));
    const maison = zones.find(z => z.isHome);
    if (maison) devBouton(r, '<b>🏠 Maison de Coco</b>', '', () => devAller(maison.pnjHome.x + player.w / 2, maison.pnjHome.y + player.h / 2));
    devBouton(r, '<b>🔥 Feu de camp</b>', '', () => devAller(HUB_X, HUB_Y + 60));
  }
  racine.scrollTop = ancienScroll;
}

// Les boutons fixes du panneau (une seule fois, au chargement : tout le HTML est déjà dans la page).
(function brancherDeveloppeur() {
  const fermer = () => { if (gameState === 'devPanel') closeDevPanel(); };
  document.getElementById('btnCloseDev').addEventListener('click', fermer);
  document.getElementById('btnOpenDevTeam').addEventListener('click', () => { if (gameState === 'teamMenu') openDevPanel(); });
  document.getElementById('btnOpenDevTitle').addEventListener('click', () => { if (gameState === 'title') openDevPanel(); });
})();
