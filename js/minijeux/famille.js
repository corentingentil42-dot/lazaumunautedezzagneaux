/* ============================================================
   js/minijeux/famille.js — Quête d'indice de la Famille « La Maison de Mamie » (type 'famille') : chef d'orchestre des 3 épreuves (pelotes de laine, entrées souris/doigt, effets, barre du haut).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LA MAISON DE MAMIE (v21.8) — la vraie quête de l'indice « cheveux_longs » (zone de la Famille), à la place du bouton « Fouiller ».
   L'album du repas de famille est rangé quelque part dans la vieille maison de Mamie, et chaque pièce a son casse-tête. Trois épreuves TRÈS différentes
   (inspirées de gros succès du Play Store), où les étiquettes, les voitures et les nœuds portent les vraies PHOTOS des potes (amis-outils.js) :
     Épreuve 1  La cave : les bocaux — tri façon « Water Sort » : verser les rangées de photos d'un bocal à l'autre, un seul pote par bocal (famille-bocaux.js)
     Épreuve 2  Le garage de Papy — voitures qui bloquent, façon « Rush Hour / Unblock Me » : glisser les voitures pour libérer la sortie (famille-garage.js)
     Épreuve 3  Le grenier emmêlé — façon « Tangle Master » : déplacer les photos pour qu'aucun fil ne se croise (famille-grenier.js)
   RÈGLES COMMUNES (même schéma que les Amis / l'École) : 4 PELOTES de laine (= 4 vies) PAR ÉPREUVE, remises à neuf au début de chaque épreuve.
   Trop de coups (1 et 2) ou chrono écoulé (3) : une pelote se défait et on repart d'un nouveau casse-tête du même niveau. À zéro : défaite, et « Rejouer »
   reprend AU DÉBUT DE L'ÉPREUVE où l'on est tombé (zone.fmReprise). Étoiles (etoiles.js) : toutes les pelotes perdues comptent (★★★ ≤ 1, ★★ ≤ 4).
   Commandes : souris ou doigt (touchers et glisser), pas de joystick. L'ORDRE DE CHARGEMENT des fichiers famille-*.js = l'ordre des épreuves dans FM_ACTS.
   Chaque épreuve : { num, nom, sous, tips, echec, init(a, rnd, fm), entree(a, ev, fm) (ev = { t: 'd' | 'm' | 'u', x, y }), step(a, dt, fm) -> 'hit' | 'win' | null, onHit(a, fm),
   pos(a), draw(a, ctx, fm), hud(a), drawHud(a, ctx, fm) (facultatif) }. La logique ne touche jamais au dessin : elle se teste sans navigateur.
   Réutilise amTuile / amPotes / amChargerVisages (amis-outils.js) et tnRng / tnTexte / tnBurst… (tenebres.js), ecMelange (ecole.js) : se charge APRÈS les Amis.
   ===================================================================== */
const FM = { W: 800, H: 500, PELOTES: 4, CARTE_AUTO: 9 };
const FM_ACTS = [];   // remplis par famille-bocaux.js, famille-garage.js, famille-grenier.js (dans cet ordre)

function fmPelote(ctx, x, y, plein) {   // une pelote de laine du HUD (pleine = rouge, perdue = grise et défaite)
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#1b1320'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 6.2832); ctx.fill();
  ctx.fillStyle = plein ? '#e0556b' : '#5a5a66'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = plein ? '#ffb3bf' : '#7c7c88'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(-2, -1, 8, 0.4, 2.6); ctx.stroke(); ctx.beginPath(); ctx.arc(2, 1, 8, 3.5, 5.7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-9, 4); ctx.lineTo(9, -4); ctx.stroke();
  if (!plein) { ctx.strokeStyle = '#5a5a66'; ctx.beginPath(); ctx.moveTo(10, 8); ctx.quadraticCurveTo(20, 14, 16, 22); ctx.stroke(); }   // le fil qui pend
  ctx.restore();
}

