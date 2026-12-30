/* ============================================================
   js/finale/finale.js — Le Procès du Cookie Sacré : chef d'orchestre de la fin du jeu (scènes, accusation, combat, aveux, Grand Feu, photo).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   v21.17 — LA FIN DU JEU. Elle se lance au Grand Feu (interaction.js) quand la bande est au complet et les 6 indices trouvés.
   Déroulé : prologue → tribunal → accusation (se tromper ne coûte rien) → révélation → combat en 3 phases → aveux → cuisine → Grand Feu → photo → FIN.
   Les textes sont dans histoire.js, les dessins dans decors.js, le combat dans boss.js.
   Progression : state.finaleEtape ('' | 'boss1' | 'boss2' | 'boss3' | 'aveux') permet de reprendre si on quitte en route.
   Une fois finie : caseSolved = true, le Grand Feu s'allume, le Camp ouvre. « Revoir le procès » (dossier J) ne change rien à la sauvegarde.
   ===================================================================== */
const FIN_ETAPES = ['', 'boss1', 'boss2', 'boss3', 'aveux'];

function finZone(opts) { return { id: 'finale', nom: 'Coco', zone: 'Le Grand Feu', surnom: 'Coco', quete: { type: 'finale', nom: 'Le Procès du Cookie Sacré' }, fin: opts || {} }; }
// opts : { revoir: true } (ne touche à rien) · { etape: 'boss2' } (reprendre là)
function finLancer(opts) { amChargerVisages(); launchMiniGame(finZone(opts), { skipTuto: true }); }
function finProcesPret() { return !caseSolved && state.persosDebloques.length >= PERSONNAGES.length && caseTousIndices(); }
function finTactile() { return document.body.classList.contains('touch'); }

// Les suspects que les indices n'arrivent pas à départager : le coupable + au plus deux autres.
function finSuspects() {
  const connus = { 'monsieur-grizonnet': 'griz', 'monsieur-gloagen': 'gloagen', 'le-papa-de-sinclair': 'papa' };
  const restants = CASE_SUSPECTS.filter(s => CASE_INDICES.every(i => !suspectDiffere(s, i.trait)));
  const c = caseCoupable();
  const autres = restants.filter(s => !s.coupable).sort((a, b) => (connus[b.id] ? 1 : 0) - (connus[a.id] ? 1 : 0)).slice(0, 2);
  const l = [c, ...autres].map(s => ({ qui: s.coupable ? 'griz' : (connus[s.id] || 'autre'), nom: s.coupable || connus[s.id] ? FIN_NOMS[s.coupable ? 'griz' : connus[s.id]] : s.nom, coupable: !!s.coupable, essaye: false }));
  for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
  return l;
}

/* ---------- les blocs de scène ---------- */
function finScene(f, nom, apres) {
  f.mode = 'scene'; f.script = nom === 'erreur' ? f.erreur : FIN_HISTOIRE[nom]; f.bloc = nom; f.i = -1; f.apres = apres;
  finSuivant(f);
}
function finSuivant(f) {
  f.i++; f.ligne = null; f.attente = 0;
  if (f.i >= f.script.length) { const a = f.apres; f.apres = null; if (a) a(); return; }
  const b = f.script[f.i];
  if (Array.isArray(b)) {
    f.ligne = { qui: b[0], texte: b[1], cri: !!(b[2] && b[2].cri), lu: 0 };
    if (f.ligne.cri) { f.secoue = 0.25; Snd.play('sign'); }
  } else f.attente = finEffet(f, b.fx, false);
}
// Un effet de scène. Renvoie le temps à attendre avant la suite. « vite » = on saute la scène : seulement l'état, sans bruit.
function finEffet(f, fx, vite) {
  const son = n => { if (!vite) Snd.play(n); };
  if (fx === 'nuit') { f.decor = 'nuit'; f.noir = vite ? 0 : 1; Snd.music('ombre'); son('rideau'); return 0.9; }
  if (fx === 'note') { son('note'); f.secoue = vite ? 0 : 0.5; return 1.4; }
  if (fx === 'suspects') { f.suspects = true; f.entree = vite ? 1 : 0; son('pop'); return 1; }
  if (fx === 'silence') { Snd.music(null); f.sombre = vite ? f.sombre : 1; return 1.2; }
  if (fx === 'lunettes') { f.lunettes = true; f.parti = true; f.flash = vite ? 0 : 0.7; son('zap'); return 0.9; }
  if (fx === 'pardon') { f.pardon = true; f.sombre = 0; Snd.music('hub'); son('paire'); return 1.2; }
  if (fx === 'transfo') { f.transfo = vite ? 2 : 0.01; f.secoue = vite ? 0 : 1.6; f.flash = vite ? 0 : 1; son('zap'); son('crash'); return 2.2; }
  if (fx === 'flashback') { f.decor = 'mamie'; f.noir = vite ? 0 : 1; f.sombre = 0; Snd.music('hub'); son('open'); return 1; }
  if (fx === 'local') { f.decor = 'local'; f.noir = vite ? 0 : 1; Snd.music('ombre'); son('rideau'); return 1; }
  if (fx === 'retour') { f.decor = 'nuit'; f.noir = vite ? 0 : 1; f.sombre = 0; Snd.music('hub'); return 0.8; }
  if (fx === 'allume') { f.allume = 0.01; f.flash = vite ? 0 : 0.8; son('boost'); son('win'); Snd.music('hub'); return 1.8; }
  return 0;
}
function finPasser(f) {   // « Passer » : on va au bout du bloc, en gardant ses effets
  for (let i = Math.max(0, f.i); i < f.script.length; i++) if (!Array.isArray(f.script[i]) && i > f.i) finEffet(f, f.script[i].fx, true);
  f.ligne = null; f.attente = 0; f.i = f.script.length - 1;
  Snd.play('close');
  finSuivant(f);
}

