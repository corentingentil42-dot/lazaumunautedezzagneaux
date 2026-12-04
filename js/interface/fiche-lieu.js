/* ============================================================
   js/interface/fiche-lieu.js — Fiche d'une zone d'enquête (touche E devant son entrée) : zone fermée = qui réconcilier ; zone ouverte = les quêtes d'indices.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   La fiche réutilise le panneau #zoneOverlay de la fiche d'un pote (fiche-zone.js) : titre, thème, description, + une bannière (image
   facultative assets/lieux/<id>-banniere.png) et la liste #zoneQuests (une carte par indice caché dans la zone).
   Quête « provisoire » (voir CASE_INDICES, enquete/donnees.js) : un seul bouton 🔎 donne l'indice. Quête avec un `type` de mini-jeu (v20.37 : les Ténèbres) :
   le bouton lance le mini-jeu (ficheLieuLancer) et c'est SA victoire qui appelle trouverIndice(trait) (mgSuccessIndice, noyau.js) ; la fiche propose
   ensuite « Rejouer » pour viser les ★★★, et la scène de la trouvaille est jouée par ficheLieuApresQuete.
   ===================================================================== */
let currentLieu = null;

// Remet la fiche en « fiche de pote » (appelé à l'ouverture / fermeture de la fiche d'un pote, voir fiche-zone.js).
function ficheLieuReset() {
  currentLieu = null;
  const ban = document.getElementById('zoneBanner'), q = document.getElementById('zoneQuests');
  if (ban) { ban.style.display = 'none'; ban.removeAttribute('src'); }
  if (q) { q.classList.remove('show'); q.innerHTML = ''; }
  const btn = document.getElementById('zoneStartBtn');
  if (btn) btn.style.display = 'inline-block';
}

function ficheLieuTexte(l) {
  const n = lieuIndices(l).length, reste = lieuIndicesRestants(l);
  if (!lieuOuvert(l)) {
    const man = lieuManquants(l).map(p => p.surnom);
    return l.ambiance + '\n\n🔒 Fermée. Pour y entrer : ' + (l.requisTxt || 'réconcilier la bande') +
      (man.length ? '\nIl reste à réconcilier : ' + man.join(', ') + '.' : '') +
      '\n\n' + l.nbSuspects + ' suspect' + (l.nbSuspects > 1 ? 's' : '') + ' vous y attendent. Gagne les défis des potes pour les réconcilier.';
  }
  return l.ambiance + '\n\n' + l.nbSuspects + ' suspect' + (l.nbSuspects > 1 ? 's' : '') + ' dans cette zone · ' +
    (n === 0 ? 'aucun indice caché ici.' : (reste === 0 ? 'tous les indices de la zone sont trouvés ✔' : reste + ' indice' + (reste > 1 ? 's' : '') + ' encore caché' + (reste > 1 ? 's' : '') + '.'));
}

