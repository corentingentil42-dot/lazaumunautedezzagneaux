/* ============================================================
   js/camp/combat.js — Les combats du Portail des Ombres (v21.0) : la bande (4 potes) contre les Ombres des Ténèbres, tour par tour façon Pokémon.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   RÈGLES (v21.0) :
   - Une « expédition » = on entre au Portail, on commence à la VAGUE 1 et on
     enchaîne les vagues tant qu'on tient (les PV persistent d'une vague à
     l'autre, avec le soin de l'Infirmerie entre deux vagues). Le RECORD est
     la plus longue enchaînée tenue d'une traite : ressortir, c'est repartir
     de la vague 1 la prochaine fois (donc pas de triche sur les PV).
   - Chaque tour, les persos agissent du plus rapide au plus lent (spd).
     Un pote attaque UN ennemi choisi, ou se met en garde (-50 % de dégâts).
     Les Ombres jouent toutes seules, après un petit délai.
   - Vague nettoyée = cookies 🍪 (de plus en plus) + l'Écho de la Voix toutes
     les 5 vagues.
   - Défaite = on rentre au camp, aucun cookie perdu, aucun record perdu.
   La logique pure (dégâts, IA, composition de vague) est séparée du DOM
   pour pouvoir être testée sans navigateur.
   ===================================================================== */

let combat = null;      // état du combat en cours (null = pas de combat)
let combatJeton = 0;    // jeton anti-fantômes : chaque combat a le sien, les délais d'un ancien combat s'auto-annulent
const COMBAT_DELAY = 550;   // pause (ms) entre deux actions, pour laisser lire

/* ---------- Logique pure (testable sans navigateur) ---------- */
// Dégâts d'une attaque : base * bonus * coupure par la défense * variance, crit 12 % (×1,5).
function combatDegats(att, def, bonusAtk, rng) {
  rng = rng || Math.random;
  const variance = 0.9 + rng() * 0.2;
  const crit = rng() < 0.12;
  const brut = att.atk * (bonusAtk || 1) * (18 / (18 + (def.def || 0))) * variance * (crit ? 1.5 : 1);
  return { degats: Math.max(1, Math.round(brut)), crit };
}
// L'Ombre choisit sa cible : 40 % la plus blessée, sinon au hasard.
function combatCibleIA(ennemis) {
  const vivants = ennemis.filter(a => a.vivant);
  if (!vivants.length) return null;
  if (Math.random() < 0.4) return vivants.reduce((a, b) => (a.pv <= b.pv ? a : b));
  return vivants[Math.floor(Math.random() * vivants.length)];
}
// L'ordre du tour : tout le monde vivant, du plus rapide au plus lent (égalité : la bande d'abord).
function combatCalculerOrdre(equipe, ennemis) {
  return equipe.filter(a => a.vivant).concat(ennemis.filter(e => e.vivant))
    .sort((a, b) => (b.spd - a.spd) || (a.cote === 'ally' ? -1 : 1));
}

/* ---------- Démarrage / fin d'expédition ---------- */
function combatDemarrer() {
  if (!state.camp || !state.camp.equipe.length) return;
  combatJeton++;
  const bonusPv = 1 + campNiv('rempart') * CAMP_BONUS_PV_PAR_NIV;
  combat = {
    jeton: combatJeton,
    vague: 1,   // une expédition commence TOUJOURS à la vague 1 : le record se joue d'une traite
    equipe: state.camp.equipe.map(id => {
      const p = PERSONNAGES.find(q => q.id === id) || { surnom: id, emoji: '🐑' };
      const st = STATS_POTES[id] || { pv: 50, atk: 12, def: 7, spd: 8, attaque: 'Attaque' };
      const pvMax = Math.round(st.pv * bonusPv);
      return { cote: 'ally', id, surnom: p.surnom, emoji: p.emoji, pvMax, pv: pvMax, atk: st.atk, def: st.def, spd: st.spd, attaque: st.attaque, vivant: true, defend: false };
    }),
    ennemis: [], ordre: [], idx: -1, fini: false
  };
  combat = Object.assign(combat, { ennemis: ombreVague(combat.vague) });
  document.getElementById('campPanel').classList.remove('active');
  document.getElementById('combatOverlay').classList.add('active');
  gameState = 'combat';
  campOuvert = false;
  Snd.music('ombre');
  combatLogReset('🌀 Vague ' + combat.vague + ' : ' + combat.ennemis.map(e => e.nom).join(', ') + ' surgit' + (combat.ennemis.length > 1 ? 'ent' : '') + ' du portail !');
  combatNouvelOrdre();
}

// Referme le combat et retourne au hub (fuite, défaite, ou sortie après victoire).
function combatFermer(msg) {
  combatJeton++;
  combat = null;
  document.getElementById('combatOverlay').classList.remove('active');
  gameState = 'playing';
  Snd.music('hub');
  if (msg) showToast(msg);
  if (typeof updateHUD === 'function') updateHUD();
}
function combatFuir() {
  if (!combat || combat.fini) return;
  combatFermer('🏳️ La bande se replie. Les Ombres attendront.');
}

