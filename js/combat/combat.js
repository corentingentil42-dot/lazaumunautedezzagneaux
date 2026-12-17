/* ============================================================
   js/combat/combat.js — Le COMBAT au tour par tour (v21) : écran, menus, tours, victoire / défaite / fuite, butin.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   La logique pure est dans combat-moteur.js (testable sans navigateur) ; ici : l'écran (un mini-jeu « DOM »,
   comme les quiz, donc confortable sur téléphone) et l'enchaînement des tours.
   ===================================================================== */

/* =====================================================================
   Un combat = l'équipe de combat (1 à 4 potes, choix libre) contre UNE créature.
   Menus : Combattre (les coups du pote actif) / Objet (guimauve = +40 % PV) /
   Pote (changer) / Fuir (75 %, impossible contre un boss). Après la victoire :
   XP pour l'équipe (et 30 % pour les potes au repos), butin, montées de niveau.
   Les PV de l'équipe restent d'un combat à l'autre : le feu de camp (hub) et la
   tente de la Lisière (après le boss) soignent gratuitement.
   ===================================================================== */
let cbState = null;      // l'état du combat en cours (écran inclus)
let cbTimers = [];

function cbApres(ms, fn) { cbTimers.push(setTimeout(() => { if (cbState && !cbState.fini) fn(); }, ms)); }
function cbNettoyerTimers() { cbTimers.forEach(clearTimeout); cbTimers = []; }

/* ---- Lancement (depuis la fiche d'exploration, le panneau dev, etc.) ---- */
function cbEquipeOk() {
  const eq = (state.combat && state.combat.equipe) || [];
  if (!eq.length) { showToast('⚔ Choisis d\'abord ton équipe de combat (R → ⚔ Combat)'); return false; }
  if (!eq.some(id => (state.combat.pv[id] == null ? cbStatsDe(id).pvMax : state.combat.pv[id]) > 0)) {
    showToast('💤 Toute l\'équipe est K.O. : repose-la au feu de camp 🔥'); return false;
  }
  return true;
}
// `type` : 'sauvage' (rencontre aléatoire de la zone) ou 'boss' (la rencontre fixe du fond).
function lancerCombat(exploration, type, opts) {
  if (gameState !== 'playing' && gameState !== 'zoneOverlay' && gameState !== 'devPanel') return;
  if (!cbEquipeOk()) return;
  Snd.play(type === 'boss' ? 'sign' : 'select');
  document.getElementById('zoneOverlay').classList.remove('active');
  document.getElementById('devPanel').classList.remove('active');
  document.body.classList.remove('devOpen');
  let creatureId, niv;
  if (type === 'boss') { creatureId = exploration.boss; niv = exploration.bossNiv; }
  else {
    creatureId = exploration.pool[Math.floor(Math.random() * exploration.pool.length)];
    niv = exploration.nivMin + Math.floor(Math.random() * (exploration.nivMax - exploration.nivMin + 1));
  }
  const skipTuto = !!(opts && opts.skipTuto) || !!(state.tutoCombat);
  launchMiniGame({
    id: 'combat', nom: exploration.nom, zone: type === 'boss' ? 'Boss de zone' : 'Rencontre sauvage',
    surnom: exploration.nom, quete: { type: 'combat', nom: type === 'boss' ? '⚔ Boss : ' + creaturePar(creatureId).nom : '⚔ Rencontre !' },
    cbExploration: exploration.id, cbType: type, cbCreature: creatureId, cbNiv: niv
  }, { skipTuto });
}

/* ---- Le mini-jeu « combat » (DOM, comme les quiz) ---- */
MINIGAMES.combat = {
  type: 'dom',
  init(dom, zone, mgStateRef, cb) {
    cbInitCombat(dom, zone, mgStateRef, cb);
  },
  cleanup() { cbNettoyerTimers(); cbState = null; }
};

