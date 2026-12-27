/* ============================================================
   js/minijeux/amis.js — Quête d'indice des Amis « Le Canapé de la bande » (type 'amis') : chef d'orchestre des 3 épreuves (coussins, entrées souris/doigt/espace, effets, barre du haut).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LE CANAPÉ DE LA BANDE (v21.5) — la vraie quête de l'indice « adulte » (zone des Amis), à la place du bouton « Fouiller ».
   Le reçu du garage est coincé tout au fond du vieux canapé du salon, sous des piles de coussins, de valises et de potes. Pour l'atteindre il faut
   faire de la place : trois épreuves TRÈS différentes, où les pièces et les étages portent les vraies PHOTOS des potes (assets/portraits).
     Épreuve 1  Le grand rangement — puzzle de blocs façon Block Blast : glisser des pièces sur une grille 8×8 encombrée de valises (amis-canape.js)
     Épreuve 2  La photo de groupe — remplir EXACTEMENT un cadre avec toutes les pièces, avant la fin du temps (amis-puzzle.js)
     Épreuve 3  La pyramide de la bande — jeu de timing : lâcher des étages de potes qui glissent, pile les uns sur les autres (amis-pyramide.js)
   (v21.7 : l'ancienne épreuve 1 « Tous sur le canapé » a été retirée, trop proche de l'ancienne 3 ; la pyramide est nouvelle.)
   RÈGLES COMMUNES : 4 coussins (= 4 vies) PAR ÉPREUVE, remis à neuf au début de chaque épreuve. Plus de place pour poser une pièce (épreuve 1), temps
   écoulé (épreuve 2) ou étage complètement raté (épreuve 3) : un coussin se dégonfle et l'épreuve continue. À zéro : défaite, et « Rejouer » reprend
   AU DÉBUT DE L'ÉPREUVE où l'on est tombé (zone.amReprise). Étoiles (etoiles.js) : tous les coussins perdus comptent (★★★ ≤ 1, ★★ ≤ 4).
   Commandes : souris ou doigt (glisser-déposer pour 1 et 2, simple toucher pour 3, espace aussi). Aucun joystick.
   Chaque épreuve est un objet rangé dans AM_ACTS (l'ORDRE DE CHARGEMENT des fichiers amis-*.js = l'ordre des épreuves) :
   { num, nom, sous, tips, init(a, rnd, am), entree(a, ev, am) (ev = { t: 'd' | 'm' | 'u', x, y }), step(a, dt, am) -> 'hit' | 'win' | null, onHit(a, am), pos(a),
   draw(a, ctx, am), hud(a), drawHud(a, ctx, am) (facultatif) }. La logique ne touche jamais au dessin : elle se teste sans navigateur. Outils partagés
   (tnRng, tnTexte, tnBurst…) : tenebres.js ; ecMelange : ecole.js.
   ===================================================================== */

