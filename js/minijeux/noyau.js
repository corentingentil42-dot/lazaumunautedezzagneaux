/* ============================================================
   js/minijeux/noyau.js — Cœur des mini-jeux : lancement, tutoriel, victoire / défaite (mgSuccess, mgFail), bouton Rejouer, écran de fin.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* ============ MINI-JEUX ============ */
const MINIGAMES = {};
let activeMiniGame = null, mgAnimationId = null, mgState = null;
let mgTries = 0; // échecs de suite sur le même défi (affiché seulement : « Tentative n°X »)
let tutoCallback = null;

function showTutorial(title, lines, keysList, callback) {
  document.getElementById('tutoTitle').textContent = title;
  const content = document.getElementById('tutoContent');
  content.innerHTML = '';
  lines.forEach(l => {
    const p = document.createElement('p');
    p.textContent = l;
    content.appendChild(p);
  });
  if (keysList && keysList.length) {
    const kd = document.createElement('div');
    kd.className = 'keys';
    keysList.forEach(k => {
      const kb = document.createElement('div');
      kb.className = 'keyBadge';
      kb.textContent = k;
      kd.appendChild(kb);
    });
    content.appendChild(kd);
  }
  document.getElementById('tutorialOverlay').classList.add('active');
  tutoCallback = callback;
}
document.getElementById('tutoBtn').addEventListener('click', () => {
  Snd.play('select');
  document.getElementById('tutorialOverlay').classList.remove('active');
  if (tutoCallback) { tutoCallback(); tutoCallback = null; }
});

/* ---------- TAILLE DU CANEVAS DES MINI-JEUX « CANVAS » ----------
   Le jeu occupe le plus grand rectangle (même format que le canevas, 8:5) qui rentre dans la zone de jeu. On le calcule ici
   plutôt que par « max-height: 100% » en CSS, qui se comporte différemment d'un navigateur à l'autre.
   Écran peu haut (téléphone en paysage, ≤ 460 px) : mode « presque plein écran » (classe mg-compact) = plus de cadre ni de
   marges autour du jeu. Et si l'écran est assez large pour qu'il reste de la place de chaque côté du jeu (ex. 832×384), le titre et
   le bouton « Quitter » se rangent dans ces marges (classe mg-wide) au lieu de prendre une ligne en haut du jeu. */
const MG_MARGE_MIN = 104;   // px : largeur minimale d'une marge pour y ranger le titre / « Quitter »
function mgFitCanvas() {
  const cont = document.getElementById('miniGameContainer'), box = document.getElementById('mgBody'), c = document.getElementById('mgCanvas');
  if (!cont || !box || !c || !cont.classList.contains('active') || !cont.classList.contains('mgIsCanvas')) return;
  const ratio = c.width / c.height;
  // « Plein écran » = écran tactile (téléphone / tablette) OU écran très court. On ne se fie PAS qu'à la hauteur : le navigateur de certains téléphones
  // annonce une fenêtre de ~1560×720 px CSS (mode « version pour ordinateur », zoom d'affichage…), et le jeu restait alors petit au milieu (v20.28-20.30).
  const court = document.body.classList.contains('touch') || window.innerHeight <= 460;
  cont.classList.toggle('mg-compact', court);
  let marge = 0;
  if (court) {
    const l1 = Math.min(cont.clientWidth, cont.clientHeight * ratio);        // taille du jeu s'il prend toute la hauteur
    marge = Math.floor((cont.clientWidth - l1) / 2);
  }
  const wide = court && marge >= MG_MARGE_MIN;
  cont.classList.toggle('mg-wide', wide);
  cont.style.setProperty('--mg-marge', Math.max(0, marge - 12) + 'px');
  // sur ordinateur (souris) le jeu n'est jamais agrandi au-delà de sa taille interne (comme avant) ; en mode plein écran il prend toute la place
  const w = Math.floor(Math.min(box.clientWidth, box.clientHeight * ratio, court ? 1e9 : (+c.dataset.largeur || c.width)));
  c.style.width = w + 'px'; c.style.height = Math.floor(w / ratio) + 'px';
}
if (window.ResizeObserver) new ResizeObserver(() => mgFitCanvas()).observe(document.getElementById('miniGameContainer'));
window.addEventListener('resize', mgFitCanvas);