/* ---------- le déroulé ---------- */
function finSauver(s, etape) {
  if (s.fin.revoir) return;
  state.finaleEtape = etape; saveGame();
}
function finDebut(s) {
  const f = s.fin;
  Object.assign(f, { decor: 'soir', suspects: false, parti: false, lunettes: false, pardon: false, transfo: 0, allume: 0, sombre: 0, noir: 0, entree: 1 });
  finScene(f, 'prologue', () => finScene(f, 'tribunal', () => finQuestion(s)));
}
function finQuestion(s) {
  const f = s.fin;
  f.liste = finSuspects(); f.sel = 0;
  f.erreur = [FIN_HISTOIRE.question];
  finScene(f, 'erreur', () => { f.mode = 'choix'; f.t = 0; });
}
function finChoisir(s, i) {
  const f = s.fin, c = f.liste[i];
  if (!c || c.essaye) return;
  if (c.coupable) {
    Snd.play('select');
    f.sombre = 0;
    finScene(f, 'revelation', () => { finSauver(s, 'boss1'); finTitreBoss(s, 0); });
    return;
  }
  c.essaye = true; Snd.play('wrong');
  f.erreur = FIN_HISTOIRE.erreurs[c.qui] || FIN_HISTOIRE.erreurs.autre;
  finScene(f, 'erreur', () => { f.mode = 'choix'; f.t = 0; f.sel = f.liste.findIndex(x => !x.essaye); });
}
function finTitreBoss(s, phase) {
  const f = s.fin;
  f.mode = 'titre'; f.phase = phase; f.t = 0; f.b = null;
  Snd.music('boss');
}
function finCombat(s) {
  const f = s.fin;
  f.mode = 'boss'; f.t = 0;
  f.b = bsInit(f.phase, f.defaites, 11 + f.phase * 7 + f.defaites);
  if (finTactile()) f.b.gauche = 60;   // le joystick est posé par-dessus le bord gauche
  f.parts = [];
}
function finPhaseFinie(s) {
  const f = s.fin;
  if (f.phase < 2) { f.defaites = 0; finSauver(s, 'boss' + (f.phase + 2)); finTitreBoss(s, f.phase + 1); }
  else { f.defaites = 0; finSauver(s, 'aveux'); finAveux(s); }
}
function finAveux(s) {
  const f = s.fin;
  Object.assign(f, { decor: 'nuit', suspects: false, parti: true, lunettes: false, pardon: true, transfo: 0, allume: 0, sombre: 0, noir: 1, aveux: true });
  Snd.music('hub');
  finScene(f, 'aveux', () => {
    f.decor = 'cuisine'; f.noir = 1;
    finScene(f, 'cuisine', () => {
      f.decor = 'nuit'; f.noir = 1; f.fete = true; f.aveux = false;
      finScene(f, 'feu', () => { f.mode = 'photo'; f.t = 0; Snd.play('unlock'); });
    });
  });
}
function finTerminer(s) {
  const f = s.fin, revoir = f.revoir;
  if (!revoir) {
    const premiere = !state.feuAllume;
    caseSolved = true; state.finaleEtape = ''; state.feuAllume = true;
    if (!state.camp) state.camp = campFusionner(null);
    if (premiere) state.camp.cookies += 40;
    saveGame();
  }
  mgState.won = true; mgState.over = true;
  if (mgAnimationId) { cancelAnimationFrame(mgAnimationId); mgAnimationId = null; }
  MINIGAMES['finale'].cleanup();
  activeMiniGame = null; mgState = null;
  document.getElementById('miniGameContainer').classList.remove('active');
  Snd.music('hub'); gameState = 'playing'; updateHUD();
  if (revoir) showToast('🎬 Fin du procès. Tu peux le revoir quand tu veux depuis le dossier.');
  else showEndScreen();
}

