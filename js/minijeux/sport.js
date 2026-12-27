/* ============================================================
   js/minijeux/sport.js — Quête d'indice de l'École « Le Cours d'EPS » (type 'sport') : chef d'orchestre des 3 épreuves (gourdes, entrées, gymnase, écrans de fin).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LE COURS D'EPS (v21.15) — la vraie quête de l'indice « sportif » (zone de l'École), à la place du bouton « Fouiller ».
   La machine à café du gymnase a vu passer le voleur, mais elle ne parle qu'à ceux qui ont survécu au cours d'EPS. Trois épreuves TRÈS différentes,
   inspirées de gros succès mobiles :
     Épreuve 1  Le Panier — tirer en arrière et lâcher, façon « Dunk Shot / Angry Birds » (sport-panier.js)
     Épreuve 2  Le Mur d'escalade — on rebondit de prise en prise vers la cloche, façon « Doodle Jump » (sport-escalade.js)
     Épreuve 3  1, 2, 3, Soleil ! — courir tant que le prof a le dos tourné, façon « Squid Game » (sport-soleil.js)
   RÈGLES COMMUNES (même schéma que les autres quêtes) : 4 GOURDES (= 4 vies) PAR ÉPREUVE, remplies à neuf au début de chaque épreuve. Une erreur vide
   une gourde ; à zéro : défaite, et « Rejouer » reprend AU DÉBUT DE L'ÉPREUVE où l'on est tombé (zone.spReprise). Étoiles (etoiles.js) : toutes les
   gourdes vidées comptent (★★★ ≤ 1, ★★ ≤ 4). Commandes : un seul doigt (ou la souris) ; au clavier : flèches / espace. Pas de joystick.
   L'ORDRE DE CHARGEMENT des fichiers sport-*.js = l'ordre des épreuves dans SP_ACTS.
   Chaque épreuve : { num, nom, sous, tips, echec, init(a, rnd, sp), entree(a, ev, sp) (ev = { t: 'd' | 'm' | 'u', x, y }), step(a, dt, sp) -> 'hit' | 'win' | null,
   onHit(a, sp), pos(a), draw(a, ctx, sp), hud(a), drawHud(a, ctx, sp) (facultatif) }. Le doigt posé est dans sp.ptr, les touches tenues dans sp.keys.
   La logique ne touche jamais au dessin : elle se teste sans navigateur. Réutilise tnRng / tnBurst… (tenebres.js) : se charge APRÈS les Ténèbres.
   ===================================================================== */
const SP = { W: 800, H: 500, GOURDES: 4, CARTE_AUTO: 9, SOL: 450 };
const SP_ACTS = [];   // remplis par sport-panier.js, sport-escalade.js, sport-soleil.js (dans cet ordre)

// le perso du joueur (le sprite du hub) ; un bonhomme simple si le perso n'a pas d'image
function spPerso(g, id, x, pieds, h, dir, frame, bouge) {
  if (daPerso(g, id, x, pieds, h, dir, frame, bouge)) return;
  const k = h / 64, p = PERSONNAGES.find(q => q.id === id);
  daCadre(g, x - 12 * k, pieds - 38 * k, 24 * k, 38 * k, (p && p.couleur) || '#4a86b8', 4);
  daDisque(g, x, pieds - 48 * k, 14 * k, OUT); daDisque(g, x, pieds - 48 * k, 11 * k, '#f1cfae');
}