function launchMiniGame(zone, opts) {
  gameState = 'miniGame';
  mgTries = (opts && opts.retry) ? mgTries + 1 : 0;
  document.getElementById('zoneOverlay').classList.remove('active');
  document.getElementById('miniGameContainer').classList.add('active');
  document.getElementById('mgTitle').textContent = zone.quete.nom;
  document.getElementById('mgStats').innerHTML = `<span>${zone.nom} • <b>${zone.zone}</b></span>`;
  document.getElementById('mgMessage').classList.remove('active');
  const mg = MINIGAMES[zone.quete.type];
  const mgCont = document.getElementById('miniGameContainer');
  mgCont.classList.toggle('mgIsCanvas', !!mg && mg.type === 'canvas');
  if (mg && mg.type === 'canvas') mgFitCanvas(); else mgCont.classList.remove('mg-compact', 'mg-wide');
  if (!mg) {
    document.getElementById('mgCanvas').style.display = 'none';
    const dom = document.getElementById('mgDOM');
    dom.style.display = 'flex';
    dom.innerHTML = `<h3 style="color:#ffd76b">Mini-jeu "${zone.quete.type}" à venir</h3>`;
    activeMiniGame = null; return;
  }
  const mgCanvas = document.getElementById('mgCanvas');
  const mgDOM = document.getElementById('mgDOM');
  mgCanvas.style.display = 'none'; mgDOM.style.display = 'none'; mgDOM.innerHTML = '';
  if (mgAnimationId) cancelAnimationFrame(mgAnimationId);
  mgAnimationId = null;
  mgState = { zone, won: false, over: false, startTime: performance.now() };

  // v21.9 : sur téléphone, les tutos parlent du joystick et du doigt (dit(clavier/souris, téléphone))
  const tel = document.body.classList.contains('touch'), dit = (pc, mobile) => tel ? mobile : pc;
  const tutos = {
    course: { title: "🚴 La Course de Coco", lines: [dit("← → pour diriger, ↑ pour pédaler à fond, ↓ pour freiner.", "Joystick à gauche ou à droite pour diriger, vers le bas pour freiner. Tu pédales tout seul."), "Tu cours contre 5 concurrents ! Foncer dans un coureur ou un rocher te fait TOMBER : tu repars au ralenti.", "Colle-toi derrière un coureur pour profiter de son sillage 💨 (+10 %). Les plaques ⚡ donnent un boost ; l'herbe et la boue te freinent.", "Il faut finir sur le podium : 1er ★★★ · 2ᵉ ★★ · 3ᵉ ★. Plus bas, on recommence !"], keys: dit(["← → Diriger", "↑ Pédaler", "↓ Freiner"], ["🕹️ Joystick"]) },
    moto: { title: "🏍️ La Course de Moto", lines: ["Tu roules sur une autoroute à 3 voies.", "Esquive les VOITURES et les CÔNES en changeant de voie.", "Survis 25 secondes, ça accélère !"], keys: [dit("← → Changer de voie", "🕹️ Joystick : changer de voie")] },
    endurance: { title: "🏃‍♀️ Le Dépassement de Soi", lines: ["Tu cours automatiquement vers la droite, à vive allure.", dit("Appuie sur ESPACE pour sauter les obstacles — c'est un jeu de réflexes !", "Touche le gros bouton ⤒ pour sauter les obstacles — c'est un jeu de réflexes !"), "Le HUD affiche ton rythme (3 à 25 km/h) qui grimpe doucement.", "Atteins 300m !"], keys: [dit("ESPACE ou ↑ Sauter", "Bouton ⤒ : sauter")] },
    volley: { title: "🏐 Tournoi de Volley", lines: [dit("Bouge M.M. avec ← →.", "Bouge M.M. avec le joystick."), "La barre dorée au-dessus de sa tête renvoie la balle : mets-la dessous !", "Ça accélère au fil du temps.", "20 renvois pour gagner !"], keys: [dit("← → Bouger M.M.", "🕹️ Joystick")] },
    blagues: { title: "🎭 Le Rire Contagieux", lines: [dit("Clique sur les bulles JAUNES (bonnes blagues).", "Touche les bulles JAUNES (bonnes blagues)."), "Évite les GRISES (mauvaises), tu n'as droit qu'à 2 erreurs.", "Fais rire 30 spectateurs avant la fin du chrono, ça s'accélère !"], keys: [dit("Clic gauche sur les jaunes", "Touche les jaunes")] },
    coiffure: { title: "✂️ Le Relooking Légendaire", lines: [dit("Clique sur les ciseaux au départ du trait, sans relâcher.", "Pose le doigt sur les ciseaux au départ du trait et ne le lève plus."), "Suis le tracé : un couloir très étroit délimite la marge d'erreur.", "Si tu sors du couloir, c'est raté direct (comme au jeu du calamar !).", "Si tu lâches trop tôt, tu reprends la frange depuis le début.", "3 franges à couper sur 3 victimes : Lawisse, puis Noah, puis Noé. " + dit("Clique", "Touche") + " sur Suivant après chaque coupe pour continuer."], keys: [dit("Clic maintenu + glisser", "Doigt posé + glisser")] },
    collecte: { title: "💰 Le Trésor Maudit", lines: ["Ramasse les pièces d'or.", "Évite les bandits et les pièges — le drapeau te rend temporairement imbattable !", "50 pièces d'or en 80s !"], keys: [dit("← ↑ → ↓ Déplacement", "🕹️ Joystick")] },
    esquive: { title: "🍋 Fuir les Agrumes", lines: ["Bouge pour éviter les citrons.", "Une large bande jaune clignotante traverse l'écran : elle montre le couloir EXACT du prochain citron, à sa taille. Sors de la bande !", "Survis 30 secondes !"], keys: [dit("← ↑ → ↓ Déplacement", "🕹️ Joystick")] },
    rythme: { title: "🎻 Le Concert Improvisé", lines: [dit("Appuie sur", "Touche les boutons") + " A, S, D, F quand la note atteint la zone, en suivant la valse de Shostakovitch !", "30 notes réussies pour faire danser tout le parquet !"], keys: [dit("A S D F", "Boutons A S D F")] },
    avis: { title: "⚽ L'Avis de la Honte", lines: [dit("Choisis l'avis le plus ABSURDE avec 1, 2, 3 ou clic.", "Touche l'avis le plus ABSURDE."), "5 avis de la honte, 5 secondes chacun !", "Tu as 3 vies : chaque erreur en coûte une. À zéro, c'est la honte totale."], keys: [dit("1 2 3 Choix", "Touche un avis")] },
    meme: { title: "🎭 Le Meme Parfait", lines: ["Un quiz sur les private jokes du groupe !", "Une mauvaise réponse se grise : il faut retrouver la bonne pour passer à la question suivante.", "3 erreurs au total sur tout le quiz font perdre.", "9 questions à réussir pour gagner !"], keys: [dit("Clic sur une réponse", "Touche une réponse")] },
    enigmes: { title: "📚 L'Énigme du Sarcasme", lines: ["Emma te pose 10 énigmes, 25 secondes chacune.", dit("Réponds avec 1, 2, 3, 4 ou la souris.", "Touche la bonne réponse."), "Tu as 3 vies : chaque erreur en coûte une. À zéro, son regard méprisant te suivra à vie."], keys: [dit("1 2 3 4 Répondre", "Touche une réponse")] },
    mode: { title: "👗 Le Défilé Éclair", lines: ["Compose la tenue parfaite, SANS chrono : prends le temps qu'il te faut.", "Choisis UNE pièce dans chacune des 4 catégories.", "Puis valide : le jury note ton style... et l'harmonie haut-bas aussi !"], keys: [dit("Clic pour choisir", "Touche pour choisir"), "Valider quand tu es prêt !"] },
    charme: { title: "🍸 La Soirée Mondaine", lines: ["Trois personnes à draguer, une par une.", "Chaque bonne réplique fait grimper la jauge, chaque ratée la fait chuter.", "Jauge pleine = dragué(e). Jauge à zéro ou plus de moments = raté, mais tu passes à la suivante.", "Il te faut au moins 1 jauge pleine sur 3 pour gagner."], keys: [dit("Clic ou 1 2 3 pour répondre", "Touche une réplique")] },
    tenebres: { title: "🏮 La Descente des Ténèbres", lines: ["Trois épreuves d'affilée, trois lanternes par épreuve : chaque contact en éteint une, et on repart tout de suite.", "I · La Lanterne : ramasse 6 lucioles dans la crypte noire. Les yeux dans le noir sont des Ombres : fuis-les !", "II · Le Gouffre : tombe en glissant à gauche et à droite, entre les piques et les chauves-souris.", "III · La Voix : esquive ses attaques dans une petite boîte. À la fin, elle te dit ce qu'elle sait.", "Si tu tombes à zéro lanterne, tu reprends au début de l'acte où tu as perdu."], keys: [dit("← ↑ → ↓ Déplacement", "🕹️ Joystick")] },
    ecole: { title: "✏️ L'Interro de la salle 211", lines: ["Le Tableau noir a tout vu, mais il oublie vite : prouve-lui que tu as de la mémoire. Trois épreuves, quatre crayons par épreuve : chaque erreur en casse un.", "I · Les Paires : retourne les cartes et retrouve les 6 paires. Les 7 premiers essais ratés sont gratuits.", "II · Les Cloches : écoute la mélodie des 5 cloches, puis rejoue-la. Elle s'allonge jusqu'à 7 notes.", "III · L'Intrus : mémorise les objets, le rideau tombe, tout se mélange et un objet est remplacé : lequel est l'intrus ?", "Si tu casses ton dernier crayon, tu reprends au début de l'épreuve où tu as perdu."], keys: dit(["Clic", "Cloches : 1 2 3 4 5"], ["Toucher"]) },
    amis: { title: "🛋️ Le Canapé de la bande", lines: ["Le reçu est tout au fond du canapé, sous les potes et les valises. Trois épreuves très différentes, quatre coussins par épreuve : chaque blocage, chrono ou étage raté en dégonfle un.", "I · Le grand rangement : glisse les pièces (des photos de potes) sur la grille. Une ligne ou colonne pleine disparaît : fais partir TOUTES les valises.", "II · La photo de groupe : remplis le cadre EXACTEMENT avec toutes les pièces avant la fin du chrono. Trois photos d'affilée.", "III · La pyramide : un étage de potes glisse de gauche à droite, " + dit("clique", "touche l'écran") + " pour le lâcher pile sur l'étage du dessous. Ce qui dépasse tombe.", "Si tu perds ton dernier coussin, tu reprends au début de l'épreuve où tu as perdu."], keys: dit(["Glisser-déposer à la souris", "Pyramide : clic / espace"], ["Glisser avec le doigt", "Pyramide : toucher"]) },
    sport: { title: "🏀 Le Cours d'EPS", lines: ["La machine à café du gymnase a vu passer le voleur, mais elle ne parle qu'à ceux qui survivent au cours d'EPS. Trois épreuves, quatre gourdes par épreuve.", "I · Le Panier : tire en arrière et lâche, comme un lance-pierre. Six paniers ; les 4 premiers ratés sont gratuits.", "II · Le Mur d'escalade : tu rebondis de prise en prise, " + dit("dirige avec les flèches ou la souris cliquée", "garde le doigt là où tu veux aller") + ". Touche la cloche tout en haut.", "III · 1, 2, 3, Soleil : " + dit("maintiens le clic ou espace", "maintiens le doigt") + " pour courir, lâche quand le prof se retourne.", "Si ta dernière gourde se vide, tu reprends au début de l'épreuve où tu as perdu."], keys: dit(["Tirer / lâcher", "← → Grimper", "Espace : courir"], ["Tirer / lâcher", "Maintenir le doigt"]) },
    kermesse: { title: "🎡 La Kermesse de famille", lines: ["La machine à barbe à papa a vu passer le voleur, mais elle ne parle qu'à ceux qui font le tour des stands. Trois stands, quatre barbes à papa par stand : chaque erreur en fait tomber une.", "I · Le Coupe-Fruits : " + dit("clique et glisse", "glisse le doigt") + " à travers les fruits pour les trancher. Ne touche pas aux pétards. Les 5 premiers fruits ratés sont gratuits.", "II · La Pile de Peluches : vise, puis " + dit("clique", "lève le doigt") + " pour lâcher. Deux pareilles fusionnent. Fabrique l'Agneau géant sans dépasser la ligne rouge.", "III · La Chenille : elle suit " + dit("la souris (ou ← →)", "ton doigt") + ". Embarque toute la bande sans rien heurter, ni ta propre queue.", "Si ta dernière barbe à papa tombe, tu reprends au début du stand où tu as perdu."], keys: dit(["Glisser pour trancher", "Clic : lâcher", "Souris / ← → : diriger"], ["Glisser pour trancher", "Lever le doigt : lâcher", "Doigt : diriger"]) },
    famille: { title: "🧶 La Maison de Mamie", lines: ["L'album du repas de famille est quelque part dans la maison de Mamie, et chaque pièce a son casse-tête. Trois épreuves très différentes, quatre pelotes de laine par épreuve : trop de coups ou un chrono raté en défait une.", "I · La cave : " + dit("clique sur", "touche") + " un bocal puis un autre pour verser les photos du dessus. Un seul pote par bocal.", "II · Le garage de Papy : glisse les voitures (dans leur sens) pour libérer la voiture dorée de Coco, qui sort par la droite.", "III · Le grenier : glisse les photos pour qu'aucun fil ne se croise (les fils croisés sont rouges), avant la fin du chrono.", "Si tu perds ta dernière pelote, tu reprends au début de l'épreuve où tu as perdu."], keys: [dit("Clic / glisser à la souris", "Toucher / glisser")] },
  };
  if (tutos[zone.quete.type] && !(opts && opts.skipTuto)) {
    const t = tutos[zone.quete.type];
    const goalsLine = starGoalsText(zone.quete.type);
    showTutorial(t.title, goalsLine ? t.lines.concat(['⭐ ' + goalsLine]) : t.lines, t.keys, () => {
      actuallyLaunch(mg, zone, mgCanvas, mgDOM, mgState);
    });
  } else {
    actuallyLaunch(mg, zone, mgCanvas, mgDOM, mgState);
  }
}