/* ---------- Tour de rôle ---------- */
function combatNouvelOrdre() {
  if (!combat) return;
  combat.ordre = combatCalculerOrdre(combat.equipe, combat.ennemis);
  combat.idx = -1;
  combatProchain();
}
function combatProchain() {
  if (!combat || combat.fini) return;
  if (!combat.ennemis.some(e => e.vivant)) { combatVictoire(); return; }
  if (!combat.equipe.some(a => a.vivant)) { combatDefaite(); return; }
  combat.idx++;
  if (combat.idx >= combat.ordre.length) { combatNouvelOrdre(); return; }
  const a = combat.ordre[combat.idx];
  if (!a || !a.vivant) { combatProchain(); return; }   // mort entre-temps : on passe
  if (a.cote === 'ally') combatTourAlly(a); else combatTourEnnemi(a);
}

// Tour d'un pote : on attend son choix (attaque ciblée ou garde).
function combatTourAlly(a) {
  combatRendu(a);
  const actions = document.getElementById('combatActions');
  actions.innerHTML = '';
  const titre = document.createElement('div');
  titre.className = 'combatQuoi';
  titre.textContent = a.emoji + ' ' + a.surnom + ', à toi !';
  actions.appendChild(titre);
  const vivants = combat.ennemis.filter(e => e.vivant);
  for (const e of vivants) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'combatBtn atq';
    b.textContent = '⚔️ ' + a.attaque + (vivants.length > 1 ? ' → ' + e.nom : '');
    b.addEventListener('click', () => combatCoupAlly(a, e));
    actions.appendChild(b);
  }
  const g = document.createElement('button');
  g.type = 'button';
  g.className = 'combatBtn def';
  g.textContent = '🛡️ Se mettre en garde';
  g.addEventListener('click', () => {
    if (!combat || combat.fini) return;
    a.defend = true;
    Snd.play('select');
    combatLogAdd('🛡️ ' + a.surnom + ' se met en garde (dégâts subis -50 %).');
    combatFinTour(a);
  });
  actions.appendChild(g);
}

function combatCoupAlly(a, cible) {
  if (!combat || combat.fini || !a.vivant || !cible.vivant) return;
  const bonusAtk = 1 + campNiv('fanal') * CAMP_BONUS_ATK_PAR_NIV;
  const r = combatDegats(a, cible, bonusAtk);
  cible.pv = Math.max(0, cible.pv - r.degats);
  Snd.play('zap');
  combatLogAdd('⚔️ ' + a.surnom + ' utilise ' + a.attaque + ' : ' + r.degats + ' dégâts à ' + cible.nom + (r.crit ? ' ⚡ COUP CRITIQUE !' : '') + (cible.pv <= 0 ? ' → ' + cible.nom + ' se dissout 💨' : ''));
  if (cible.pv <= 0) cible.vivant = false;
  combatRendu(a);
  combatFinTour(a);
}

// Tour d'une Ombre : joué tout seul, après un petit délai.
function combatTourEnnemi(e) {
  combatRendu(null);
  const actions = document.getElementById('combatActions');
  actions.innerHTML = '<div class="combatQuoi">🌀 ' + e.nom + ' agit…</div>';
  const jeton = combat.jeton;
  setTimeout(() => {
    if (!combat || combat.fini || combat.jeton !== jeton) return;
    const cible = combatCibleIA(combat.equipe);
    if (!cible) { combatProchain(); return; }
    const r = combatDegats(e, cible, 1);
    let deg = r.degats;
    if (cible.defend) deg = Math.max(1, Math.round(deg / 2));
    cible.pv = Math.max(0, cible.pv - deg);
    Snd.play('fail');
    combatLogAdd('🌑 ' + e.nom + ' frappe ' + cible.surnom + ' : ' + deg + ' dégâts' + (cible.defend ? ' (en garde !)' : '') + (cible.pv <= 0 ? ' → ' + cible.surnom + ' est K.O. 😵' : ''));
    if (cible.pv <= 0) cible.vivant = false;
    combatRendu(null);
    combatFinTour(e);
  }, COMBAT_DELAY);
}

function combatFinTour(a) {
  if (!combat || combat.fini) return;
  if (a) a.defend = false;
  const jeton = combat.jeton;
  setTimeout(() => { if (combat && !combat.fini && combat.jeton === jeton) combatProchain(); }, COMBAT_DELAY);
}