function ficheLieuCartes(l) {
  const box = document.getElementById('zoneQuests');
  box.innerHTML = '';
  const inds = lieuIndices(l);
  if (!lieuOuvert(l) || !inds.length) { box.classList.remove('show'); return; }
  for (const ind of inds) {
    const card = document.createElement('div');
    const trouve = indiceTrouve(ind.trait);
    card.className = 'questCard' + (trouve ? ' done' : '');
    const nom = document.createElement('div'); nom.className = 'qNom'; nom.textContent = (trouve ? '✔ ' : '🔎 ') + ind.quete.nom;
    card.appendChild(nom);
    const vraie = !!ind.quete.type;   // vraie quête (mini-jeu) ou quête provisoire (un clic)
    if (trouve) {
      const t = document.createElement('div'); t.className = 'qTrouv';
      t.innerHTML = ''; t.appendChild(document.createTextNode(ind.trouvaille));
      const dos = document.createElement('div'); dos.className = 'qTrouv';
      const b = document.createElement('b'); b.textContent = 'Au dossier : ';
      dos.appendChild(b); dos.appendChild(document.createTextNode(caseFirstUp(phraseIndice(ind.trait)) + '.'));
      card.appendChild(t); card.appendChild(dos);
      if (vraie) {   // on peut refaire la quête pour viser les ★★★
        const rec = state.records['indice:' + ind.trait], st = (rec && rec.stars) || 0;
        const r = document.createElement('div'); r.className = 'qTrouv'; r.textContent = '🏆 Record : ' + '★'.repeat(st) + '☆'.repeat(3 - st); card.appendChild(r);
        const btn = document.createElement('button'); btn.type = 'button'; btn.textContent = '↻ Rejouer la quête';
        btn.addEventListener('click', () => ficheLieuLancer(l, ind));
        card.appendChild(btn);
      }
    } else {
      const d = document.createElement('div'); d.className = 'qDesc'; d.textContent = ind.quete.desc;
      if (vraie && typeof starGoalsText === 'function' && starGoalsText(ind.quete.type)) d.textContent += '\n⭐ ' + starGoalsText(ind.quete.type);
      const btn = document.createElement('button'); btn.type = 'button';
      btn.textContent = vraie ? (ind.quete.bouton || '▶ Lancer la quête') : (ind.quete.provisoire ? '🔎 Fouiller' : '▶ Lancer la quête');
      btn.addEventListener('click', () => vraie ? ficheLieuLancer(l, ind) : ficheLieuFouiller(ind));
      card.appendChild(d); card.appendChild(btn);
    }
    box.appendChild(card);
  }
  box.classList.add('show');
}
function caseFirstUp(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

// Lance la VRAIE quête d'un indice (mini-jeu). On fabrique une « fausse zone » que le cœur des mini-jeux sait lancer : sa victoire passe par
// mgSuccessIndice (noyau.js), qui enregistre l'indice ; le reste (reprise à l'acte, lanternes perdues…) est rangé sur cet objet, pas dans la sauvegarde.
function ficheLieuLancer(l, ind) {
  Snd.play('select');
  launchMiniGame({ id: 'indice:' + ind.trait, nom: l.nom, zone: 'Zone d\'enquête', surnom: l.nom, theme: ind.quete.nom, quete: ind.quete, indiceTrait: ind.trait, lieuId: l.id });
}
// Après la quête (clic sur « Continuer ») : si l'indice vient d'être trouvé, on joue la scène ; sinon retour tranquille au hub.
function ficheLieuApresQuete(zg, nouveau) {
  const ind = CASE_INDICES.find(i => i.trait === zg.indiceTrait);
  if (!ind || !nouveau) return;
  openDialogue('La Voix des Ténèbres', ind.dialogue || [ind.trouvaille], () => {
    const restant = caseSuspectsRestants();
    showToast(caseTousIndices()
      ? '🧩 Tous les indices sont réunis ! Il reste ' + restant + ' suspect' + (restant > 1 ? 's' : '') + ' (J)'
      : '🔎 Indice trouvé : ' + restant + ' suspects encore dans le coup (J)');
  }, null);
}

// Une quête d'indice est réussie : on enregistre l'indice, on met la fiche à jour, on prévient le joueur.
function ficheLieuFouiller(ind) {
  if (!currentLieu) return;
  const nouveau = trouverIndice(ind.trait);
  Snd.play(nouveau ? 'unlock' : 'select');
  const l = currentLieu;
  ficheLieuCartes(l);
  document.getElementById('zoneDesc').textContent = ficheLieuTexte(l);
  if (nouveau) {
    const restant = caseSuspectsRestants();
    showToast(caseTousIndices()
      ? '🧩 Tous les indices sont réunis ! Il reste ' + restant + ' suspect' + (restant > 1 ? 's' : '') + ' (J)'
      : '🔎 Indice trouvé : ' + restant + ' suspects encore dans le coup (J)');
  }
}

function openLieuOverlay(l) {
  gameState = 'zoneOverlay'; currentZone = null; currentLieu = l;
  const ouvert = lieuOuvert(l);
  document.getElementById('zoneBadge').textContent = ouvert ? '🔓 ZONE OUVERTE' : '🔒 ZONE FERMÉE';
  document.getElementById('zoneTitle').textContent = l.emoji + ' ' + l.nom;
  document.getElementById('zoneTheme').textContent = 'Zone d\'enquête';
  document.getElementById('zoneDesc').textContent = ficheLieuTexte(l);
  // Bannière facultative (assets/lieux/<id>-banniere.png) : si le fichier n'existe pas, on ne montre rien
  const ban = document.getElementById('zoneBanner');
  ban.style.display = 'none'; ban.removeAttribute('src');
  ban.onload = () => { if (currentLieu === l) ban.style.display = 'block'; };
  ban.onerror = () => { ban.style.display = 'none'; };
  ban.src = 'assets/lieux/' + l.id + '-banniere.png';
  ficheLieuCartes(l);
  document.getElementById('zoneStartBtn').style.display = 'none';   // pas de « Lancer la quête » ici : les quêtes sont dans les cartes
  Snd.play('open');
  document.getElementById('zoneOverlay').classList.add('active');
  document.getElementById('interactPrompt').style.display = 'none';
}