/* ---------- le décor : le gymnase de l'école ---------- */
function spPeindreGym(g) {   // en 400×250 (sol à y = 225)
  aR(g, 0, 0, 400, 225, '#e3cf9f');
  for (let y = 0, k = 0; y < 168; y += 12, k++) { aR(g, 0, y + 11, 400, 1, '#cdb883'); for (let x = (k % 2) * 14; x < 400; x += 28) aR(g, x, y, 1, 11, '#cdb883'); }
  for (let x = 46; x < 360; x += 86) {   // les grandes fenêtres hautes
    aR(g, x, 30, 48, 36, OUT); aR(g, x + 2, 32, 44, 32, '#8ec9ea'); aR(g, x + 2, 32, 44, 10, '#b9e0f5'); aR(g, x + 23, 32, 2, 32, '#f6efdc'); aR(g, x + 2, 47, 44, 2, '#f6efdc'); aR(g, x - 2, 66, 52, 3, '#a8723a');
  }
  for (const x0 of [6, 368]) {   // les espaliers de chaque côté
    aR(g, x0, 76, 4, 149, OUT); aR(g, x0 + 1, 77, 2, 148, '#c58f52'); aR(g, x0 + 22, 76, 4, 149, OUT); aR(g, x0 + 23, 77, 2, 148, '#c58f52');
    for (let y = 86; y < 218; y += 11) { aR(g, x0 + 3, y, 20, 4, OUT); aR(g, x0 + 4, y + 1, 18, 2, '#e0b070'); }
  }
  aR(g, 0, 168, 400, 57, '#4a86b8'); aR(g, 0, 168, 400, 2, OUT); aR(g, 0, 170, 400, 2, '#7fb8e6'); aR(g, 0, 221, 400, 4, '#2f5e88');   // le soubassement bleu
  for (let x = 40; x < 400; x += 40) aR(g, x, 172, 1, 49, '#3d719e');
  aR(g, 0, 225, 400, 25, '#c08a4e'); aR(g, 0, 225, 400, 2, OUT); aR(g, 0, 227, 400, 1, '#e0b070');   // le parquet et ses lignes
  for (let y = 232, k = 0; y < 250; y += 6, k++) { aR(g, 0, y, 400, 1, '#9a6a38'); for (let x = (k * 29) % 44; x < 400; x += 44) aR(g, x, y - 5, 1, 5, '#9a6a38'); }
  aR(g, 0, 236, 400, 2, '#f6efdc');
}
function spFond(ctx) { daDecor(ctx, 'gym', spPeindreGym); }

function spCarte(ctx, sp) {
  const act = SP_ACTS[sp.act];
  spFond(ctx);
  daCarte(ctx, {
    theme: 'gym', quete: 'LE COURS D\'EPS', n: SP_ACTS.length, i: sp.act, icone: 'gourde', etape: 'ÉPREUVE ' + act.num + ' / ' + SP_ACTS.length,
    nom: act.nom, sous: act.sous, tips: act.tips, t: sp.t, prompt: tnTactile() ? '▶ Touche l\'écran pour commencer' : '▶ Clique ou appuie sur une touche'
  });
}
function spBarre(ctx, sp, act) {
  daBarre(ctx, { theme: 'gym', icone: 'gourde', vies: sp.gourdes, max: SP.GOURDES, num: 'ÉPREUVE ' + act.num, nom: act.nom.toUpperCase(), droite: act.hud(sp.a) });
}

// la machine à café du gymnase : le témoin de la quête (dessinée pour l'écran de fin)
function spMachine(ctx, x, y, t) {
  daCadre(ctx, x - 62, y - 150, 124, 160, '#c8462e', 4);
  daR(ctx, x - 58, y - 146, 116, 4, '#e8705a'); daR(ctx, x - 58, y + 2, 116, 4, '#8e2f20'); daR(ctx, x + 50, y - 142, 8, 144, '#a83a26');
  daCadre(ctx, x - 46, y - 140, 92, 40, '#f6efdc', 4); daTexte(ctx, 'CAFÉ', x, y - 117, '#8e2f20', 2, { contour: false });
  for (let i = 0; i < 3; i++) { daDisque(ctx, x - 28 + i * 28, y - 84, 8, OUT); daDisque(ctx, x - 28 + i * 28, y - 84, 6, ['#ffd23f', '#6fd06a', '#7fb8e6'][i]); }
  daCadre(ctx, x - 36, y - 68, 72, 60, '#3a2a24', 4);
  daR(ctx, x - 8, y - 64, 16, 12, '#9a9aa4'); if (t < 2.4) daR(ctx, x - 2, y - 52, 4, 20, '#7a4a24');   // le bec et le café qui coule
  daCadre(ctx, x - 16, y - 36, 30, 26, '#f6efdc', 4); daCadre(ctx, x + 12, y - 30, 14, 14, '#f6efdc', 4); daR(ctx, x - 10, y - 32, 18, 6, '#7a4a24');
  for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; daR(ctx, x - 10 + i * 8 + Math.round(Math.sin(k * 9 + i) * 2) * 2, y - 40 - Math.round(k * 12) * 2, 4, 6, 'rgba(255,255,255,' + (0.7 * (1 - k)).toFixed(2) + ')'); }
}