/* ---------- Fin de vague / d'expédition ---------- */
function combatVictoire() {
  if (!combat || combat.fini) return;
  combat.fini = true;
  const vague = combat.vague;
  const butin = ombreButin(vague, combat.ennemis.length);
  state.camp.cookies += butin;
  const record = vague > state.camp.vague;
  if (record) state.camp.vague = vague;
  saveGame();
  Snd.play('win');
  combatLogAdd('✅ Vague ' + vague + ' nettoyée ! Butin : +' + butin + ' 🍪' + (record ? ' (nouveau record !)' : ''));
  // Le soin de l'Infirmerie entre les vagues
  const soin = campSoinEntreVagues();
  for (const a of combat.equipe) {
    if (!a.vivant || a.pv >= a.pvMax) continue;
    const gagne = Math.min(a.pvMax - a.pv, Math.round(a.pvMax * soin));
    a.pv += gagne;
    if (gagne > 0) combatLogAdd('⛑️ ' + a.surnom + ' récupère ' + gagne + ' PV (Infirmerie).');
  }
  combatRendu(null);
  const actions = document.getElementById('combatActions');
  actions.innerHTML = '';
  const b1 = document.createElement('button');
  b1.type = 'button'; b1.className = 'combatBtn atq';
  b1.textContent = '🌊 Vague suivante (' + (vague + 1) + ')';
  b1.addEventListener('click', () => {
    if (!combat) return;
    combat.fini = false;
    combat.vague++;
    combat.ennemis = ombreVague(combat.vague);
    combatLogReset('🌀 Vague ' + combat.vague + ' : ' + combat.ennemis.map(e => e.nom).join(', ') + ' surgit' + (combat.ennemis.length > 1 ? 'ent' : '') + ' !');
    combatNouvelOrdre();
  });
  actions.appendChild(b1);
  const b2 = document.createElement('button');
  b2.type = 'button'; b2.className = 'combatBtn def';
  b2.textContent = '🏕️ Retour au camp';
  b2.addEventListener('click', () => combatFermer('🏕️ De retour au camp. Les cookies attendent.'));
  actions.appendChild(b2);
  if (record) showToast('🌊 Record : vague ' + vague + ' ! +' + butin + ' 🍪');
}
function combatDefaite() {
  if (!combat || combat.fini) return;
  combat.fini = true;
  Snd.play('fail');
  combatLogAdd('💔 Toute la bande est K.O. La bande se replie au camp, sans perdre un seul cookie.');
  for (const a of combat.equipe) { a.vivant = false; }
  combatRendu(null);
  const actions = document.getElementById('combatActions');
  actions.innerHTML = '';
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'combatBtn def';
  b.textContent = '🏕️ Retour au camp (équilibre retrouvé à la prochaine expédition)';
  b.addEventListener('click', () => combatFermer('🏕️ Prochaine fois, améliore le Fanal ou le Rempart au Camp (C).'));
  actions.appendChild(b);
}

/* ---------- Rendu ---------- */
function combatBarre(pv, pvMax) {
  const p = Math.max(0, Math.min(100, Math.round(pv / pvMax * 100)));
  return '<div class="combatHp"><div class="combatHpFill" style="width:' + p + '%"></div></div>';
}
function combatLogReset(txt) {
  const el = document.getElementById('combatLog');
  el.innerHTML = '';
  if (txt) combatLogAdd(txt);
}
function combatLogAdd(txt) {
  const el = document.getElementById('combatLog');
  const p = document.createElement('div');
  p.textContent = txt;
  el.appendChild(p);
  while (el.children.length > 5) el.removeChild(el.firstChild);
  el.scrollTop = el.scrollHeight;
}
// Rafraîchit les cartes ennemis + équipe. `actif` = le pote dont c'est le tour (surligné).
function combatRendu(actif) {
  if (!combat) return;
  document.getElementById('combatTitre').textContent = '🌀 Vague ' + combat.vague + ' — les Ombres des Ténèbres';
  document.getElementById('combatCookies').textContent = '🍪 ' + campFmt(state.camp.cookies);
  const en = document.getElementById('combatEnnemis');
  en.innerHTML = '';
  for (const e of combat.ennemis) {
    const c = document.createElement('div');
    c.className = 'combatCarte ennemi' + (e.boss ? ' boss' : '') + (!e.vivant ? ' ko' : '');
    c.innerHTML = '<div class="combatNom">' + (e.boss ? '👑 ' : '🌑 ') + e.nom + '</div>' + combatBarre(e.pv, e.pvMax) +
      '<div class="combatPv">' + e.pv + '/' + e.pvMax + (e.boss ? ' · BOSS' : '') + '</div>';
    en.appendChild(c);
  }
  const eq = document.getElementById('combatEquipe');
  eq.innerHTML = '';
  for (const a of combat.equipe) {
    const c = document.createElement('div');
    c.className = 'combatCarte allie' + (actif === a ? ' actif' : '') + (!a.vivant ? ' ko' : '') + (a.defend ? ' garde' : '');
    c.innerHTML = '<div class="combatNom">' + a.emoji + ' ' + a.surnom + (a.defend ? ' 🛡️' : '') + '</div>' + combatBarre(a.pv, a.pvMax) +
      '<div class="combatPv">' + a.pv + '/' + a.pvMax + '</div>';
    eq.appendChild(c);
  }
}

/* ---------- Branchement (une seule fois, au chargement) ---------- */
(function brancherCombat() {
  document.getElementById('combatFuirBtn').addEventListener('click', () => {
    if (gameState === 'combat') combatFuir();
  });
})();