// Le fond de toutes les épreuves : le papier peint du salon, une plinthe et un bout de tapis.
function fmFond(ctx) {   // le fond par défaut : le salon de Mamie (papier peint crème à rayures, parquet) ; chaque épreuve a aussi son propre décor
  const W = FM.W, H = FM.H;
  ctx.fillStyle = '#7a5a3c'; ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 40) { ctx.fillStyle = (x / 40) % 2 ? '#86633f' : '#7a5a3c'; ctx.fillRect(x, 0, 40, H - 40); }
  for (let i = 0; i < 26; i++) { ctx.fillStyle = 'rgba(255,214,150,0.10)'; ctx.fillRect(20 + tnHash(i, 5) * (W - 40), 40 + tnHash(i, 6) * (H - 120), 7, 7); }
  ctx.fillStyle = '#4a2f1a'; ctx.fillRect(0, H - 40, W, 40);
  for (let x = 0; x < W; x += 60) { ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, H - 40, 2, 40); }
  ctx.fillStyle = '#a06a38'; ctx.fillRect(0, H - 40, W, 5);
}
function fmCarte(ctx, am) {
  const W = FM.W, H = FM.H, act = FM_ACTS[am.act], t = am.t, a = Math.min(1, t / 0.55);
  fmFond(ctx);
  ctx.fillStyle = 'rgba(22,12,4,0.62)'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px sans-serif'; tnTexte(ctx, 'LA MAISON DE MAMIE', W / 2, 30, '#ffe0b0', '#2a1608');
  for (let i = 0; i < FM_ACTS.length; i++) { ctx.globalAlpha = a * (i <= am.act ? 1 : 0.3); fmPelote(ctx, W / 2 + (i - 1) * 46, 62, true); }
  ctx.globalAlpha = a;
  ctx.font = 'bold 26px sans-serif'; tnTexte(ctx, 'ÉPREUVE ' + act.num + ' / ' + FM_ACTS.length, W / 2, 98, '#ffe38a', '#1b0f22');
  ctx.font = 'bold 52px sans-serif'; ctx.shadowColor = '#ffe0b0'; ctx.shadowBlur = 14;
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
function fmBarre(ctx, am, act) {
  ctx.save();
  ctx.fillStyle = 'rgba(14,6,20,0.82)'; ctx.fillRect(0, 0, FM.W, 38);
  for (let i = 0; i < FM.PELOTES; i++) fmPelote(ctx, 30 + i * 40, 20, i < am.pelotes);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#f3d6ff'; ctx.fillText('ÉPREUVE ' + act.num + ' · ' + act.nom.toUpperCase(), FM.W / 2 - 40, 20);
  ctx.textAlign = 'right'; ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#ffe9a0';
  ctx.fillText(act.hud(am.a), FM.W - 52, 20);   // marge à droite : sur téléphone le bouton « Quitter » mord un peu sur le canevas
  ctx.restore();
}

/* ---------- le jeu (interface attendue par noyau.js) ---------- */
function fmDebutActe(s) {
  const am = s.am, act = FM_ACTS[am.act];
  am.a = { banner: null }; am.parts.length = 0; am.evq.length = 0;
  am.pelotes = FM.PELOTES;   // quatre pelotes neuves au début de chaque épreuve (am.lost, lui, garde le compte pour les étoiles)
  act.init(am.a, tnRng((Math.random() * 1e9) | 0), am);
  am.phase = 'play'; am.t = 0; am.flash = 0;
  Snd.play('go');
}
function fmErreur(s) {
  const am = s.am, act = FM_ACTS[am.act], p = act.pos(am.a);
  am.pelotes--; am.lost++;
  Snd.play('crash');
  am.flash = 1; am.shake = 0.6;
  tnBurst(am, p.x, p.y, 22, '#ffb3cd', 220, 0.8, 2);
  tnBurst(am, p.x, p.y, 10, '#ff5a6e', 160, 0.6, 2);
  if (am.pelotes <= 0) { am.phase = 'dead'; am.t = 0; Snd.play('fail'); return; }
  act.onHit(am.a, am);
}
function fmTick(s, dt) {   // toute la logique d'un pas de temps (sans dessin : testable)
  const am = s.am;
  am.t += dt; am.time += dt;
  am.flash = Math.max(0, am.flash - dt * 2.2); am.shake = Math.max(0, am.shake - dt * 3);
  tnPartsStep(am, dt);
  const act = FM_ACTS[am.act];
  if (am.a && am.a.banner) am.a.banner.t -= dt;
  switch (am.phase) {
    case 'card':
      am.evq.length = 0;
      if (am.t > FM.CARTE_AUTO || (am.confirm && am.t > 0.5)) fmDebutActe(s);
      break;
    case 'play': {
      for (const ev of am.evq) act.entree(am.a, ev, am);
      am.evq.length = 0;
      const ev = act.step(am.a, dt, am);
      if (ev === 'hit') fmErreur(s);
      else if (ev === 'win') { am.phase = 'clear'; am.t = 0; Snd.play('unlock'); const p = act.pos(am.a); tnBurst(am, p.x, p.y, 46, '#ffe27a', 300, 1.2, 2); tnBurst(am, p.x, p.y, 28, '#ffb3cd', 220, 1.4, 2); }
      break;
    }
    case 'clear':
      am.evq.length = 0;
      if (am.t > 2.1) {
        if (am.act + 1 < FM_ACTS.length) { am.act++; am.phase = 'card'; am.t = 0; am.confirm = false; }
        else { am.phase = 'final'; am.t = 0; }
      }
      break;
    case 'dead':
      if (am.t > 1.7) {
        const z = s.zone;
        z.fmReprise = am.act; z.fmPerdus = (z.fmPerdus || 0) + am.lost;   // am.lost compte aussi la dernière pelote, et ceux des épreuves déjà passées
        am.phase = 'fini';
        mgFail(z, 'Ta dernière pelote est défaite... ' + (act.echec ? act.echec.msg : 'Mamie n\'y arrive plus') + ' (épreuve ' + act.num + ' : ' + act.nom + '). Pas de panique : tu la reprendras au début, avec quatre pelotes toutes neuves. 🧶');
      }
      break;
    case 'final':
      if (am.t > 3.4) {
        const z = s.zone;
        s.fmLost = (z.fmPerdus || 0) + am.lost;
        z.fmPerdus = 0; z.fmReprise = 0;
        am.phase = 'fini';
        mgSuccess(z);
      }
      break;
  }
  am.confirm = false;
}
function fmRender(ctx, canvas, s) {
  const am = s.am, W = FM.W, H = FM.H;
  if (am.phase === 'card') { fmCarte(ctx, am); return; }
  const act = FM_ACTS[am.act];
  ctx.save();
  const sh = am.shake * 6;
  ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  act.draw(am.a, ctx, am);
  tnPartsDraw(am, ctx);
  ctx.restore();
  if (am.flash > 0) { ctx.fillStyle = 'rgba(255,60,90,' + (am.flash * 0.28).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  fmBarre(ctx, am, act);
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
      ctx.globalAlpha = Math.min(1, am.t * 2); ctx.font = 'bold 40px sans-serif'; tnTexte(ctx, act.echec ? act.echec.titre : 'MAMIE REND SON TABLIER…', W / 2, H / 2, '#ffb3cd', '#1b0f22');
    } else if (am.phase === 'clear') {
      ctx.globalAlpha = Math.min(1, am.t * 3) * Math.min(1, (2.1 - am.t) * 3); ctx.font = 'bold 54px sans-serif'; ctx.shadowColor = '#ffe0b0'; ctx.shadowBlur = 20;
      tnTexte(ctx, 'ÉPREUVE ' + act.num + ' RÉUSSIE', W / 2, H / 2 - 8, '#ffe9a0', '#1b0f22'); ctx.shadowBlur = 0;
    } else {
      const sortie = Math.min(1, Math.max(0, (3.4 - am.t) * 2.5));
      ctx.fillStyle = 'rgba(14,6,20,' + Math.min(0.92, Math.min(0.6, am.t * 0.6) + (1 - sortie) * 0.5).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, am.t * 1.6) * sortie;
      ctx.font = 'bold 40px sans-serif'; tnTexte(ctx, 'LE GRENIER EST DÉBLAYÉ !', W / 2, H / 2 - 80, '#fff6e4', '#1b0f22');
      const ids = amPotes(), n = Math.min(ids.length, 15);
      for (let i = 0; i < n; i++) amTuile(ctx, ids[i], W / 2 - n * 24 + i * 48 + 6, H / 2 - 30 - Math.abs(Math.sin(am.time * 5 + i)) * 8, 36);
      ctx.font = 'italic 24px sans-serif'; tnTexte(ctx, 'Tout au fond, sous une pile de nappes : un vieil album de famille…', W / 2, H / 2 + 60, '#f3d6ff', '#1b0f22');
    }
    ctx.restore();
  }
}

MINIGAMES['famille'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    amChargerVisages();
    const am = s.am = {
      phase: 'card', act: Math.min(zone.fmReprise || 0, FM_ACTS.length - 1), pelotes: FM.PELOTES, lost: 0,
      t: 0, time: 0, a: null, evq: [], parts: [], flash: 0, shake: 0, confirm: false
    };
    s.lastT = performance.now();
    s.fmLost = 0;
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
    fmTick(s, dt);
    if (s.over) return;
    ctx.imageSmoothingEnabled = false;
    fmRender(ctx, canvas, s);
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