function actuallyLaunch(mg, zone, mgCanvas, mgDOM, mgStateRef) {
  mgStateRef.startTime = performance.now(); // le chrono du record démarre APRÈS la fiche d'instructions
  Snd.music((zone.quete.type === 'rythme' || zone.quete.type === 'ecole' || zone.quete.type === 'amis') ? null : (zone.quete.type === 'tenebres' ? 'ombre' : 'mini')); // le rythme a sa propre musique, les Ténèbres aussi ; l'interro de l'École est muette (les cloches jouent la mélodie)
  if (mg.type === 'canvas') {
    // remise à zéro du canevas : un jeu précédent a pu le passer en double définition (da-pixel.js)
    mgCanvas.width = 800; mgCanvas.height = 500; delete mgCanvas.dataset.largeur; delete mgCanvas.dataset.hauteur;
    mgCanvas.style.display = 'block';
    activeMiniGame = mg;
    mg.init(mgCanvas, zone, mgStateRef);
    mgFitCanvas();
    loopMiniGameCanvas();
  } else {
    mgDOM.style.display = 'flex';
    activeMiniGame = mg;
    mg.init(mgDOM, zone, mgStateRef, {
      onSuccess: () => mgSuccess(zone),
      onFail: () => mgFail(zone, 'Raté ! Réessaie.')
    });
  }
}