/* ---------- le jeu (interface attendue par noyau.js) ---------- */
function spDebutActe(s) {
  const sp = s.sp, act = SP_ACTS[sp.act];
  sp.a = { banner: null }; sp.parts.length = 0; sp.evq.length = 0;
  sp.gourdes = SP.GOURDES;   // quatre gourdes pleines au début de chaque épreuve (sp.lost, lui, garde le compte pour les étoiles)
  act.init(sp.a, tnRng((Math.random() * 1e9) | 0), sp);
  sp.phase = 'play'; sp.t = 0; sp.flash = 0;
  Snd.play('sifflet');
}
function spErreur(s) {
  const sp = s.sp, act = SP_ACTS[sp.act], p = act.pos(sp.a);
  sp.gourdes--; sp.lost++;
  Snd.play('crash');
  sp.flash = 1; sp.shake = 0.6;
  tnBurst(sp, p.x, p.y, 22, '#9fd8ff', 220, 0.8, 2);
  tnBurst(sp, p.x, p.y, 10, '#ff5a6e', 160, 0.6, 2);
  if (sp.gourdes <= 0) { sp.phase = 'dead'; sp.t = 0; Snd.play('fail'); return; }
  act.onHit(sp.a, sp);
}
function spTick(s, dt) {   // toute la logique d'un pas de temps (sans dessin : testable)
  const sp = s.sp;
  sp.t += dt; sp.time += dt;
  sp.flash = Math.max(0, sp.flash - dt * 2.2); sp.shake = Math.max(0, sp.shake - dt * 3);
  tnPartsStep(sp, dt);
  const act = SP_ACTS[sp.act];
  if (sp.a && sp.a.banner) sp.a.banner.t -= dt;
  switch (sp.phase) {
    case 'card':
      sp.evq.length = 0;
      if (sp.t > SP.CARTE_AUTO || (sp.confirm && sp.t > 0.5)) spDebutActe(s);
      break;
    case 'play': {
      for (const ev of sp.evq) act.entree(sp.a, ev, sp);
      sp.evq.length = 0;
      const ev = act.step(sp.a, dt, sp);
      if (ev === 'hit') spErreur(s);
      else if (ev === 'win') { sp.phase = 'clear'; sp.t = 0; Snd.play('unlock'); const p = act.pos(sp.a); tnBurst(sp, p.x, p.y, 46, '#ffe27a', 300, 1.2, 2); tnBurst(sp, p.x, p.y, 28, '#9fd8ff', 220, 1.4, 2); }
      break;
    }
    case 'clear':
      sp.evq.length = 0;
      if (sp.t > 2.1) {
        if (sp.act + 1 < SP_ACTS.length) { sp.act++; sp.phase = 'card'; sp.t = 0; sp.confirm = false; }
        else { sp.phase = 'final'; sp.t = 0; }
      }
      break;
    case 'dead':
      if (sp.t > 1.7) {
        const z = s.zone;
        z.spReprise = sp.act; z.spPerdues = (z.spPerdues || 0) + sp.lost;   // sp.lost compte aussi la dernière gourde, et celles des épreuves déjà passées
        sp.phase = 'fini';
        mgFail(z, 'Ta dernière gourde est vide... ' + act.echec.msg + ' (épreuve ' + act.num + ' : ' + act.nom + '). Pas de panique : tu la reprendras au début, avec quatre gourdes bien pleines. 💧');
      }
      break;
    case 'final':
      if (sp.t > 3.6) {
        const z = s.zone;
        s.spLost = (z.spPerdues || 0) + sp.lost;
        z.spPerdues = 0; z.spReprise = 0;
        sp.phase = 'fini';
        mgSuccess(z);
      }
      break;
  }
  sp.confirm = false;
}
function spRender(ctx, canvas, s) {
  const sp = s.sp, W = SP.W, H = SP.H;
  daImage(ctx);
  if (sp.phase === 'card') { spCarte(ctx, sp); return; }
  const act = SP_ACTS[sp.act];
  ctx.save();
  const sh = sp.shake * 6;
  ctx.translate(Math.round((Math.random() - 0.5) * sh / 2) * 2, Math.round((Math.random() - 0.5) * sh / 2) * 2);
  act.draw(sp.a, ctx, sp);
  tnPartsDraw(sp, ctx);
  ctx.restore();
  if (sp.flash > 0) { ctx.fillStyle = 'rgba(255,60,70,' + (sp.flash * 0.28).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  spBarre(ctx, sp, act);
  if (act.drawHud) act.drawHud(sp.a, ctx, sp);
  const ba = sp.a && sp.a.banner;
  if (ba && ba.t > 0 && sp.phase === 'play') daEtiquette(ctx, ba.text, W / 2, ba.y || 120, ba.col || '#ffe38a', 2, 'gym', Math.min(1, ba.t * 2));
  if (sp.phase === 'dead') {
    daVoile(ctx, Math.min(0.8, sp.t * 0.7));
    daGrandTitre(ctx, act.echec.titre, H / 2, 'gym', '#ffd0c8', Math.min(1, sp.t * 2));
  } else if (sp.phase === 'clear') {
    daGrandTitre(ctx, 'ÉPREUVE ' + act.num + ' RÉUSSIE', H / 2, 'gym', '#ffe9a0', Math.min(1, sp.t * 3) * Math.min(1, (2.1 - sp.t) * 3));
  } else if (sp.phase === 'final') {
    const sortie = Math.min(1, Math.max(0, (3.6 - sp.t) * 2.5));
    daVoile(ctx, Math.min(0.92, Math.min(0.6, sp.t * 0.6) + (1 - sortie) * 0.5));
    const a = Math.min(1, sp.t * 1.6) * sortie;
    daGrandTitre(ctx, 'LE COURS D\'EPS EST FINI !', 88, 'gym', '#fff6dd', a);
    ctx.save(); ctx.globalAlpha = a;
    spMachine(ctx, W / 2 + 70, 362, sp.t);
    spPerso(ctx, state.persoActif, W / 2 - 80, 372, 128, 'right', 0, false);
    daTexte(ctx, 'La machine à café du gymnase a quelque chose à raconter…', W / 2, 420, '#ffe6c4', 2);
    ctx.restore();
  }
}

MINIGAMES['sport'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    daCanvas(canvas);
    const sp = s.sp = {
      phase: 'card', act: Math.min(zone.spReprise || 0, SP_ACTS.length - 1), gourdes: SP.GOURDES, lost: 0,
      t: 0, time: 0, a: null, evq: [], ptr: { down: false, x: 0, y: 0 }, keys: {}, parts: [], flash: 0, shake: 0, confirm: false
    };
    s.lastT = performance.now();
    s.spLost = 0;
    s._kd = (e) => {
      const k = e.key.toLowerCase();
      if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault();
      if (k === 'shift' || k === 'control' || k === 'alt' || k === 'meta') return;
      sp.keys[k] = true;
      if (!e.repeat) sp.confirm = true;
    };
    s._ku = (e) => { sp.keys[e.key.toLowerCase()] = false; };
    s._bl = () => { sp.keys = {}; sp.ptr.down = false; };
    const ev = (t, e) => { const p = mgPointerPos(canvas, e); sp.ptr.x = p.x; sp.ptr.y = p.y; sp.evq.push({ t, x: p.x, y: p.y }); };
    s._pd = (e) => {
      sp.confirm = true; sp.ptr.down = true; ev('d', e);
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (e.cancelable) e.preventDefault();
    };
    s._pm = (e) => { ev('m', e); if (e.cancelable) e.preventDefault(); };
    s._pu = (e) => { sp.ptr.down = false; ev('u', e); };
    s._pc = () => { sp.ptr.down = false; sp.evq.push({ t: 'x', x: 0, y: 0 }); };   // geste annulé par le système : on ne tire pas
    window.addEventListener('keydown', s._kd);
    window.addEventListener('keyup', s._ku);
    window.addEventListener('blur', s._bl);
    canvas.addEventListener('pointerdown', s._pd);
    canvas.addEventListener('pointermove', s._pm);
    canvas.addEventListener('pointerup', s._pu);
    canvas.addEventListener('pointercancel', s._pc);
    canvas.style.touchAction = 'none';
    s._canvas = canvas;
  },
  update(ctx, canvas, s) {
    const now = performance.now();
    const dt = Math.min(0.05, (now - s.lastT) / 1000);
    s.lastT = now;
    spTick(s, dt);
    if (s.over) return;
    ctx.imageSmoothingEnabled = false;
    spRender(ctx, canvas, s);
  },
  cleanup() {
    const s = mgState; if (!s) return;
    window.removeEventListener('keydown', s._kd); window.removeEventListener('keyup', s._ku); window.removeEventListener('blur', s._bl);
    if (s._canvas) {
      s._canvas.removeEventListener('pointerdown', s._pd); s._canvas.removeEventListener('pointermove', s._pm);
      s._canvas.removeEventListener('pointerup', s._pu); s._canvas.removeEventListener('pointercancel', s._pc);
    }
  }
};
