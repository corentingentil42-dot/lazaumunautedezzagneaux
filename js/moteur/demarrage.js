/* ============================================================
   js/moteur/demarrage.js — Démarrage : version du jeu, diagnostic des images (touche D), init() et écran-titre (simple dégradé, voir css/titre.css). Chargé EN DERNIER.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* ============ INITIALISATION ============ */
const GAME_VERSION = 'v20.44';
// Diagnostic (touche D) : teste en direct les fichiers de Coco pour voir
// ce qui se charge et ce qui manque, et affiche d'où le jeu est ouvert.
function runDiagnostics() {
  const box = document.getElementById('debugOverlay');
  const tests = [
    'assets/tuto-coco/hello.png',
    'assets/tuto-coco/explain.png',
    'assets/tuto-coco/determined.png',
    'assets/tuto-coco/happy.png',
    'assets/portraits/coco.png',
    'assets/portraits/coco.jpg',
    'assets/portraits/coco.jpeg',
    'assets/sprites/coco.png'
  ];
  const etats = new Array(tests.length).fill('pending');
  const render = () => {
    box.innerHTML = `
      <h3>🔍 Diagnostic des images — ${GAME_VERSION}</h3>
      <p><b>Tu joues la version ${GAME_VERSION}.</b> Si tu ne vois PAS ce numéro quand tu appuies sur D, tu joues un vieux fichier du jeu.</p>
      <p><b>Fichier ouvert depuis :</b> <span class="chemin">${location.href}</span></p>
      <p>Le dossier « assets » doit être <b>dans le même dossier que ce fichier-ci</b> (pas à côté du dossier, DANS le même dossier).</p>
      <p style="margin-top:12px;"><b>Sprites de persos :</b> ${spritesLoaded}/${spritesTotal} chargés.</p>
      <p style="margin-top:12px;"><b>Fichiers de Coco :</b></p>
      ${tests.map((t, i) => `<div>${etats[i] === 'ok' ? '<span class="ok">✅ trouvé</span>' : etats[i] === 'ko' ? '<span class="ko">❌ introuvable</span>' : '⏳ test en cours…'} <span class="chemin">${t}</span></div>`).join('')}
      <button onclick="document.getElementById('debugOverlay').style.display='none'">Fermer</button>
    `;
  };
  render();
  box.style.display = 'block';
  tests.forEach((src, i) => {
    const img = new Image();
    img.onload = () => { etats[i] = 'ok'; render(); };
    img.onerror = () => { etats[i] = 'ko'; render(); };
    img.src = src;
  });
}
// Diagnostic assets : si AUCUNE image de Coco ne se charge (ni expressions
// du tuto, ni portrait), le dossier assets est absent ou mal placé — on le
// dit clairement au joueur au lieu de rester silencieux en mode dégradé.
function checkAssetsPresence() {
  const tests = [
    'assets/tuto-coco/hello.png',
    'assets/portraits/coco.png',
    'assets/portraits/coco.jpg',
    'assets/portraits/coco.jpeg'
  ];
  let restant = tests.length, reussis = 0;
  const fini = () => {
    if (restant === 0 && reussis === 0) {
      const w = document.getElementById('assetsWarning');
      if (w) w.style.display = 'block';
    }
  };
  tests.forEach(src => {
    const img = new Image();
    img.onload = () => { reussis++; restant--; fini(); };
    img.onerror = () => { restant--; fini(); };
    img.src = src;
  });
}
// Textes de l'écran-titre selon qu'il existe une sauvegarde (rappelée aussi quand le panneau développeur en crée une, js/interface/developpeur.js).
function majTitreSauvegarde() {
  const hs = hasSave();
  document.getElementById('btnTitleStart').textContent = hs ? '▶ Continuer' : '▶ Commencer';
  document.getElementById('btnTitleNew').style.display = hs ? 'inline-block' : 'none';
  // (texte clavier sur ordinateur, texte « toucher » sur téléphone : les classes hintKb / hintTouch sont gérées par le CSS)
  document.getElementById('titlePrompt').innerHTML = hs
    ? '<span class="hintKb">Entrée : continuer · N : nouvelle partie</span><span class="hintTouch">Ta partie t\'attend : touche « Commencer »</span>'
    : '<span class="hintKb">Appuie sur Entrée pour commencer</span><span class="hintTouch">Touche « Commencer » pour jouer</span>';
}
(async function init() {
  loadGame();
  checkAssetsPresence();
  document.getElementById('assetsWarningOk').addEventListener('click', () => { document.getElementById('assetsWarning').style.display = 'none'; });
  preloadTutoImages();
  document.getElementById('titleVersion').textContent =
    GAME_VERSION + ' · Appuie sur D (ou F2) pour le diagnostic des images';
  const result = await loadAllSprites();
  console.log(`✅ ${result.loaded} sprites chargés, ${result.failed} manquants.`);
  // Cache l'écran de chargement et montre l'écran-titre
  document.getElementById('loadingScreen').style.display = 'none';
  document.getElementById('titleScreen').style.display = 'flex';
  document.body.classList.add('onTitle');
  gameState = 'title';
  majTitreSauvegarde();
  // v20.40 : la question « Ordinateur ou Téléphone ? » de l'écran-titre (logique dans js/moteur/tactile.js).
  // Tant qu'elle n'a pas de réponse, « Commencer » est caché : le jeu demande D'ABORD l'appareil.
  const elModeQuestion = document.getElementById('modeQuestion');
  const elModeBtns = document.getElementById('modeBtns');
  const elModeResume = document.getElementById('modeResume');
  const elTitlePrompt = document.getElementById('titlePrompt');
  const elTitleBtns = document.querySelector('.titleBtns');
  function rafraichirModeUI() {
    const demande = !appareilChoisi;
    elModeQuestion.style.display = demande ? 'block' : 'none';
    elModeBtns.style.display = demande ? 'flex' : 'none';
    elModeResume.hidden = demande;
    elTitlePrompt.style.display = demande ? 'none' : '';
    elTitleBtns.style.display = demande ? 'none' : 'flex';
    if (!demande) document.getElementById('modeResumeNom').textContent = (appareilChoisi === 'pc') ? 'Ordinateur' : 'Téléphone / tablette';
  }
  document.getElementById('btnModePc').addEventListener('click', () => { choisirAppareil('pc'); rafraichirModeUI(); });
  document.getElementById('btnModeTactile').addEventListener('click', () => { choisirAppareil('tactile'); rafraichirModeUI(); });
  document.getElementById('btnModeChanger').addEventListener('click', () => { oublierChoixAppareil(); rafraichirModeUI(); });
  rafraichirModeUI();
  document.getElementById('btnTitleStart').addEventListener('click', () => startGame(false));
  document.getElementById('btnTitleNew').addEventListener('click', newGameFromTitle);
  // Écran-titre : simple dégradé (css/titre.css), rien à dessiner tant qu'on n'a pas lancé la partie.
  lancerVeilleMiseAJour();   // (js/moteur/verif-version.js) : recharge tout seul si une version plus récente est en ligne
})();