function loopMiniGameCanvas() {
  if (!activeMiniGame || gameState !== 'miniGame') return;
  if (mgState && mgState.over) return; // la partie est déjà finie, on arrête tout net
  const mgCanvas = document.getElementById('mgCanvas');
  const mgCtx = mgCanvas.getContext('2d');
  activeMiniGame.update(mgCtx, mgCanvas, mgState);
  if (mgState && mgState.over) return; // évite de replanifier une frame juste après la fin
  mgAnimationId = requestAnimationFrame(loopMiniGameCanvas);
}
// Vraie fin de jeu : devient vrai quand le 16e membre rejoint l'équipe,
// pour déclencher la Révélation finale de l'affaire du Vendredi 13
// (voir maybeRevealFinal), puis la célébration au Grand Feu.
let bandeCompleteToast = false;
function mgSuccess(zone) {
  // Garde-fou : une partie ne peut se terminer qu'UNE fois, et seulement si elle est en cours.
  // Évite un « Raté » qui écrase un « Bravo » (clic tardif sur une bulle) et les victoires
  // fantômes si on quitte pendant un délai (ex. le jury de Lilie, 1,5 s).
  if (!mgState || mgState.over) return;
  if (zone.indiceTrait) { mgSuccessIndice(zone); return; }   // quête d'une zone d'enquête (pas un pote)
  if (mgState) { mgState.won = true; mgState.over = true; }
  if (mgAnimationId) { cancelAnimationFrame(mgAnimationId); mgAnimationId = null; }
  const firstTime = !state.persosDebloques.includes(zone.id);
  const tutoCourse = zone.id === 'coco' && !tutorialDone;
  if (firstTime) {
    state.persosDebloques.push(zone.id);
    saveGame();
    refreshWanderers();
    if (zone.id !== 'coco') pendingTemoignage = zone.id;
    lieuxNouvellementOuverts().forEach(l => pendingLieux.push(l.id));   // zones d'enquête que ce recrutement ouvre : annoncées après le témoignage
    showToast(tutoCourse ? '🎉 Coco a rejoint... sa propre équipe !' : `🎉 ${zone.surnom} a rejoint ton équipe !`);
  }
  // v20.25 : records. Étoiles = qualité de la partie (voir STAR_RULES), jamais le nombre d'essais.
  const secs = (performance.now() - mgState.startTime) / 1000;
  const type = zone.quete.type;
  const stars = starsFor(type, mgState);
  const rec = state.records[zone.id] || (state.records[zone.id] = { best: null, stars: 0, wins: 0 });
  const starsBefore = rec.stars || 0;
  rec.wins++;
  if (rec.best === null || secs < rec.best) rec.best = Math.round(secs * 10) / 10;
  if (stars > rec.stars) rec.stars = stars;
  const newStarRecord = starsBefore > 0 && stars > starsBefore;
  saveGame();
  // v21.0 : après le Grand Feu, rejouer les quêtes des potes rapporte des cookies (mode Camp).
  if (state.feuAllume && state.camp) campBonusQuete(zone, stars);
  const complete = firstTime && state.persosDebloques.length >= PERSONNAGES.length;
  bandeCompleteToast = bandeCompleteToast || complete;
  document.getElementById('mgMsgTitle').textContent = complete ? '🏆 LA BANDE AU COMPLET !' : (firstTime ? '🎉 Bravo !' : '✅ Réussi !');
  document.getElementById('mgMsgText').textContent = complete
    ? `Incroyable : ${zone.surnom} était le dernier. La bande est au complet, toutes les zones d'enquête s'ouvrent. Reste à y dénicher les indices... 🔎`
    : (tutoCourse && firstTime
      ? 'Tuto réussi haut la main ! Coco fait officiellement partie de la Z\'aumunauté — c\'est toi, en fait. 😎'
      : (firstTime
        ? `${zone.surnom} rejoint ton équipe ! Il se balade maintenant dans le hub.`
        : `Tu as réussi la quête de ${zone.surnom} une nouvelle fois !`));
  document.getElementById('mgMsgBtn').textContent = 'Continuer';
  // « Viser ★★★ » : rejouer tout de suite pour améliorer ses étoiles (pas au premier recrutement, qui enchaîne sur le témoignage)
  const rbtn = document.getElementById('mgRetryBtn');
  const canBetter = !firstTime && stars < 3;
  rbtn.textContent = canBetter ? '🔁 Viser ' + '★'.repeat(stars + 1) : '🔁 Rejouer';
  rbtn.classList.toggle('show', canBetter);
  document.getElementById('mgStars').innerHTML = [1, 2, 3].map(i => i <= stars ? '★' : '<span class="off">★</span>').join('');
  const lignes = [];
  const detail = starDetailFor(type, mgState);
  if (detail) lignes.push(detail);
  if (stars < 3 && STAR_RULES[type]) lignes.push('Pour ' + '★'.repeat(stars + 1) + ' : ' + STAR_RULES[type].goals[stars - 1]);
  if (newStarRecord) lignes.push('🏆 Nouveau record d\'étoiles !');
  else if (starsBefore > stars) lignes.push('Ton record : ' + '★'.repeat(starsBefore) + '☆'.repeat(3 - starsBefore));
  document.getElementById('mgRecord').innerHTML = lignes.join('<br>');
  document.getElementById('mgMessage').classList.add('active');
  Snd.play(firstTime ? 'unlock' : 'win'); fxConfetti(firstTime);
}
// v20.37 : victoire d'une quête d'INDICE (mini-jeu d'une zone d'enquête, ex. « La Descente des Ténèbres »). Contrairement à la victoire d'un pote,
// ça ne recrute personne : ça enregistre l'indice (trouverIndice), met à jour le record d'étoiles (rangé sous « indice:<trait> ») et,
// au clic sur « Continuer », la scène de la trouvaille est jouée (voir ficheLieuApresQuete, interface/fiche-lieu.js).
function mgSuccessIndice(zone) {
  mgState.won = true; mgState.over = true;
  if (mgAnimationId) { cancelAnimationFrame(mgAnimationId); mgAnimationId = null; }
  const nouveau = trouverIndice(zone.indiceTrait);
  mgState.indiceNouveau = nouveau;
  const secs = (performance.now() - mgState.startTime) / 1000, type = zone.quete.type, stars = starsFor(type, mgState);
  const cle = 'indice:' + zone.indiceTrait;
  const rec = state.records[cle] || (state.records[cle] = { best: null, stars: 0, wins: 0 });
  const starsBefore = rec.stars || 0;
  rec.wins++;
  if (rec.best === null || secs < rec.best) rec.best = Math.round(secs * 10) / 10;
  if (stars > rec.stars) rec.stars = stars;
  const newStarRecord = starsBefore > 0 && stars > starsBefore;
  saveGame();
  document.getElementById('mgMsgTitle').textContent = nouveau ? '🔎 Indice trouvé !' : '✅ Réussi !';
  document.getElementById('mgMsgText').textContent = nouveau
    ? (zone.quete.victoire || 'Tu as traversé les Ténèbres jusqu\'au bout. La Voix a quelque chose à te dire…')
    : (zone.quete.revictoire || 'Tu as de nouveau traversé les Ténèbres. L\'indice est déjà dans ton dossier (J).');
  document.getElementById('mgMsgBtn').textContent = 'Continuer';
  const rbtn = document.getElementById('mgRetryBtn'), canBetter = stars < 3;
  rbtn.textContent = canBetter ? '🔁 Viser ' + '★'.repeat(stars + 1) : '🔁 Rejouer';
  rbtn.classList.toggle('show', !nouveau);   // la première fois on enchaîne sur la trouvaille
  document.getElementById('mgStars').innerHTML = [1, 2, 3].map(i => i <= stars ? '★' : '<span class="off">★</span>').join('');
  const lignes = [], detail = starDetailFor(type, mgState);
  if (detail) lignes.push(detail);
  if (stars < 3 && STAR_RULES[type]) lignes.push('Pour ' + '★'.repeat(stars + 1) + ' : ' + STAR_RULES[type].goals[stars - 1]);
  if (newStarRecord) lignes.push('🏆 Nouveau record d\'étoiles !');
  else if (starsBefore > stars) lignes.push('Ton record : ' + '★'.repeat(starsBefore) + '☆'.repeat(3 - starsBefore));
  document.getElementById('mgRecord').innerHTML = lignes.join('<br>');
  document.getElementById('mgMessage').classList.add('active');
  Snd.play(nouveau ? 'unlock' : 'win'); fxConfetti(nouveau);
}
function mgFail(zone, msg) {
  if (!mgState || mgState.over) return; // voir mgSuccess
  if (mgState) mgState.over = true;
  if (mgAnimationId) { cancelAnimationFrame(mgAnimationId); mgAnimationId = null; }
  // Pendant le tuto : la course de Coco se relance tant qu'elle n'est pas gagnée
  const tutoRetry = zone.id === 'coco' && !state.persosDebloques.includes('coco');
  document.getElementById('mgMsgTitle').textContent = tutoRetry ? '⏳ Le tuto n\'est pas fini !' : '❌ Raté...';
  document.getElementById('mgMsgText').textContent = tutoRetry
    ? `${msg} Un vrai membre de la Z'aumunauté ne lâche jamais : la course se relance ! 💪`
    : msg;
  document.getElementById('mgMsgBtn').textContent = tutoRetry ? 'Réessayer 🔁' : 'Continuer';
  document.getElementById('mgStars').innerHTML = '';
  document.getElementById('mgRecord').textContent = 'Tentative n°' + (mgTries + 1);
  document.getElementById('mgRetryBtn').textContent = '🔁 Rejouer';
  document.getElementById('mgRetryBtn').classList.toggle('show', !tutoRetry); // bouton Rejouer (ou touche R)
  document.getElementById('mgMessage').classList.add('active');
  Snd.play('fail'); shakeEl(document.getElementById('miniGameContainer'));
}
function mgRetryVisible() {
  return document.getElementById('mgRetryBtn').classList.contains('show') && document.getElementById('mgMessage').classList.contains('active');
}
// Bouton « Rejouer » : relance tout de suite le même défi, sans repasser par le hub ni par la fiche d'instructions.
document.getElementById('mgRetryBtn').addEventListener('click', () => {
  const zg = mgState && mgState.zone;
  if (!zg || !mgRetryVisible()) return;
  Snd.play('select');
  document.getElementById('mgMessage').classList.remove('active');
  document.getElementById('mgRetryBtn').classList.remove('show');
  if (mgAnimationId) { cancelAnimationFrame(mgAnimationId); mgAnimationId = null; }
  if (activeMiniGame && activeMiniGame.cleanup) activeMiniGame.cleanup();
  activeMiniGame = null; mgState = null;
  launchMiniGame(zg, { retry: true, skipTuto: true });
});
document.getElementById('mgMsgBtn').addEventListener('click', () => {
  const zg = (mgState && mgState.zone) || null;
  const indNouveau = !!(mgState && mgState.indiceNouveau);
  document.getElementById('mgRetryBtn').classList.remove('show');
  Snd.music('hub');
  document.getElementById('mgMessage').classList.remove('active');
  document.getElementById('miniGameContainer').classList.remove('active');
  if (activeMiniGame && activeMiniGame.cleanup) activeMiniGame.cleanup();
  activeMiniGame = null; mgState = null; gameState = 'playing'; updateHUD();
  // Quête d'une zone d'enquête : après une victoire, on joue la scène de la trouvaille ; après une défaite, retour au hub
  if (zg && zg.indiceTrait) { ficheLieuApresQuete(zg, indNouveau); return; }
  // Tuto : tant que la course de Coco n'est pas gagnée, on la relance
  if (zg && zg.id === 'coco' && !state.persosDebloques.includes('coco')) {
    launchMiniGame(zones.find(z => z.id === 'coco'));
    return;
  }
  // Fin du tuto : ouverture de l'affaire du Vendredi 13 (Coco parle seul)
  if (zg && zg.id === 'coco' && !tutorialDone) {
    tutorialDone = true; saveGame();
    openDialogue('Coco', [
      { text: "Voilà. Officiellement digne de mener la bande. Enfin, ce qu'il en reste. 🎉", expr: 'happy' },
      { text: "Rappel de la situation : le Cookie Sacré a disparu un Vendredi 13, à 22h13. Et toute la bande a regardé... DANS la bande. Personne n'a pensé à regarder dehors : les profs, les familles, les voisins.", expr: 'explain' },
      { text: "Le dossier, c'est moi qui le tiens (touche J) : une quarantaine de suspects, zéro pote. Et attention : aucun pote ne donne d'indice. Quand tu les réconcilies, ils ouvrent des ZONES : les Ténèbres, l'école, les amis, la famille.", expr: 'explain' },
      { text: "Ce sont les zones qui cachent les indices, un trait du coupable à chaque fois. Chaque indice élimine du monde. Quand tu les as tous, il ne reste que le coupable... et quelques types qui lui ressemblent beaucoup.", expr: 'explain' },
      { text: "Réveille la bande : gagne leurs défis, ouvre les zones, fouille-les (touche E devant l'entrée). La carte (M) te montre où elles sont.", expr: 'determined' },
      { text: "Objectif : trouver le vrai coupable, et prouver que ce n'est pas moi. En selle. 🔎", expr: 'determined' }
    ], () => showToast('Objectif : recruter les potes, ouvrir les zones, trouver les indices... et le coupable ! (J)'), 'coco');
    return;
  }
  // Témoignage du pote recruté : sa version du Vendredi 13, versée au dossier
  if (pendingTemoignage && CASE_TEMOIGNAGES[pendingTemoignage]) {
    const tid = pendingTemoignage;
    pendingTemoignage = null;
    const p = PERSONNAGES.find(q => q.id === tid);
    openDialogue(p.surnom, CASE_TEMOIGNAGES[tid].lines, () => {
      if (bandeCompleteToast) {
        bandeCompleteToast = false;
        showToast('🏆 La bande est au complet ! Toutes les zones sont ouvertes : va y chercher les indices (J)');
      } else {
        showToast('📎 Témoignage de ' + p.surnom + ' versé au dossier (J)');
      }
      annoncerLieux();
    }, tid);
    return;
  }
  annoncerLieux();
});
// Annonce les zones d'enquête qui viennent de s'ouvrir (après le témoignage du pote recruté, ou tout de suite s'il n'y en a pas).
function annoncerLieux() {
  if (!pendingLieux.length) return;
  const ls = pendingLieux.map(lieuPar).filter(Boolean);
  pendingLieux = [];
  if (!ls.length) return;
  Snd.play('unlock');
  const lignes = ls.map(l => '🔓 ' + l.emoji + ' ' + l.nom + ' s\'ouvre ! ' + l.ambiance);
  lignes.push(ls.some(l => lieuIndicesRestants(l) > 0)
    ? 'Un indice t\'y attend. Cherche le bâtiment dans le hub (la carte M le montre) et appuie sur E devant son entrée.'
    : 'Il n\'y a pas d\'indice caché là-bas, mais les suspects de la zone sont maintenant dans ton dossier (J).');
  openDialogue('Coco', lignes, null, 'coco');
}
// Écran de fin : liste des potes recrutés + retour au hub en un clic
function showEndScreen() {
  document.getElementById('endCredits').textContent =
    PERSONNAGES.map(p => `${p.emoji} ${p.surnom}`).join('   •   ');
  document.getElementById('endScreen').style.display = 'flex';
  gameState = 'endScreen';
}
function closeEndScreen() {
  document.getElementById('endScreen').style.display = 'none';
  gameState = 'playing';
  // v21.0 : la célébration finie, la suite commence — l'intro du Camp (une seule fois, mémorisée dans la sauvegarde).
  if (campDispo() && !state.camp.introVue) {
    state.camp.introVue = true; saveGame();
    openDialogue('Coco', [
      'Le Grand Feu flambe. Toute la bande est là, et ça sent la citronnade et la victoire. 🔥',
      "Mais regarde là-bas, à l'ouest : le vieux portail des arbres vient de se rouvrir. Les Ombres des Ténèbres sortent la nuit... et la bande a DÉCIDÉ de les affronter.",
      "Bienvenue au Camp 🏕️ : on reconstruit tout, avec des cookies 🍪 comme monnaie (en souvenir du Cookie Sacré, évidemment). Touche C, ou reviens me voir au feu, pour l'ouvrir.",
      "Rejoue les quêtes des potes, gagne des combats au Portail des Ombres, fais monter les chantiers. La bande est de retour, et cette fois, c'est pour de bon. 🐑"
    ], () => { showToast('🏕️ Le Camp est ouvert : C, ou E devant le feu. La bande met 40 🍪 en commun !'); openCampPanel(); }, 'coco');
  }
}
document.getElementById('endScreenBtn').addEventListener('click', closeEndScreen);
document.getElementById('mgCloseBtn').addEventListener('click', () => {
  // Quêtes gagnées : la croix ✕ doit se comporter comme « Continuer », sinon la suite
  // (témoignage du dossier, fin du tuto de Coco) était sautée.
  if (mgState && mgState.over && mgState.won) { document.getElementById('mgMsgBtn').click(); return; }
  const zg = (mgState && mgState.zone) || null;
  document.getElementById('mgRetryBtn').classList.remove('show');
  Snd.music('hub');
  if (mgAnimationId) { cancelAnimationFrame(mgAnimationId); mgAnimationId = null; }
  if (activeMiniGame && activeMiniGame.cleanup) activeMiniGame.cleanup();
  activeMiniGame = null; mgState = null;
  document.getElementById('miniGameContainer').classList.remove('active');
  document.getElementById('mgMessage').classList.remove('active');
  document.getElementById('tutorialOverlay').classList.remove('active');
  gameState = 'playing';
  // Tuto : même en fermant par la croix, la course de Coco se relance
  // tant qu'elle n'a pas été gagnée — impossible de la sauter !
  if (zg && zg.id === 'coco' && !state.persosDebloques.includes('coco')) {
    launchMiniGame(zones.find(z => z.id === 'coco'));
  }
});

/* Mini-jeux : COURSE, ESQUIVE, ENIGMES, MODE, AVIS, MEME, BLAGUES, COLLECTE, ENDURANCE, VOLLEY, MOTO, RYTHME, CHARME, COIFFURE */
/* (Tout le code de jeu reste identique à ta version actuelle, je le tronque ici pour la lisibilité.
   Copie-colle les MINIGAMES de ton fichier original ici, ils sont compatibles.) */
