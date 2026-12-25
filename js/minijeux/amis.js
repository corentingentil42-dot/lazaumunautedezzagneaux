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

// Le fond de toutes les épreuves : le papier peint du salon, une plinthe et un bout de tapis.
function amFond(ctx) {
  const W = AM.W, H = AM.H;
  ctx.fillStyle = '#5c3b5e'; ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 40) { ctx.fillStyle = (x / 40) % 2 ? '#6a4570' : '#5c3b5e'; ctx.fillRect(x, 0, 40, H - 40); }
  for (let i = 0; i < 24; i++) { ctx.fillStyle = 'rgba(255,230,180,0.06)'; ctx.fillRect(20 + tnHash(i, 1) * (W - 40), 40 + tnHash(i, 2) * (H - 120), 6, 6); }
  ctx.fillStyle = '#3d2640'; ctx.fillRect(0, H - 40, W, 40);                                  // plinthe / sol
  ctx.fillStyle = '#7a4b2d'; ctx.fillRect(0, H - 40, W, 6);
  ctx.fillStyle = 'rgba(255,214,120,0.09)'; ctx.beginPath(); ctx.ellipse(W / 2, H - 14, 330, 20, 0, 0, 6.2832); ctx.fill();   // le tapis
}
function amCarte(ctx, am) {
  const W = AM.W, H = AM.H, act = AM_ACTS[am.act], t = am.t, a = Math.min(1, t / 0.55);
  amFond(ctx);
  ctx.fillStyle = 'rgba(14,6,20,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px sans-serif'; tnTexte(ctx, 'LE CANAPÉ DE LA BANDE', W / 2, 30, '#ffd1e1', '#1b0f22');
  for (let i = 0; i < AM_ACTS.length; i++) { ctx.globalAlpha = a * (i <= am.act ? 1 : 0.3); amCoussin(ctx, W / 2 + (i - 1) * 46, 62, true); }
  ctx.globalAlpha = a;
  ctx.font = 'bold 26px sans-serif'; tnTexte(ctx, 'ÉPREUVE ' + act.num + ' / ' + AM_ACTS.length, W / 2, 98, '#ffe38a', '#1b0f22');
  ctx.font = 'bold 52px sans-serif'; ctx.shadowColor = '#ffd1e1'; ctx.shadowBlur = 14;
  tnTexte(ctx, act.nom, W / 2, 146, '#fff6e4', '#1b0f22'); ctx.shadowBlur = 0;
  ctx.font = 'italic 23px sans-serif'; tnTexte(ctx, act.sous, W / 2, 190, '#f3d6ff', '#1b0f22');
  ctx.font = '21px sans-serif';
  let y = 230;   // v21.13 : en-tête remonté, sinon la rangée de têtes passait sur le texte
  for (const tip of act.tips) { for (const l of tnWrap(ctx, tip, 660)) { tnTexte(ctx, l, W / 2, y, '#fff6dd', '#1b0f22'); y += 28; } y += 8; }
  const ids = amPotes();   // une rangée de têtes en bas : la bande
  for (let i = 0, n = Math.min(ids.length, 15); i < n; i++) amTuile(ctx, ids[i], W / 2 - n * 24 + i * 48 + 6, 414, 36, 0.85);
  if (t > 0.6 && Math.floor(t * 2) % 2 === 0) { ctx.font = 'bold 20px sans-serif'; tnTexte(ctx, tnTactile() ? '▶  Touche l\'écran pour commencer' : '▶  Clique ou appuie sur une touche pour commencer', W / 2, 470, '#ffe38a', '#1b0f22'); }
  ctx.restore();
}
function amBarre(ctx, am, act) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,6,20,0.82)'; ctx.fillRect(0, 0, AM.W, 38);
  for (let i = 0; i < AM.COUSSINS; i++) amCoussin(ctx, 30 + i * 40, 20, i < am.coussins);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#f3d6ff'; ctx.fillText('ÉPREUVE ' + act.num + ' · ' + act.nom.toUpperCase(), AM.W / 2 - 40, 20);
  ctx.textAlign = 'right'; ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#ffe9a0';
  ctx.fillText(act.hud(am.a), AM.W - 52, 20);   // marge à droite : sur téléphone le bouton « Quitter » mord un peu sur le canevas
  ctx.restore();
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
  if (am.phase === 'card') { amCarte(ctx, am); return; }
  const act = AM_ACTS[am.act];
  ctx.save();
  const sh = am.shake * 6;
  ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  act.draw(am.a, ctx, am);
  tnPartsDraw(am, ctx);
  ctx.restore();
  if (am.flash > 0) { ctx.fillStyle = 'rgba(255,60,90,' + (am.flash * 0.28).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  amBarre(ctx, am, act);
  if (act.drawHud) act.drawHud(am.a, ctx, am);
  const ba = am.a && am.a.banner;
  if (ba && ba.t > 0 && am.phase === 'play') {
    ctx.save(); ctx.globalAlpha = Math.min(1, ba.t * 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 30px sans-serif';
    tnTexte(ctx, ba.text, ba.x || W / 2, ba.y || 250 - (1 - Math.min(1, ba.t)) * 20, ba.col || '#ffe38a', '#1b0f22'); ctx.restore();
  }
  if (am.phase === 'clear' || am.phase === 'final' || am.phase === 'dead') {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (am.phase === 'dead') {
      ctx.fillStyle = 'rgba(14,6,20,' + Math.min(0.85, am.t * 0.7).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, am.t * 2); ctx.font = 'bold 40px sans-serif'; tnTexte(ctx, act.echec ? act.echec.titre : 'PLUS DE PLACE SUR LE CANAPÉ…', W / 2, H / 2, '#ffb3cd', '#1b0f22');
    } else if (am.phase === 'clear') {
      ctx.globalAlpha = Math.min(1, am.t * 3) * Math.min(1, (2.1 - am.t) * 3); ctx.font = 'bold 54px sans-serif'; ctx.shadowColor = '#ffd1e1'; ctx.shadowBlur = 20;
      tnTexte(ctx, 'ÉPREUVE ' + act.num + ' RÉUSSIE', W / 2, H / 2 - 8, '#ffe9a0', '#1b0f22'); ctx.shadowBlur = 0;
    } else {
      const sortie = Math.min(1, Math.max(0, (3.4 - am.t) * 2.5));
      ctx.fillStyle = 'rgba(14,6,20,' + Math.min(0.92, Math.min(0.6, am.t * 0.6) + (1 - sortie) * 0.5).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, am.t * 1.6) * sortie;
      ctx.font = 'bold 40px sans-serif'; tnTexte(ctx, 'TOUTE LA BANDE EST SUR LE CANAPÉ !', W / 2, H / 2 - 80, '#fff6e4', '#1b0f22');
      const ids = amPotes(), n = Math.min(ids.length, 15);
      for (let i = 0; i < n; i++) amTuile(ctx, ids[i], W / 2 - n * 24 + i * 48 + 6, H / 2 - 30 - Math.abs(Math.sin(am.time * 5 + i)) * 8, 36);
      ctx.font = 'italic 24px sans-serif'; tnTexte(ctx, 'Tout au fond, sous les coussins : un papier plié…', W / 2, H / 2 + 60, '#f3d6ff', '#1b0f22');
    }
    ctx.restore();
  }
}

MINIGAMES['amis'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    amChargerVisages();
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