function cbInitCombat(dom, zone, mgStateRef, cb) {
  cbNettoyerTimers();
  const expl = EXPLORATIONS[zone.cbExploration];
  const ennemi = cbEnnemi(zone.cbCreature, zone.cbNiv);
  const equipe = (state.combat.equipe || []).map(cbCombattantPote);
  const premier = equipe.findIndex(f => f.pv > 0);
  cbState = {
    dom, mgState: mgStateRef, zone, expl, ennemi, equipe, actif: Math.max(0, premier),
    type: zone.cbType, busy: false, fini: false, sousMenu: null, cb
  };
  if (!state.tutoCombat) { state.tutoCombat = true; saveGame(); }
  dom.innerHTML =
    '<div id="cbScene">' +
      '<div id="cbPlateau">' +
        '<div class="cbSlot cbEnnemi" id="cbSlotEnnemi"></div>' +
        '<div id="cbLog"></div>' +
        '<div class="cbSlot cbPote" id="cbSlotPote"></div>' +
      '</div>' +
      '<div id="cbActions"></div>' +
    '</div>';
  cbLogAdd(`Un ${ennemi.nom} sauvage apparaît ! (niv. ${ennemi.niv})`);
  if (cbState.type === 'boss') cbLogAdd('C\'est LE boss de la zone. Pas question de fuir celui-là !');
  cbRendre();
}