// Le fond de toutes les épreuves : le salon de la bande (le même esprit que la maison des Amis dans le hub : mur turquoise, fanions, parquet).
function amPeindreSalon(g) {
  // le papier peint à rayures et petites fleurs
  for (let x = 0; x < 400; x += 24) { aR(g, x, 0, 24, 214, '#4f8b84'); aR(g, x + 12, 0, 12, 214, '#57958d'); }
  for (let y = 40, k = 0; y < 196; y += 26, k++) for (let x = (k % 2) * 12 + 4; x < 400; x += 24) { aP(g, x, y - 1, '#8cc0b4'); aR(g, x - 1, y, 3, 1, '#8cc0b4'); aP(g, x, y + 1, '#8cc0b4'); aP(g, x, y, '#ffe0a0'); }
  // la guirlande de fanions
  const cols = ['#e86a5a', '#ffd23f', '#f3efe2', '#6fb3e0', '#e88ab0'];
  for (let i = 0; i < 4; i++) {
    const x0 = i * 100;
    for (let x = 0; x <= 100; x++) aP(g, x0 + x, 23 + Math.round(Math.sin(x / 100 * Math.PI) * 6), OUT);
    for (let k = 0; k < 8; k++) {
      const x = x0 + 4 + k * 12, y = 24 + Math.round(Math.sin((x - x0 + 4) / 100 * Math.PI) * 6), c = cols[(k + i * 3) % cols.length];
      for (let j = 0; j < 9; j++) { const w = 9 - j; aR(g, x + Math.floor(j / 2) - 1, y + j, w + 2 - (j % 2), 1, OUT); aR(g, x + Math.floor(j / 2), y + j, Math.max(1, w - (j % 2)), 1, c); }
    }
  }
  // une fenêtre à rideaux, un cadre et une lampe sur les côtés (le milieu est pris par les jeux)
  aR(g, 26, 62, 52, 60, OUT); aR(g, 27, 63, 50, 58, '#c58f52'); aR(g, 31, 67, 42, 50, '#9fd4f0'); aR(g, 31, 101, 42, 16, '#7fc46a'); aDisc(g, 62, 79, 5, '#fff0a8'); aR(g, 51, 67, 2, 50, '#c58f52'); aR(g, 31, 90, 42, 2, '#c58f52');
  for (const [x, s] of [[18, 1], [86, -1]]) { for (let j = 0; j < 66; j++) { const w = 13 - (j > 34 && j < 44 ? 5 : 0); aR(g, s > 0 ? x : x - w, 58 + j, w, 1, j % 2 ? '#e86a5a' : '#d85a4c'); } }
  aR(g, 14, 56, 78, 3, OUT);
  aR(g, 318, 74, 56, 40, OUT); aR(g, 319, 75, 54, 38, '#d39b55'); aR(g, 323, 79, 46, 30, '#bfe3f0'); aEll(g, 346, 109, 22, 8, '#6fae5a'); aDisc(g, 336, 93, 5, '#f1cfae'); aR(g, 332, 99, 9, 9, '#e86a5a'); aDisc(g, 355, 91, 5, '#f1cfae'); aR(g, 351, 97, 9, 11, '#3f74b8');
  // le lambris et le parquet
  aR(g, 0, 196, 400, 20, OUT); aR(g, 0, 197, 400, 18, '#9a6a38'); aR(g, 0, 197, 400, 2, '#c58f52');
  for (let x = 6; x < 400; x += 26) { aR(g, x, 202, 20, 10, '#7a5030'); aR(g, x + 1, 203, 18, 8, '#8a5c34'); aR(g, x + 1, 203, 18, 1, '#b07c46'); }
  aR(g, 0, 215, 400, 35, '#b98550'); aR(g, 0, 215, 400, 1, OUT); aR(g, 0, 216, 400, 1, '#d8a466');
  for (let y = 224, k = 0; y < 250; y += 9, k++) { aR(g, 0, y, 400, 1, '#8f6238'); for (let x = (k * 37) % 60; x < 400; x += 60) aR(g, x, y - 8, 1, 8, '#8f6238'); }
  // la lampe sur pied et la plante
  aR(g, 372, 148, 2, 66, OUT); for (let j = 0; j < 18; j++) aR(g, 364 - Math.floor(j / 2), 130 + j, 18 + j, 1, j === 0 || j === 17 ? OUT : '#ffd98a'); aEll(g, 373, 214, 9, 2, OUT);
  aR(g, 14, 196, 18, 20, OUT); aR(g, 15, 197, 16, 18, '#b5553a'); aDisc(g, 23, 188, 11, OUT); aDisc(g, 23, 188, 10, '#4e9a48'); aDisc(g, 19, 184, 5, '#6fbe60');
  // le tapis
  aEll(g, 200, 238, 150, 10, OUT); aEll(g, 200, 238, 148, 9, '#a8435a'); aEll(g, 200, 238, 132, 6, '#c65d72'); aEll(g, 200, 238, 110, 4, '#a8435a');
}
function amFond(ctx) { daDecor(ctx, 'salon', amPeindreSalon); }
function amCarte(ctx, am) {
  const act = AM_ACTS[am.act];
  amFond(ctx);
  daCarte(ctx, {
    theme: 'bois', quete: 'LE CANAPÉ DE LA BANDE', n: AM_ACTS.length, i: am.act, icone: 'coussin', etape: 'ÉPREUVE ' + act.num + ' / ' + AM_ACTS.length,
    nom: act.nom, sous: act.sous, tips: act.tips, tetes: amPotes(), t: am.t, prompt: tnTactile() ? '▶ Touche l\'écran pour commencer' : '▶ Clique ou appuie sur une touche'
  });
}
function amBarre(ctx, am, act) {
  daBarre(ctx, { theme: 'bois', icone: 'coussin', vies: am.coussins, max: AM.COUSSINS, num: 'ÉPREUVE ' + act.num, nom: act.nom.toUpperCase(), droite: act.hud(am.a) });
}