/* ---------- la boucle ---------- */
function finTap(s, x, y) {
  const f = s.fin;
  if (f.mode === 'scene') {
    if (x < 176 && y < 52) { finPasser(f); return; }
    if (f.ligne) { if (f.ligne.lu < f.ligne.texte.length) f.ligne.lu = f.ligne.texte.length; else finSuivant(f); }
    else f.attente = 0.001;
  } else if (f.mode === 'choix') {
    if (f.t < 0.5) return;
    for (let i = 0; i < f.liste.length; i++) { const r = finCarteRect(f, i); if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { finChoisir(s, i); return; } }
  } else if (f.mode === 'titre') { if (f.t > 0.7) finCombat(s); }
  else if (f.mode === 'boss') {
    if (f.b.mort && f.t > 0.8) {
      if (f.defaites >= 3 && y > 348 && y < 396) { Snd.play('select'); finPhaseFinie(s); return; }
      Snd.play('select'); finCombat(s);
    } else if (!f.b.mort) f.saute = true;
  } else if (f.mode === 'photo') { if (f.t > 2.2) { f.mode = 'fin'; f.t = 0; } }
  else if (f.mode === 'fin') { if (f.t > 1.4) finTerminer(s); }
}
function finTouche(s, k) {
  const f = s.fin, ok = k === ' ' || k === 'enter' || k === 'e';
  if (f.mode === 'boss' && !f.b.mort) { if (k === ' ' || k === 'arrowup' || k === 'z' || k === 'w') f.saute = true; return; }
  if (f.mode === 'choix') {
    const n = f.liste.length;
    if (k >= '1' && k <= String(n)) { finChoisir(s, +k - 1); return; }
    if (k === 'arrowleft' || k === 'arrowright') { const d = k === 'arrowleft' ? -1 : 1; for (let t = 0; t < n; t++) { f.sel = (f.sel + d + n) % n; if (!f.liste[f.sel].essaye) break; } Snd.play('blip'); return; }
    if (ok && f.t > 0.5) finChoisir(s, f.sel);
    return;
  }
  if (ok) finTap(s, 400, 440);
}
function finTick(s, dt) {
  const f = s.fin;
  for (const e of f.evq.splice(0)) {
    if (e.t === 'd') finTap(s, e.x, e.y);
    else finTouche(s, e.k);
    if (s.over || !mgState) return;
  }
  f.t += dt; f.time += dt;
  if (f.secoue > 0) f.secoue -= dt;
  if (f.flash > 0) f.flash -= dt * 1.6;
  if (f.noir > 0) f.noir -= dt * 1.4;
  if (f.entree < 1) f.entree = Math.min(1, f.entree + dt * 1.6);
  if (f.transfo > 0) f.transfo = Math.min(2, f.transfo + dt);
  if (f.allume > 0) f.allume = Math.min(1, f.allume + dt * 0.8);
  if (f.mode === 'scene') {
    const l = f.ligne;
    if (l) {
      const avant = Math.floor(l.lu);
      l.lu = Math.min(l.texte.length, l.lu + dt * 55);
      if (Math.floor(l.lu / 4) !== Math.floor(avant / 4) && l.qui !== 'narr') Snd.play('blip');
    } else if (f.attente > 0) { f.attente -= dt; if (f.attente <= 0) finSuivant(f); }
  } else if (f.mode === 'boss') {
    const b = f.b, k = f.keys;
    if (b.mort) return;
    const inp = { gauche: !!(k.arrowleft || k.q || k.a), droite: !!(k.arrowright || k.d), saut: f.saute };
    f.saute = false;
    const ev = [];
    for (let reste = dt; reste > 0.0001; reste -= 1 / 120) { ev.push(...bsStep(b, Math.min(reste, 1 / 120), inp)); inp.saut = false; if (b.mort || b.fini) break; }
    for (const e of ev) {
      if (e.t === 'saut') Snd.play('pop');
      else if (e.t === 'hurt') { Snd.play('crash'); f.secoue = 0.35; f.flashRouge = 1; }
      else if (e.t === 'stomp') { Snd.play('coin'); Snd.play('crash'); f.secoue = 0.3; }
      else if (e.t === 'pare') Snd.play('sign');
      else if (e.t === 'demo') Snd.play('open');
      else if (e.t === 'pouf') Snd.play('pop');
      else if (e.t === 'onde') Snd.play('rideau');
      else if (e.t === 'lance') Snd.play('tranche');
      else if (e.t === 'crac') Snd.play('pose');
      else if (e.t === 'bulle') { Snd.play('paire'); Snd.play('boost'); }
      else if (e.t === 'pret') { Snd.play('unlock'); b.banniere = { txt: FIN_HISTOIRE.boss.sonnette, t: 4 }; }
      else if (e.t === 'sonnette') { Snd.play('sonnerie'); Snd.music(null); b.banniere = null; }
      else if (e.t === 'mort') { f.defaites++; f.t = 0; Snd.play('fail'); }
    }
    if (b.banniere && b.banniere.t > 0) b.banniere.t -= dt;
    if (b.fini && !f.finiT) f.finiT = 0.001;
    if (f.finiT) { f.finiT += dt; if (f.finiT > (f.phase === 2 ? 2.6 : 0.6)) { f.finiT = 0; finPhaseFinie(s); } }
    if (f.flashRouge > 0) f.flashRouge -= dt * 2.5;
  }
}