/* ---- Rendu ---- */
function cbBarre(v, max, classe) {
  const pct = Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100));
  return `<div class="cbHp"><div class="cbHpFill ${classe || ''}" style="width:${pct}%"></div><span>${Math.max(0, v)} / ${max}</span></div>`;
}
function cbBadgeElem(elem) {
  const e = ELEMENTS[elem];
  return `<span class="cbElem" style="background:${e.couleur}">${e.emoji} ${e.nom}</span>`;
}
function cbRendreSlotEnnemi() {
  const s = document.getElementById('cbSlotEnnemi');
  const en = cbState.ennemi;
  const spr = creatureSprite(creaturePar(en.creatureId));
  s.innerHTML =
    `<canvas id="cbSprEnnemi" width="${spr.width}" height="${spr.height}"></canvas>` +
    `<div class="cbNom"><b>${cbEsc(en.nom)}</b> niv. ${en.niv} ${cbBadgeElem(en.elem)}</div>` +
    cbBarre(en.pv, en.stats.pvMax, 'cbHpEnnemi');
  const cv = document.getElementById('cbSprEnnemi');
  cv.getContext('2d').drawImage(spr, 0, 0);
}
function cbRendreSlotPote() {
  const s = document.getElementById('cbSlotPote');
  const f = cbState.equipe[cbState.actif];
  const spr = SPRITES[f.id] ? SPRITES[f.id].img : null;
  let visuel;
  if (spr) {
    const cellW = SPRITES[f.id].cellW, cellH = SPRITES[f.id].cellH;
    visuel = `<canvas id="cbSprPote" width="${cellW}" height="${cellH}"></canvas>`;
    s.innerHTML = visuel +
      `<div class="cbNom"><b>${cbEsc(f.nom)}</b> niv. ${cbNiveauDe(f.id)} ${cbBadgeElem(f.elem)}</div>` +
      cbBarre(f.pv, f.stats.pvMax, 'cbHpPote');
    const cv = document.getElementById('cbSprPote');
    cv.getContext('2d').drawImage(spr, 0, 0, cellW, cellH, 0, 0, cellW, cellH);
  } else {
    s.innerHTML = `<div class="cbEmojiPote">${f.emoji}</div>` +
      `<div class="cbNom"><b>${cbEsc(f.nom)}</b> niv. ${cbNiveauDe(f.id)} ${cbBadgeElem(f.elem)}</div>` +
      cbBarre(f.pv, f.stats.pvMax, 'cbHpPote');
  }
}
function cbEsc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function cbLogAdd(txt) {
  const log = document.getElementById('cbLog');
  if (!log) return;
  const p = document.createElement('p');
  p.textContent = txt;
  log.appendChild(p);
  while (log.children.length > 4) log.removeChild(log.firstChild);
}
function cbRendre() {
  cbRendreSlotEnnemi();
  cbRendreSlotPote();
  const act = document.getElementById('cbActions');
  act.innerHTML = '';
  if (cbState.fini) return;
  if (cbState.sousMenu === 'pote') {
    cbState.equipe.forEach((f, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'mgBtn cbBtn';
      b.innerHTML = `${f.pv > 0 ? '🐑' : '💤'} <b>${cbEsc(f.nom)}</b> niv. ${cbNiveauDe(f.id)} — ${Math.max(0, f.pv)}/${f.stats.pvMax} PV` +
        (i === cbState.actif ? ' <small>(en jeu)</small>' : '');
      b.disabled = i === cbState.actif || f.pv <= 0;
      b.addEventListener('click', () => cbActionPote(i));
      act.appendChild(b);
    });
    const ret = document.createElement('button');
    ret.type = 'button'; ret.className = 'mgBtn cbBtn cbRetour';
    ret.textContent = '↩ Retour';
    ret.addEventListener('click', () => { Snd.play('blip'); cbState.sousMenu = null; cbRendre(); });
    act.appendChild(ret);
    return;
  }
  const f = cbState.equipe[cbState.actif];
  f.coups.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mgBtn cbBtn cbCoup';
    b.style.borderColor = ELEMENTS[f.elem].couleur;
    const plus = elemMult(f.elem, cbState.ennemi.elem);
    b.innerHTML = `<b>${cbEsc(c.nom)}</b> <small>${ELEMENTS[f.elem].emoji} · ${c.puiss} · PP ${c.pp}/${c.ppMax}` +
      (plus > 1 ? ' · ✨ efficace' : plus < 1 ? ' · ⚠ faible' : '') + '</small>';
    b.disabled = c.pp <= 0 || cbState.busy;
    b.addEventListener('click', () => cbActionCoup(i));
    act.appendChild(b);
  });
  const mk = (label, fn, dis) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'mgBtn cbBtn cbPetit';
    b.textContent = label; b.disabled = !!dis || cbState.busy;
    b.addEventListener('click', fn);
    act.appendChild(b);
    return b;
  };
  mk(`🍪 Guimauve ×${state.butin.guimauves} (+40 % PV)`, cbActionObjet, state.butin.guimauves <= 0 || f.pv >= f.stats.pvMax);
  mk('🐑 Pote', () => { Snd.play('blip'); cbState.sousMenu = 'pote'; cbRendre(); }, cbState.equipe.filter(x => x.pv > 0).length < 2);
  mk('🏃 Fuir', cbActionFuir, !!cbState.ennemi.boss);
  if (cbState.busy) {
    const att = document.createElement('p');
    att.className = 'cbAttente'; att.textContent = '…';
    act.appendChild(att);
  }
}