/* ---------- le jeu (interface attendue par noyau.js) ---------- */
function amDebutActe(s) {
  const am = s.am, act = AM_ACTS[am.act];
  am.a = { banner: null }; am.parts.length = 0; am.evq.length = 0;
  am.coussins = AM.COUSSINS;   // quatre coussins neufs au début de chaque épreuve (am.lost, lui, garde le compte pour les étoiles)
  act.init(am.a, tnRng((Math.random() * 1e9) | 0), am);
  am.phase = 'play'; am.t = 0; am.flash = 0;
  Snd.play('go');
}
function amErreur(s) {
  const am = s.am, act = AM_ACTS[am.act], p = act.pos(am.a);
  am.coussins--; am.lost++;
  Snd.play('crash');
  am.flash = 1; am.shake = 0.6;
  tnBurst(am, p.x, p.y, 22, '#ffb3cd', 220, 0.8, 2);
  tnBurst(am, p.x, p.y, 10, '#ff5a6e', 160, 0.6, 2);
  if (am.coussins <= 0) { am.phase = 'dead'; am.t = 0; Snd.play('fail'); return; }
  act.onHit(am.a, am);
}
function amTick(s, dt) {   // toute la logique d'un pas de temps (sans dessin : testable)
  const am = s.am;
  am.t += dt; am.time += dt;
  am.flash = Math.max(0, am.flash - dt * 2.2); am.shake = Math.max(0, am.shake - dt * 3);
  tnPartsStep(am, dt);
  const act = AM_ACTS[am.act];
  if (am.a && am.a.banner) am.a.banner.t -= dt;
  switch (am.phase) {
    case 'card':
      am.evq.length = 0;
      if (am.t > AM.CARTE_AUTO || (am.confirm && am.t > 0.5)) amDebutActe(s);
      break;
    case 'play': {
      for (const ev of am.evq) act.entree(am.a, ev, am);
      am.evq.length = 0;
      const ev = act.step(am.a, dt, am);
      if (ev === 'hit') amErreur(s);
      else if (ev === 'win') { am.phase = 'clear'; am.t = 0; Snd.play('unlock'); const p = act.pos(am.a); tnBurst(am, p.x, p.y, 46, '#ffe27a', 300, 1.2, 2); tnBurst(am, p.x, p.y, 28, '#ffb3cd', 220, 1.4, 2); }
      break;
    }
    case 'clear':
      am.evq.length = 0;
      if (am.t > 2.1) {
        if (am.act + 1 < AM_ACTS.length) { am.act++; am.phase = 'card'; am.t = 0; am.confirm = false; }
        else { am.phase = 'final'; am.t = 0; }
      }
      break;
    case 'dead':
      if (am.t > 1.7) {
        const z = s.zone;
        z.amReprise = am.act; z.amPerdus = (z.amPerdus || 0) + am.lost;   // am.lost compte aussi le dernier coussin, et ceux des épreuves déjà passées
        am.phase = 'fini';
        mgFail(z, 'Ton dernier coussin est aplati... ' + (act.echec ? act.echec.msg : 'Le canapé est trop encombré') + ' (épreuve ' + act.num + ' : ' + act.nom + '). Pas de panique : tu la reprendras au début, avec quatre coussins tout neufs. 🛋️');
      }
      break;
    case 'final':
      if (am.t > 3.4) {
        const z = s.zone;
        s.amLost = (z.amPerdus || 0) + am.lost;
        z.amPerdus = 0; z.amReprise = 0;
        am.phase = 'fini';
        mgSuccess(z);
      }
      break;
  }
  am.confirm = false;
}
function amRender(ctx, canvas, s) {
  const am = s.am, W = AM.W, H = AM.H;
  daImage(ctx);
  if (am.phase === 'card') { amCarte(ctx, am); return; }
  const act = AM_ACTS[am.act];
  ctx.save();
  const sh = am.shake * 6;
  ctx.translate(Math.round((Math.random() - 0.5) * sh / 2) * 2, Math.round((Math.random() - 0.5) * sh / 2) * 2);
  act.draw(am.a, ctx, am);
  tnPartsDraw(am, ctx);
  ctx.restore();
  if (am.flash > 0) { ctx.fillStyle = 'rgba(255,60,90,' + (am.flash * 0.28).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  amBarre(ctx, am, act);
  if (act.drawHud) act.drawHud(am.a, ctx, am);
  const ba = am.a && am.a.banner;
  if (ba && ba.t > 0 && am.phase === 'play') daEtiquette(ctx, ba.text, ba.x || W / 2, ba.y || 250 - (1 - Math.min(1, ba.t)) * 20, ba.col || '#ffe38a', 2, 'bois', Math.min(1, ba.t * 2));
  if (am.phase === 'dead') {
    daVoile(ctx, Math.min(0.8, am.t * 0.7));
    daGrandTitre(ctx, act.echec ? act.echec.titre : 'PLUS DE PLACE SUR LE CANAPÉ…', H / 2, 'bois', '#ffd0dc', Math.min(1, am.t * 2));
  } else if (am.phase === 'clear') {
    daGrandTitre(ctx, 'ÉPREUVE ' + act.num + ' RÉUSSIE', H / 2, 'bois', '#ffe9a0', Math.min(1, am.t * 3) * Math.min(1, (2.1 - am.t) * 3));
  } else if (am.phase === 'final') {
    const sortie = Math.min(1, Math.max(0, (3.4 - am.t) * 2.5));
    daVoile(ctx, Math.min(0.92, Math.min(0.6, am.t * 0.6) + (1 - sortie) * 0.5));
    const a = Math.min(1, am.t * 1.6) * sortie;
    daGrandTitre(ctx, 'TOUTE LA BANDE EST SUR LE CANAPÉ !', H / 2 - 100, 'bois', '#fff6dd', a);
    ctx.save(); ctx.globalAlpha = a;
    const ids = amPotes(), n = Math.min(ids.length, 15);
    for (let i = 0; i < n; i++) amTuile(ctx, ids[i], W / 2 - n * 24 + i * 48 + 6, Math.round((H / 2 - 30 - Math.abs(Math.sin(am.time * 5 + i)) * 8) / 2) * 2, 36);
    daTexte(ctx, 'Tout au fond, sous les coussins : un papier plié…', W / 2, H / 2 + 60, '#ffe6c4', 2);
    ctx.restore();
  }
}

MINIGAMES['amis'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    amChargerVisages();
    daCanvas(canvas);
    const am = s.am = {
      phase: 'card', act: Math.min(zone.amReprise || 0, AM_ACTS.length - 1), coussins: AM.COUSSINS, lost: 0,
      t: 0, time: 0, a: null, evq: [], parts: [], flash: 0, shake: 0, confirm: false
    };
    s.lastT = performance.now();
    s.amLost = 0;
    s._kd = (e) => {
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta' || e.repeat) return;
      am.confirm = true;
      if (e.key === ' ' || e.key === 'Enter') { am.evq.push({ t: 'd', x: -999, y: -999 }); if (e.cancelable) e.preventDefault(); }   // espace = « toucher » (la pyramide ; hors de tout, donc sans effet sur les épreuves à glisser)
    };
    s._pd = (e) => {
      am.confirm = true;
      const p = mgPointerPos(canvas, e); am.evq.push({ t: 'd', x: p.x, y: p.y });
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (e.cancelable) e.preventDefault();
    };
    s._pm = (e) => { const p = mgPointerPos(canvas, e); am.evq.push({ t: 'm', x: p.x, y: p.y }); if (e.cancelable) e.preventDefault(); };
    s._pu = (e) => { const p = mgPointerPos(canvas, e); am.evq.push({ t: 'u', x: p.x, y: p.y }); };
    window.addEventListener('keydown', s._kd);
    canvas.addEventListener('pointerdown', s._pd);
    canvas.addEventListener('pointermove', s._pm);
    canvas.addEventListener('pointerup', s._pu);
    canvas.addEventListener('pointercancel', s._pu);
    canvas.style.touchAction = 'none';
    s._canvas = canvas;
  },
  update(ctx, canvas, s) {
    const now = performance.now();
    const dt = Math.min(0.05, (now - s.lastT) / 1000);
    s.lastT = now;
    amTick(s, dt);
    if (s.over) return;
    ctx.imageSmoothingEnabled = false;
    amRender(ctx, canvas, s);
  },
  cleanup() {
    const s = mgState; if (!s) return;
    window.removeEventListener('keydown', s._kd);
    if (s._canvas) {
      s._canvas.removeEventListener('pointerdown', s._pd); s._canvas.removeEventListener('pointermove', s._pm);
      s._canvas.removeEventListener('pointerup', s._pu); s._canvas.removeEventListener('pointercancel', s._pu);
    }
  }
};
