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

// Le fond par défaut (écrans d'intro) : le salon de Mamie, papier peint à fleurs, pendule et parquet ; chaque épreuve a aussi son propre décor.
function fmPeindreSalon(g) {
  for (let x = 0; x < 400; x += 20) { aR(g, x, 0, 20, 214, '#b98a48'); aR(g, x + 10, 0, 10, 214, '#c4954f'); }
  for (let y = 16, k = 0; y < 204; y += 22, k++) for (let x = (k % 2) * 10 + 5; x < 400; x += 20) { aR(g, x - 1, y - 2, 3, 5, '#8f5a3a'); aR(g, x - 2, y - 1, 5, 3, '#8f5a3a'); aP(g, x, y, '#ffe0a0'); }
  // deux cadres de famille et une pendule, sur les côtés (le milieu est pris par les panneaux)
  for (const [x, y, w, h] of [[8, 46, 30, 36], [362, 100, 30, 36]]) { aR(g, x, y, w, h, OUT); aR(g, x + 1, y + 1, w - 2, h - 2, '#d39b55'); aR(g, x + 4, y + 4, w - 8, h - 8, '#e8d8b0'); aDisc(g, x + w / 2, y + 16, 5, '#a8723a'); aEll(g, x + w / 2, y + 27, 8, 5, '#a8723a'); }
  aDisc(g, 376, 56, 17, OUT); aDisc(g, 376, 56, 15, '#d39b55'); aDisc(g, 376, 56, 11, '#f6efdc'); aR(g, 376, 48, 1, 9, OUT); aR(g, 376, 56, 7, 1, OUT);
  aR(g, 0, 214, 400, 36, '#8a5c34'); aR(g, 0, 214, 400, 2, OUT); aR(g, 0, 216, 400, 1, '#c58f52');
  for (let y = 224, k = 0; y < 250; y += 9, k++) { aR(g, 0, y, 400, 1, '#6a4428'); for (let x = (k * 41) % 56; x < 400; x += 56) aR(g, x, y - 8, 1, 8, '#6a4428'); }
}
function fmFond(ctx) { daDecor(ctx, 'mamie', fmPeindreSalon); }
function fmCarte(ctx, am) {
  const act = FM_ACTS[am.act];
  fmFond(ctx);
  daCarte(ctx, {
    theme: 'bois', quete: 'LA MAISON DE MAMIE', n: FM_ACTS.length, i: am.act, icone: 'pelote', etape: 'ÉPREUVE ' + act.num + ' / ' + FM_ACTS.length,
    nom: act.nom, sous: act.sous, tips: act.tips, tetes: amPotes(), t: am.t, prompt: tnTactile() ? '▶ Touche l\'écran pour commencer' : '▶ Clique ou appuie sur une touche'
  });
}
function fmBarre(ctx, am, act) {
  daBarre(ctx, { theme: 'bois', icone: 'pelote', vies: am.pelotes, max: FM.PELOTES, num: 'ÉPREUVE ' + act.num, nom: act.nom.toUpperCase(), droite: act.hud(am.a) });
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
  daImage(ctx);
  if (am.phase === 'card') { fmCarte(ctx, am); return; }
  const act = FM_ACTS[am.act];
  ctx.save();
  const sh = am.shake * 6;
  ctx.translate(Math.round((Math.random() - 0.5) * sh / 2) * 2, Math.round((Math.random() - 0.5) * sh / 2) * 2);
  act.draw(am.a, ctx, am);
  tnPartsDraw(am, ctx);
  ctx.restore();
  if (am.flash > 0) { ctx.fillStyle = 'rgba(255,60,90,' + (am.flash * 0.28).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  fmBarre(ctx, am, act);
  if (act.drawHud) act.drawHud(am.a, ctx, am);
  const ba = am.a && am.a.banner;
  if (ba && ba.t > 0 && am.phase === 'play') daEtiquette(ctx, ba.text, ba.x || W / 2, ba.y || 250 - (1 - Math.min(1, ba.t)) * 20, ba.col || '#ffe38a', 2, 'bois', Math.min(1, ba.t * 2));
  if (am.phase === 'dead') {
    daVoile(ctx, Math.min(0.8, am.t * 0.7));
    daGrandTitre(ctx, act.echec ? act.echec.titre : 'MAMIE REND SON TABLIER…', H / 2, 'bois', '#ffd0dc', Math.min(1, am.t * 2));
  } else if (am.phase === 'clear') {
    daGrandTitre(ctx, 'ÉPREUVE ' + act.num + ' RÉUSSIE', H / 2, 'bois', '#ffe9a0', Math.min(1, am.t * 3) * Math.min(1, (2.1 - am.t) * 3));
  } else if (am.phase === 'final') {
    const sortie = Math.min(1, Math.max(0, (3.4 - am.t) * 2.5));
    daVoile(ctx, Math.min(0.92, Math.min(0.6, am.t * 0.6) + (1 - sortie) * 0.5));
    const a = Math.min(1, am.t * 1.6) * sortie;
    daGrandTitre(ctx, 'LE GRENIER EST DÉBLAYÉ !', H / 2 - 100, 'bois', '#fff6dd', a);
    ctx.save(); ctx.globalAlpha = a;
    const ids = amPotes(), n = Math.min(ids.length, 15);
    for (let i = 0; i < n; i++) amTuile(ctx, ids[i], W / 2 - n * 24 + i * 48 + 6, Math.round((H / 2 - 30 - Math.abs(Math.sin(am.time * 5 + i)) * 8) / 2) * 2, 36);
    daTexte(ctx, 'Tout au fond, sous une pile de nappes : un vieil album…', W / 2, H / 2 + 60, '#ffe6c4', 2);
    ctx.restore();
  }
}

MINIGAMES['famille'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    amChargerVisages();
    daCanvas(canvas);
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