/* ---------- le dessin ---------- */
const FIN_PLACES = (() => {   // où se tient chaque pote (14 places sur deux rangs)
  const l = [];
  for (let i = 0; i < 7; i++) l.push({ x: 42 + i * 50, y: 262 });
  for (let i = 0; i < 7; i++) l.push({ x: 66 + i * 50, y: 322 });
  return l;
})();
function finBande() { return PERSONNAGES.map(p => p.id).filter(id => id !== 'coco').concat('coco'); }   // Coco au bout, près des suspects
function finPetitSigne(ctx, x, y) { daTexte(ctx, '▼', x, y + Math.round(Math.sin(Date.now() / 140) * 2) * 2, '#ffe38a', 2); }
function finDessineScene(ctx, f) {
  const qui = f.ligne ? f.ligne.qui : null, parle = f.ligne && f.ligne.lu < f.ligne.texte.length;
  const saut = id => id === qui && parle ? -Math.abs(Math.round(Math.sin(f.time * 11) * 3)) * 2 : 0;
  finDecor(ctx, f.decor);
  if (f.decor === 'mamie') {
    for (let i = 0; i < 4; i++) { const y = 250 - ((f.time * 30 + i * 30) % 100); daTexte(ctx, '~', 666 + Math.round(Math.sin(f.time * 2 + i) * 6) * 2 - i * 22, y, 'rgba(255,240,210,0.7)', 3, { contour: false }); }
    finPerso(ctx, 'mamie', 520, 344 + saut('mamie'), 168, '');
    finPerso(ctx, 'petit', 300, 344 + saut('petit'), 118, qui === 'petit' ? 'content' : '');
    daCadre(ctx, 372, 300, 80, 12, '#8a5c38', 2); for (let i = 0; i < 4; i++) finCookie(ctx, 384 + i * 19, 296, 8);
    if (qui === 'mamie') finPetitSigne(ctx, 520, 156); if (qui === 'petit') finPetitSigne(ctx, 300, 208);
    return;
  }
  if (f.decor === 'local') {
    finBoite(ctx, 552, 298, true);
    const x = 250 + Math.min(120, Math.max(0, f.time - (f.localT || (f.localT = f.time))) * 36);
    finPerso(ctx, 'griz', x, 346 + Math.round(Math.abs(Math.sin(f.time * 6)) * 2) * 2, 178, qui === 'griz' ? '' : 'lunettes');
    daTexte(ctx, '22h13', 362, 40, '#ff8a6a', 4);
    return;
  }
  if (f.decor === 'cuisine') {
    finActeur(ctx, 'berline', 290, 344, 140, 'right', 0, false);
    finPerso(ctx, 'griz', 520, 344, 170, 'content', true);
    daCadre(ctx, 352, 292, 104, 14, '#c58f52', 2); for (let i = 0; i < 5; i++) finCookie(ctx, 368 + i * 18, 288, 8);
    for (let i = 0; i < 10; i++) { const k = (f.time * 0.4 + i * 0.1) % 1; daR(ctx, 400 + Math.round(Math.sin(i * 7) * 60 / 2) * 2, 290 - Math.round(k * 80 / 2) * 2, 4, 4, 'rgba(255,255,255,' + (1 - k).toFixed(2) + ')'); }
    return;
  }
  // autour du Grand Feu
  const bande = finBande(), fete = !!f.fete;
  bande.forEach((id, i) => {
    const p = FIN_PLACES[i], respire = Math.floor(f.time * 2 + i * 0.7) % 2 ? 0 : -2;
    const dy = saut(id) || (fete ? -Math.abs(Math.round(Math.sin(f.time * 4 + i) * 2)) * 2 : respire);
    daOvale(ctx, p.x, p.y + 2, 18, 5, 'rgba(0,0,0,0.3)');
    finActeur(ctx, id, p.x, p.y + 4 + dy, 82, qui === id ? 'down' : 'right', 0, false);
    if (id === qui) finPetitSigne(ctx, p.x, p.y - 94);
    if (f.pardon && !fete && (i + Math.floor(f.time * 1.4)) % 4 === 0 && !f.aveux) daTexte(ctx, '♥', p.x, p.y - 84 - ((f.time * 20 + i * 9) % 22), '#ff8aa0', 2);
  });
  finFeu(ctx, 432, 318, f.time, f.allume > 0, f.allume * 1.35);
  if (f.fete) { finPerso(ctx, 'griz', 560, 322 + saut('griz'), 118, qui === 'griz' ? 'content' : ''); if (qui === 'griz') finPetitSigne(ctx, 560, 194); finBoite(ctx, 690, 330, true); return; }
  if (f.aveux) { finPerso(ctx, 'griz', 600, 324 + saut('griz'), 136, parle && qui === 'griz' ? '' : 'triste'); if (qui === 'griz') finPetitSigne(ctx, 600, 176); return; }
  if (f.suspects) {
    const glisse = (1 - f.entree) * 260, gx = f.parti ? 620 : 626;
    if (!f.parti) {
      finPerso(ctx, 'gloagen', 536 + glisse, 300 + saut('gloagen'), 122, qui === 'gloagen' ? 'crie' : '');
      finPerso(ctx, 'papa', 728 + glisse, 300 + saut('papa'), 122, '');
      if (qui === 'gloagen') finPetitSigne(ctx, 536, 166); if (qui === 'papa') finPetitSigne(ctx, 728, 166);
    }
    const t = Math.min(1, Math.max(0, f.transfo - 0.2)), h = 128 + t * 170;
    if (f.transfo > 0) { const r = 60 + t * 120; daOvale(ctx, gx, 220, r, r * 1.2, 'rgba(255,90,130,' + (0.12 + 0.08 * Math.sin(f.time * 14)).toFixed(3) + ')'); }
    finPerso(ctx, 'griz', gx + glisse, (f.parti ? 320 : 312) + saut('griz'), h, f.transfo > 0 ? 'crie' : (f.lunettes && qui !== 'griz' ? 'lunettes' : (qui === 'griz' ? (f.lunettes ? 'lunettes' : 'pointe') : '')));
    if (qui === 'griz' && !f.transfo) finPetitSigne(ctx, gx, f.parti ? 180 : 170);
  }
}
function finDialogue(ctx, f) {
  const l = f.ligne; if (!l) return;
  const narr = l.qui === 'narr', p = PERSONNAGES.find(q => q.id === l.qui);
  const nom = narr ? '' : (FIN_NOMS[l.qui] || (p ? p.surnom : '???'));
  daFeuille(ctx, 10, 358, 780, 136, DA_THEMES.bois);
  if (!narr) { finPortrait(ctx, l.qui, 28, 376, 100); daEtiquette(ctx, nom, Math.max(30 + daMesure(nom, 2) / 2 + 12, 80), 354, '#fff6dd', 2, 'bois'); }
  const x = narr ? 400 : 146, larg = narr ? 712 : 624;
  let s = l.cri ? 3 : 2, lignes = daCoupe(l.texte, larg, s);
  if (lignes.length > 3 && s === 3) { s = 2; lignes = daCoupe(l.texte, larg, s); }
  const pas = s === 3 ? 34 : 25, y0 = 428 - Math.round((lignes.length - 1) * pas / 4) * 2;
  let reste = Math.floor(l.lu);
  lignes.forEach((ligne, i) => {
    const bout = ligne.slice(0, Math.max(0, reste)); reste -= ligne.length + 1;
    if (!bout) return;
    const col = narr ? '#6a4020' : (l.cri ? '#b4302a' : '#3a2414');
    if (narr) daTexte(ctx, bout, x - daMesure(ligne, s) / 2, y0 + i * pas, col, s, { align: 'left', contour: false });
    else daTexte(ctx, bout, x, y0 + i * pas, col, s, { align: 'left', contour: false });
  });
  if (l.lu >= l.texte.length) daTexte(ctx, '▶', 766 + Math.round(Math.sin(f.time * 6) * 2) * 2, 476, '#b4472e', 2, { contour: false });
}
function finCarteRect(f, i) { const n = f.liste.length, w = 228, e = 22, x0 = (800 - (n * w + (n - 1) * e)) / 2; return { x: x0 + i * (w + e), y: 76, w, h: 398 }; }
function finDessineChoix(ctx, f) {
  finDecor(ctx, 'nuit'); daVoile(ctx, 0.55, '10,8,26');
  daGrandTitre(ctx, 'QUI A MANGÉ LE COOKIE ?', 38, 'bois', '#ffe38a', 1);
  f.liste.forEach((c, i) => {
    const r = finCarteRect(f, i), sel = i === f.sel && !finTactile() && !c.essaye, y = r.y + (sel ? -6 : 0);
    ctx.save();
    daFeuille(ctx, r.x, y, r.w, r.h, DA_THEMES.bois);
    if (sel) { daR(ctx, r.x + 4, y - 8, r.w - 8, 4, '#ffe38a'); daR(ctx, r.x + 4, y + r.h + 4, r.w - 8, 4, '#ffe38a'); }
    daR(ctx, r.x + 24, y + 20, r.w - 48, 148, '#3a3466'); daOvale(ctx, r.x + r.w / 2, y + 160, 56, 9, 'rgba(0,0,0,0.35)');
    finPerso(ctx, c.qui, r.x + r.w / 2, y + 165, 138, c.essaye ? 'triste' : '');
    const nom = daCoupe(c.nom, r.w - 30, 2);
    nom.forEach((l, k) => daTexte(ctx, l, r.x + r.w / 2, y + 188 + k * 22, '#b4472e', 2, { contour: false }));
    const desc = daCoupe(FIN_HISTOIRE.cartes[c.qui] || FIN_HISTOIRE.cartes.autre, r.w - 30, 2);
    desc.forEach((l, k) => daTexte(ctx, l, r.x + r.w / 2, y + 198 + nom.length * 22 + k * 22, '#3a2414', 2, { contour: false }));
    const bas = y + r.h - 30;
    if (c.essaye) {
      daR(ctx, r.x + 12, y + 12, r.w - 24, r.h - 24, 'rgba(60,40,30,0.45)');
      daTrait(ctx, r.x + 60, y + 44, r.x + r.w - 60, y + 144, 14, '#c0392b'); daTrait(ctx, r.x + r.w - 60, y + 44, r.x + 60, y + 144, 14, '#c0392b');
      daTexte(ctx, 'INNOCENT', r.x + r.w / 2, bas, '#ff9a8a', 3);
    } else daEtiquette(ctx, "C'EST LUI !", r.x + r.w / 2, bas, '#ffe38a', 2, 'foire');
    ctx.restore();
  });
}
function finDessineTitre(ctx, f) {
  finArene(ctx, f.phase, f.time); daVoile(ctx, 0.45, '10,6,20');
  const p = FIN_HISTOIRE.boss.phases[f.phase];
  daOvale(ctx, 640, 420, 110, 16, 'rgba(0,0,0,0.4)');
  finPerso(ctx, 'griz', 640, 424 + Math.round(Math.sin(f.time * 2)) * 2, f.phase === 2 ? 340 : 270, f.phase === 2 ? 'crie' : 'lunettes');
  daTexte(ctx, FIN_HISTOIRE.boss.titre, 270, 70, '#ffe38a', 6);
  daTexte(ctx, FIN_HISTOIRE.boss.sousTitre, 270, 124, '#ff9ab0', 3);
  daEtiquette(ctx, 'Phase ' + (f.phase + 1) + ' · ' + p.nom, 270, 180, '#fff6dd', 2, 'bois');
  daCoupe(p.aide, 440, 2).forEach((l, i) => daTexte(ctx, l, 270, 232 + i * 26, '#fff6dd', 2));
  daCoupe(finTactile() ? 'Joystick : bouger · gros bouton : sauter' : 'Flèches : bouger · Espace : sauter', 480, 2).forEach((l, i) => daTexte(ctx, l, 270, 362 + i * 24, '#9fe0ff', 2));
  if (f.t > 0.7 && Math.floor(f.t * 2) % 2 === 0) daTexte(ctx, finTactile() ? 'Touche pour combattre' : 'Espace ou clic pour combattre', 270, 448, '#ffe38a', 2);
}
function finDessinePhoto(ctx, f) {
  daR(ctx, 0, 0, 800, 500, '#2a1c14');
  for (let x = 0; x < 800; x += 80) daR(ctx, x, 0, 2, 500, '#241810');
  const a = Math.min(1, f.t * 0.8);
  ctx.save(); ctx.globalAlpha = a;
  const img = finImage('photo.jpg');
  if (img) {
    const k = Math.min(720 / img.naturalWidth, 380 / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    daCadre(ctx, Math.round(400 - w / 2) - 14, Math.round(208 - h / 2) - 14, Math.round(w) + 28, Math.round(h) + 28, '#f6f0e0', 4);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, 400 - w / 2, 208 - h / 2, w, h); ctx.imageSmoothingEnabled = false;
  } else {   // en attendant la vraie photo : le mur de polaroïds de toute la bande
    const ids = finBande();
    ids.forEach((id, i) => {
      const col = i % 7, lig = Math.floor(i / 7), cx = 64 + col * 112, cy = 108 + lig * 192, ang = (hash2(i, 9, 77) - 0.5) * 0.16;
      const vu = Math.min(1, Math.max(0, f.t * 4 - i * 0.22));
      if (vu <= 0) return;
      ctx.save(); ctx.globalAlpha = a * vu; ctx.translate(cx, cy); ctx.rotate(ang);
      daR(ctx, -50, -72, 108, 154, 'rgba(0,0,0,0.35)'); daCadre(ctx, -54, -78, 108, 154, '#f8f4ec', 2);
      const v = AM_VISAGES[id];
      if (v && v.bmp) { ctx.imageSmoothingEnabled = true; ctx.drawImage(v.bmp, -46, -70, 92, 92); ctx.imageSmoothingEnabled = false; }
      else amTuile(ctx, id, -46, -70, 92);
      const p = PERSONNAGES.find(q => q.id === id);
      p.surnom.split(/(?<=-)/).forEach((l, k, t) => daTexte(ctx, l, 0, (t.length > 1 ? 36 : 46) + k * 22, '#3a2414', 2, { contour: false }));
      ctx.restore();
    });
  }
  ctx.restore();
  if (f.t > 1) {
    ctx.save(); ctx.globalAlpha = Math.min(1, f.t - 1);
    daTexte(ctx, FIN_HISTOIRE.photo, 400, 434, '#ffe38a', 3);
    daTexte(ctx, FIN_HISTOIRE.photoSous, 400, 466, '#f6e6c4', 2);
    ctx.restore();
  }
  if (f.t > 2.2) finPetitSigne(ctx, 770, 470);
}
function finDessineFin(ctx, f) {
  finDecor(ctx, 'nuit'); daVoile(ctx, Math.min(0.7, f.t * 0.5), '10,8,26');
  finFeu(ctx, 400, 400, f.time, true, 1.4);
  for (let i = 0; i < 26; i++) { const k = (f.time * 0.12 + hash2(i, 1, 5)) % 1; finCookie(ctx, Math.round((hash2(i, 2, 5) * 800 + Math.sin(f.time + i) * 12) / 2) * 2, Math.round((k * 560 - 30) / 2) * 2, 6 + Math.floor(hash2(i, 3, 5) * 3) * 2); }
  ctx.save(); ctx.globalAlpha = Math.min(1, f.t);
  daTexte(ctx, FIN_HISTOIRE.fin, 400, 150, '#ffe38a', 10);
  daTexte(ctx, "La Z'aumunauté dez Z'Agneaux", 400, 236, '#fff6dd', 3);
  daTexte(ctx, 'Merci d\'avoir mené l\'enquête.', 400, 278, '#f6e6c4', 2);
  ctx.restore();
  if (f.t > 1.4 && Math.floor(f.t * 2) % 2 === 0) daTexte(ctx, finTactile() ? 'Touche pour continuer' : 'Espace ou clic pour continuer', 400, 470, '#ffe38a', 2);
}
function finRender(ctx, s) {
  const f = s.fin;
  daImage(ctx);
  ctx.save();
  if (f.secoue > 0) ctx.translate(Math.round((Math.random() - 0.5) * 6) * 2, Math.round((Math.random() - 0.5) * 6) * 2);
  if (f.mode === 'scene') {
    finDessineScene(ctx, f);
    if (f.decor === 'mamie') daVoile(ctx, 0.16, '150,95,40');
    if (f.sombre > 0) daVoile(ctx, 0.3, '6,4,18');
    if (f.noir > 0) daVoile(ctx, f.noir, '4,2,10');
    finDialogue(ctx, f);
    daPlanche(ctx, 8, 8, 160, 36, DA_THEMES.bois); daTexte(ctx, 'PASSER ▶▶', 88, 25, '#fff6dd', 2);
  } else if (f.mode === 'choix') finDessineChoix(ctx, f);
  else if (f.mode === 'titre') finDessineTitre(ctx, f);
  else if (f.mode === 'boss') {
    const b = f.b;
    bsDraw(b, ctx);
    bsHud(b, ctx);
    if (b.banniere && b.banniere.t > 0) daEtiquette(ctx, b.banniere.txt, 400, 78, '#ffe38a', 2, 'foire', Math.min(1, b.banniere.t));
    if (f.flashRouge > 0) daVoile(ctx, f.flashRouge * 0.3, '255,50,70');
    if (b.phase === 2 && b.fini) {
      daVoile(ctx, Math.min(0.5, f.finiT * 0.4), '255,240,200');
      daGrandTitre(ctx, 'DRIIIIING !', 150, 'foire', '#ffe38a', 1);
      bsBulleTexte(ctx, FIN_HISTOIRE.boss.nonSonnette, 600, 300);
    }
    if (b.mort) {
      daVoile(ctx, Math.min(0.72, f.t), '12,6,18');
      daGrandTitre(ctx, 'COCO EST SONNÉ !', 150, 'foire', '#ffd0c8', Math.min(1, f.t * 2));
      daCoupe(FIN_HISTOIRE.boss.defaite, 620, 2).forEach((l, i) => daTexte(ctx, l, 400, 226 + i * 26, '#fff6dd', 2));
      if (f.t > 0.8) {
        daTexte(ctx, finTactile() ? 'Touche pour recommencer la phase' : 'Espace ou clic pour recommencer la phase', 400, 312, '#ffe38a', 2);
        if (f.defaites >= 3) daEtiquette(ctx, 'Laisser la bande finir cette phase', 400, 372, '#fff6dd', 2, 'foire');
      }
    }
  } else if (f.mode === 'photo') finDessinePhoto(ctx, f);
  else finDessineFin(ctx, f);
  ctx.restore();
  if (f.flash > 0) daVoile(ctx, Math.min(0.85, f.flash), '255,250,235');
}