/* ---- Les actions du joueur ---- */
function cbCoupLutte(f) { return { nom: 'Lutte', puiss: 20, pp: 99, ppMax: 99, lutte: true }; }
function cbActionCoup(i) {
  if (cbState.busy || cbState.fini) return;
  const f = cbState.equipe[cbState.actif], en = cbState.ennemi;
  let coup = f.coups[i];
  if (!coup || coup.pp <= 0) coup = cbCoupLutte(f);
  cbState.busy = true; cbState.sousMenu = null;
  if (coup.lutte) cbLogAdd(`${f.nom} n'a plus de PP : Lutte !`);
  const ennemiDAbord = cbPremier(en, f) === en;
  const frappeEnnemi = () => {
    if (cbState.fini || en.pv <= 0) return;
    cbTourEnnemi(() => { cbState.busy = false; cbRendre(); });
  };
  if (ennemiDAbord) {
    cbTourEnnemi(() => {
      if (cbState.fini) return;
      cbFrapper(f, en, coup, () => {
        if (cbState.fini) return;
        if (en.pv <= 0) { cbVictoire(); return; }
        cbState.busy = false; cbRendre();
      });
    });
  } else {
    cbFrapper(f, en, coup, () => {
      if (cbState.fini) return;
      if (en.pv <= 0) { cbVictoire(); return; }
      cbTourEnnemi(() => { cbState.busy = false; cbRendre(); });
    });
  }
}
function cbActionObjet() {
  if (cbState.busy || cbState.fini || state.butin.guimauves <= 0) return;
  const f = cbState.equipe[cbState.actif];
  cbState.busy = true; cbState.sousMenu = null;
  state.butin.guimauves--;
  const gagne = Math.round(f.stats.pvMax * 0.4);
  f.pv = Math.min(f.stats.pvMax, f.pv + gagne);
  Snd.play('coin');
  cbLogAdd(`${f.nom} croque une guimauve 🍪 : +${gagne} PV !`);
  cbRendre();
  cbTourEnnemi(() => { cbState.busy = false; cbRendre(); });
}
function cbActionPote(i) {
  if (cbState.busy || cbState.fini) return;
  const f = cbState.equipe[i];
  if (!f || f.pv <= 0 || i === cbState.actif) return;
  cbState.busy = true; cbState.sousMenu = null;
  Snd.play('blip');
  cbLogAdd(`${f.nom} prend la relève !`);
  cbState.actif = i;
  cbRendre();
  cbTourEnnemi(() => { cbState.busy = false; cbRendre(); });
}
function cbActionFuir() {
  if (cbState.busy || cbState.fini || cbState.ennemi.boss) return;
  cbState.busy = true;
  if (Math.random() < 0.75) {
    Snd.play('close');
    cbLogAdd('Tu t\'es esquivé ! La prochaine fois, peut-être.');
    cbFinCombat(false, '🏃 Esquivé !', 'Tu t\'es éclipsé avant que ça tourne mal. Aucun XP, mais personne n\'est blessé.', null);
  } else {
    cbLogAdd('Impossible de fuir ! La créature te bloque le passage…');
    cbRendre();
    cbTourEnnemi(() => { cbState.busy = false; cbRendre(); });
  }
}

/* ---- Les tours ---- */
function cbFrapper(att, def, coup, apres) {
  const res = cbDegats(att, def, coup);
  coup.pp = Math.max(0, (coup.pp || 0) - 1);
  def.pv = Math.max(0, def.pv - res.degats);
  if (att.pote) Snd.play('pop'); else Snd.play('crash');
  const el = ELEMENTS[att.elem];
  cbLogAdd(`${el.emoji} ${att.nom} utilise ${coup.nom} : ${res.degats} dégâts !` +
    (res.crit ? ' 💥 Coup critique !' : (res.mult > 1 ? ' ✨ C\'est super efficace !' : res.mult < 1 ? ' Ce n\'est pas très efficace…' : '')));
  cbRendre();
  cbApres(650, apres || (() => {}));
}
function cbTourEnnemi(apres) {
  const en = cbState.ennemi;
  if (cbState.fini || en.pv <= 0) { apres(); return; }
  const cible = cbState.equipe[cbState.actif];
  const coup = cbChoixEnnemi(en, cible);
  cbFrapper(en, cible, coup, () => {
    if (cbState.fini) return;
    if (cible.pv <= 0) {
      cible.ko = true;
      cbLogAdd(`💤 ${cible.nom} est K.O. !`);
      const suivant = cbState.equipe.findIndex(f => f.pv > 0);
      if (suivant < 0) { cbDefaite(); return; }
      cbState.actif = suivant;
      cbLogAdd(`${cbState.equipe[suivant].nom}, à toi !`);
    }
    cbRendre();
    apres();
  });
}

