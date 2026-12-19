/* ============================================================
   js/camp/panneau.js — Le panneau « 🏕️ Le Camp » (v21.0) : cookies, chantiers, équipe de combat. S'ouvre avec C, ou avec E devant le Grand Feu (allumé) ou devant le Portail des Ombres.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   Le Camp est un PANNEAU (décision de Coco : rien de nouveau posé dans le hub,
   qui est déjà dense). Il réutilise le style du panneau développeur : en-tête
   fixe, contenu qui défile, gros boutons. La production tourne en temps réel
   (campTick, appelé par la boucle du jeu) et se poursuit hors ligne (style idle)
   dans la limite de la Réserve à Miettes.
   ===================================================================== */

let campOuvert = false;          // le panneau est-il affiché ?
let campTickAccum = 0;           // accumulateur de campTick (on ne compte que par seconde)
let campDerniereSauvegarde = 0;  // pour ne sauvegarder la production qu'une fois toutes les 20 s
const CAMP_TICK_INT = 1;         // secondes entre deux passages de production

// Ouvre le panneau (depuis le Grand Feu, le Portail, la touche C ou le HUD).
function openCampPanel() {
  if (!campDispo()) return;
  campAppliquerProduction();       // à l'ouverture : on verse ce qui s'est accumulé (même hors ligne)
  campOuvert = true;
  gameState = 'campPanel';
  document.getElementById('campPanel').classList.add('active');
  document.getElementById('interactPrompt').style.display = 'none';
  Snd.play('open');
  renderCampPanel();
}
function closeCampPanel() {
  campOuvert = false;
  document.getElementById('campPanel').classList.remove('active');
  gameState = 'playing';
  campSauverSiBesoin(true);
}

/* ---------- Production (temps réel + hors ligne, style idle) ----------
   Appelée à chaque image par boucle.js mais ne travaille réellement qu'une fois
   par seconde. À l'ouverture du jeu (loadGame → campAppliquerProduction), la
   production accumulée depuis la dernière sauvegarde est versée, plafonnée par
   la Réserve à Miettes. */
function campAppliquerProduction() {
  if (!state.camp) return;
  const prod = campProdParSec();
  const maintenant = Date.now();
  if (!state.camp.prodT) { state.camp.prodT = maintenant; return; }
  if (prod <= 0) { state.camp.prodT = maintenant; return; }
  const capMs = campHorsLigneH() * 3600 * 1000;
  const dt = Math.min(Math.max(0, maintenant - state.camp.prodT), capMs);
  if (dt <= 0) return;
  const gain = prod * dt / 1000;
  state.camp.cookies += gain;
  state.camp.prodT = maintenant;
  // Hors ligne : on raconte combien de temps ça a travaillé pour toi.
  if (dt > 60 * 1000) {
    const h = Math.floor(dt / 3600000), m = Math.floor((dt % 3600000) / 60000);
    showToast('🏕️ Le Camp a produit pendant ton absence (' + (h ? h + ' h ' : '') + m + ' min) : +' + campFmt(Math.floor(gain)) + ' 🍪');
  }
}
function campTick() {
  if (!state.camp) return;
  campTickAccum += frameK / 60;   // frameK : 1 = 1/60 s (boucle.js)
  if (campTickAccum < CAMP_TICK_INT) return;
  campTickAccum -= CAMP_TICK_INT;
  campAppliquerProduction();
  campDerniereSauvegarde += CAMP_TICK_INT;
  campSauverSiBesoin(false);
  if (campOuvert) campRafraichirCompteur();
}
function campSauverSiBesoin(force) {
  if (!state.camp) return;
  if (!force && campDerniereSauvegarde < 20) return;
  campDerniereSauvegarde = 0;
  saveGame();
}