MINIGAMES['finale'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    daCanvas(canvas);
    amChargerVisages();
    finImage('grizonnet.png'); finImage('grizonnet-portrait.png'); finImage('photo.jpg');
    const o = zone.fin || {};
    const f = s.fin = { mode: 'scene', revoir: !!o.revoir, t: 0, time: 0, evq: [], keys: {}, saute: false, defaites: 0, secoue: 0, flash: 0, flashRouge: 0, finiT: 0, liste: [], sel: 0, phase: 0, b: null };
    s.lastT = performance.now();
    s._kd = (e) => {
      const k = e.key.toLowerCase();
      if (k.indexOf('arrow') === 0 || k === ' ' || k === 'enter') e.preventDefault();
      if (k === 'escape' || k === 'shift' || k === 'control' || k === 'alt' || k === 'meta' || k === 'tab') return;
      f.keys[k] = true;
      if (!e.repeat) f.evq.push({ t: 'k', k });
    };
    s._ku = (e) => { f.keys[e.key.toLowerCase()] = false; };
    s._bl = () => { f.keys = {}; };
    s._pd = (e) => { const p = mgPointerPos(canvas, e); f.evq.push({ t: 'd', x: p.x, y: p.y }); if (e.cancelable) e.preventDefault(); };
    window.addEventListener('keydown', s._kd);
    window.addEventListener('keyup', s._ku);
    window.addEventListener('blur', s._bl);
    canvas.addEventListener('pointerdown', s._pd);
    canvas.style.touchAction = 'none';
    s._canvas = canvas;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();   // sinon Espace re-cliquerait le dernier bouton
    const etape = FIN_ETAPES.includes(o.etape) ? o.etape : '';
    Snd.music('hub');
    if (etape.indexOf('boss') === 0) { Object.assign(f, { decor: 'nuit', suspects: true, parti: true, allume: 0, sombre: 0, noir: 0, entree: 1, transfo: 0 }); finTitreBoss(s, +etape.slice(4) - 1); }
    else if (etape === 'aveux') finAveux(s);
    else finDebut(s);
  },
  update(ctx, canvas, s) {
    const now = performance.now();
    const dt = Math.min(0.05, (now - s.lastT) / 1000);
    s.lastT = now;
    finTick(s, dt);
    if (s.over || !mgState) return;
    // sur la photo de la bande et l'écran FIN, le bouton « Quitter » mordait sur l'image : on le cache (un toucher suffit pour avancer)
    document.getElementById('mgCloseBtn').style.visibility = (s.fin.mode === 'photo' || s.fin.mode === 'fin') ? 'hidden' : 'visible';
    ctx.imageSmoothingEnabled = false;
    finRender(ctx, s);
  },
  cleanup() {
    document.getElementById('mgCloseBtn').style.visibility = 'visible';
    const s = mgState; if (!s) return;
    window.removeEventListener('keydown', s._kd); window.removeEventListener('keyup', s._ku); window.removeEventListener('blur', s._bl);
    if (s._canvas) s._canvas.removeEventListener('pointerdown', s._pd);
  }
};