/* ---- Fin du combat ---- */
function cbEcranFin(titre, texteLignes, gagne) {
  const st = cbState.mgState;
  st.over = true; st.won = !!gagne;
  document.getElementById('mgMsgTitle').textContent = titre;
  document.getElementById('mgMsgText').textContent = texteLignes[0] || '';
  document.getElementById('mgStars').innerHTML = '';
  document.getElementById('mgRecord').innerHTML = texteLignes.slice(1).map(cbEsc).join('<br>');
  document.getElementById('mgMsgBtn').textContent = 'Continuer';
  document.getElementById('mgRetryBtn').classList.remove('show');
  document.getElementById('mgMessage').classList.add('active');
  Snd.play(gagne ? 'win' : 'fail');
  if (gagne) fxConfetti(cbState && cbState.ennemi && cbState.ennemi.boss);
}
function cbVictoire() {
  if (cbState.fini) return;
  cbState.fini = true;
  const en = cbState.ennemi, expl = cbState.expl;
  // PV de l'équipe rangés dans la sauvegarde (ils restent d'un combat à l'autre)
  cbState.equipe.forEach(f => { state.combat.pv[f.id] = f.pv; });
  // Butin
  const butin = cbButin(en);
  state.butin.guimauves += butin.guimauves;
  state.butin.bois += butin.bois;
  state.butin.etoiles += butin.etoiles || 0;
  // XP (plein tarif pour l'équipe, 30 % pour les potes au repos) + montées de niveau
  const xp = cbXpEnnemi(en);
  const montees = cbDistribuerXp((state.combat.equipe || []).slice(), xp);
  // Boss battu pour la 1re fois : bonus d'étoiles + la tente de repos s'ouvre
  const lignes = [];
  let bonusBoss = 0;
  if (en.boss && expl && !state.bossBattus[expl.id]) {
    state.bossBattus[expl.id] = true;
    bonusBoss = 3;
    state.butin.etoiles += bonusBoss;
    lignes.push('⭐ +3 étoiles : boss de la zone vaincu pour la première fois !');
    lignes.push('⛺ La tente de repos s\'ouvre dans la fiche de la zone : l\'équipe s\'y soigne gratuitement.');
  }
  saveGame();
  cbLogAdd(`${en.nom} est vaincu !`);
  lignes.unshift(`Butin : 🍪 ×${butin.guimauves} · 🪵 ×${butin.bois}` + (butin.etoiles ? ` · ⭐ ×${butin.etoiles}` : ''));
  lignes.unshift(`XP : +${xp} pour l'équipe (les potes au repos en reçoivent 30 %)`);
  montees.forEach(m => {
    lignes.push(`🎉 ${m.nom} passe niveau ${m.niv} !` + (m.coupsDebloques.length ? ' Nouveau coup : ' + m.coupsDebloques.join(', ') + ' !' : ''));
  });
  lignes.push((cbState.equipe.map(f => `${f.nom} ${Math.max(0, f.pv)}/${f.stats.pvMax}`).join(' · ')));
  cbEcranFin(en.boss ? '🏆 BOSS VAINCU !' : '🎉 Victoire !', lignes, true);
}
function cbDefaite() {
  if (cbState.fini) return;
  cbState.fini = true;
  const perte = Math.floor(state.butin.guimauves * 0.3);
  state.butin.guimauves -= perte;
  // L'équipe revient au camp soignée à 60 % : on ne reste jamais bloqué (et la perte de guimauves paie la défaite)
  cbState.equipe.forEach(f => { state.combat.pv[f.id] = Math.round(f.stats.pvMax * 0.6); });
  saveGame();
  const lignes = [
    perte > 0 ? `Dans la fuite, tu as laissé tomber 🍪 ×${perte} de guimauves…` : 'Retour au camp, la queue entre les jambes.',
    'L\'équipe a été soignée à 60 % par les soins express de la bande.',
    'Astuce : le feu de camp 🔥 soigne gratuitement, et les guimauves (🍪) servent d\'objets en combat.'
  ];
  cbEcranFin('💤 K.O. ...', lignes, false);
}
function cbFinCombat(_x, titre, texte, _y) {
  cbState.fini = true;
  cbState.equipe.forEach(f => { state.combat.pv[f.id] = f.pv; });
  saveGame();
  cbEcranFin(titre, [texte], true);
}