/* ---------- Cookies ---------- */
function campFmt(n) {
  n = Math.floor(n);
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
function campAjouter(n, raison) {
  if (!state.camp || !n) return;
  state.camp.cookies = Math.max(0, state.camp.cookies + n);
  if (raison) showToast('🍪 +' + campFmt(n) + ' ' + raison);
  if (campOuvert) campRafraichirCompteur();
}
// Bonus de fin de mini-jeu (rejouer les quêtes des potes = des cookies, après le Grand Feu).
// Appelée par mgSuccess (minijeux/noyau.js) quand le Grand Feu est allumé.
function campBonusQuete(zone, stars) {
  const gain = 8 + 7 * (stars || 0);
  campAjouter(gain, '— quête de ' + (zone.surnom || zone.nom) + ' (' + '★'.repeat(stars || 0) + ')');
  saveGame();
}

/* ---------- Chantiers ---------- */
function campConstruire(id) {
  const ch = CHANTIERS.find(c => c.id === id);
  if (!ch || !state.camp) return;
  const n = campNiv(id);
  if (n >= CAMP_NIVEAU_MAX) return;
  const cout = campCout(id);
  if (state.camp.cookies < cout) { Snd.play('fail'); showToast('Il manque ' + campFmt(cout - state.camp.cookies) + ' 🍪 pour ' + ch.nom); return; }
  state.camp.cookies -= cout;
  state.camp.chantiers[id] = n + 1;
  saveGame();
  Snd.play(n === 0 ? 'unlock' : 'win');
  showToast(ch.emoji + ' ' + ch.nom + ' : niveau ' + (n + 1) + ' !');
  renderCampPanel();
}

/* ---------- Équipe de combat ---------- */
function campToggleEquipier(id) {
  if (!state.camp) return;
  const eq = state.camp.equipe;
  const i = eq.indexOf(id);
  if (i >= 0) { eq.splice(i, 1); Snd.play('select'); }
  else {
    if (eq.length >= CAMP_TAILLE_EQUIPE) { Snd.play('fail'); showToast("L'équipe est complète (4 potes max) : retire quelqu'un d'abord."); return; }
    eq.push(id); Snd.play('select');
  }
  saveGame();
  renderCampPanel();
}

/* ---------- Le rendu du panneau ---------- */
function campRafraichirCompteur() {
  const el = document.getElementById('campCookiesNb');
  if (!el) return;
  el.textContent = campFmt(state.camp.cookies);
  const prod = campProdParSec();
  const elProd = document.getElementById('campProdTxt');
  if (elProd) {
    if (prod <= 0) elProd.textContent = '(aucune production : construis la Cantine !)';
    else {
      const pleines = state.camp.cookies >= campHorsLigneH() * 3600 * prod;
      elProd.textContent = '(+' + prod.toFixed(1).replace('.', ',') + '/s' + (pleines ? ', réserve pleine' : '') + ')';
    }
  }
}
function renderCampPanel() {
  if (!state.camp) return;
  campRafraichirCompteur();
  document.getElementById('campSousTitre').textContent =
    'Le Grand Feu flambe : la bande est réunie, il reste TOUT à reconstruire. Les cookies 🍪 paient les chantiers... et ouvrent la route des Ténèbres.';

  // Chantiers
  const grille = document.getElementById('campChantiers');
  grille.innerHTML = '';
  for (const ch of CHANTIERS) {
    const n = campNiv(ch.id), cout = campCout(ch.id), max = n >= CAMP_NIVEAU_MAX;
    const carte = document.createElement('div');
    carte.className = 'campChantier' + (n > 0 ? ' construit' : '');
    const pips = '●'.repeat(n) + '○'.repeat(CAMP_NIVEAU_MAX - n);
    carte.innerHTML =
      '<div class="campChTitre">' + ch.emoji + ' <b>' + ch.nom + '</b></div>' +
      '<div class="campChPips">' + pips + '</div>' +
      '<div class="campChDesc">' + ch.desc + '</div>' +
      '<div class="campChEffet">' + (n > 0 ? 'Actuel : ' : '') + ch.effet(n) + (n > 0 && !max ? '<br>Suivant : ' + ch.effet(n + 1) : '') + '</div>';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'campBtn';
    if (max) { btn.textContent = '✔ Niveau max'; btn.disabled = true; }
    else {
      btn.textContent = (n === 0 ? '🧱 Construire (' : '⬆️ Améliorer (') + campFmt(cout) + ' 🍪)';
      btn.disabled = state.camp.cookies < cout;
      btn.addEventListener('click', () => campConstruire(ch.id));
    }
    carte.appendChild(btn);
    grille.appendChild(carte);
  }

  // Équipe + portail
  const eqBox = document.getElementById('campEquipe');
  eqBox.innerHTML = '';
  for (const p of PERSONNAGES) {
    const recrute = state.persosDebloques.includes(p.id);
    const choisi = state.camp.equipe.includes(p.id);
    const st = STATS_POTES[p.id];
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'campPote' + (choisi ? ' choisi' : '') + (recrute ? '' : ' verrouille');
    chip.disabled = !recrute;
    chip.innerHTML =
      '<span class="campPoteEmoji">' + (recrute ? p.emoji : '🔒') + '</span>' +
      '<span class="campPoteNom">' + p.surnom + '</span>' +
      (recrute ? '<span class="campPoteStats">❤️ ' + Math.round(st.pv * (1 + campNiv('rempart') * CAMP_BONUS_PV_PAR_NIV)) + ' · ⚔️ ' + Math.round(st.atk * (1 + campNiv('fanal') * CAMP_BONUS_ATK_PAR_NIV)) + ' · ⚡ ' + st.spd + '</span><span class="campPoteAtq">' + st.attaque + '</span>' : '<span class="campPoteStats">pas encore réconcilié</span>');
    if (recrute) chip.addEventListener('click', () => campToggleEquipier(p.id));
    eqBox.appendChild(chip);
  }
  const txtPortail = document.getElementById('campPortailTxt');
  const nb = state.camp.equipe.length;
  txtPortail.textContent = nb === 0
    ? "Choisis jusqu'à " + CAMP_TAILLE_EQUIPE + " membres de la bande (touche leurs cartes) : les Ombres sortent du Portail, à l'ouest du camp, et il faut les repousser. Record actuel : " + state.camp.vague + ' vague' + (state.camp.vague > 1 ? 's' : '') + " d'affilée."
    : 'Équipe prête : ' + state.camp.equipe.length + '/' + CAMP_TAILLE_EQUIPE + ". L'expédition commence toujours à la vague 1 : le record (" + state.camp.vague + ' vague' + (state.camp.vague > 1 ? 's' : '') + ") se joue d'une traite. Chaque vague nettoyée rapporte des cookies 🍪 — et la suivante est plus dure.";
  document.getElementById('btnCampCombat').disabled = nb === 0;
}

/* ---------- Branchement des boutons (une seule fois, au chargement) ---------- */
(function brancherCamp() {
  document.getElementById('btnCloseCamp').addEventListener('click', () => { if (gameState === 'campPanel') closeCampPanel(); });
  document.getElementById('btnCampCombat').addEventListener('click', () => {
    if (!state.camp || !state.camp.equipe.length) return;
    Snd.play('select');
    combatDemarrer();
  });
})();
