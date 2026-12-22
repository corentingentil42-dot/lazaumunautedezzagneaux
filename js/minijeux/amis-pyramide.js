/* ============================================================
   js/minijeux/amis-pyramide.js — Amis, épreuve 3 « La pyramide de la bande » : empiler des étages de potes qui glissent (jeu de timing, façon « Stack »), ce qui dépasse tombe.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 3 — LA PYRAMIDE DE LA BANDE (jeu de TIMING, rien à voir avec les deux autres). Un canapé tout en bas, et un étage de potes qui glisse
   de gauche à droite au-dessus : on TOUCHE (clic, doigt, espace) pour le lâcher. Ce qui dépasse de l'étage du dessous tombe, l'étage d'après est donc
   plus étroit. Pile dessus (à AMY.PARFAIT px près) : rien ne tombe, et 3 « parfaits » de suite font regrandir l'étage (AMY.RECUP px). Il faut
   monter AMY.ETAGES étages. Rater complètement (plus aucun recouvrement) = un coussin en moins, et on réessaie le même étage. Chaque étage est une rangée
   de tuiles à la photo d'un pote (les tuiles sont coupées net au bord de l'étage). La vitesse monte à chaque étage (AMY.V0 + n × AMY.ACC, plafonnée).
   Logique séparée du dessin (entree / step) : testable sans navigateur (robot : voir CLAUDE.md).
   ===================================================================== */
const AMY = {
  ETAGES: 12, H: 40, W0: 220, BASE_Y: 458, X0: 40, X1: 760,
  PARFAIT: 7, RECUP: 12, WMIN: 16, V0: 230, ACC: 20, VMAX: 500
};

function amyPote(a) { a.iPote = (a.iPote + 1) % a.potes.length; return a.potes[a.iPote]; }
function amyNouvelEtage(a, premier) {
  const top = a.tour[a.tour.length - 1], n = a.tour.length - 1;   // n = étages posés (le canapé ne compte pas)
  const v = Math.min(AMY.VMAX, AMY.V0 + n * AMY.ACC), w = top.w;
  const gauche = a.rnd() < 0.5;
  a.cur = { x: gauche ? AMY.X0 : AMY.X1 - w, w, dir: gauche ? 1 : -1, v, pote: premier || amyPote(a) };
}
function amyY(a, k) { return AMY.BASE_Y - (k + 1) * AMY.H + a.cam; }   // le haut de l'étage numéro k (0 = le canapé)

AM_ACTS.push({
  echec: { titre: 'LA PYRAMIDE S\'ÉCROULE…', msg: 'Trop d\'étages ratés, la pyramide s\'est effondrée sur le canapé.' },
  num: 3, nom: 'La pyramide de la bande', sous: 'Un étage de potes, au bon moment',
  tips: ['Une pyramide humaine ! L\'étage de potes glisse de gauche à droite : touche l\'écran (ou espace) pour le lâcher pile au-dessus de l\'étage du dessous.',
         'Ce qui dépasse tombe, donc l\'étage suivant rétrécit. Trois lâchers « parfaits » de suite le font regrandir. Monte ' + AMY.ETAGES + ' étages. Si tu rates complètement, un coussin se dégonfle et tu réessaies le même étage.'],

  init(a, rnd) {
    a.rnd = rnd; a.potes = ecMelange(amPotes(), rnd); a.iPote = -1;
    a.tour = [{ x: (AM.W - AMY.W0) / 2, w: AMY.W0, sofa: true }];
    a.cam = 0; a.camCible = 0; a.chutes = []; a.parfaits = 0; a.ev = null; a.banner = null; a.n = 0; a.manques = 0;
    amyNouvelEtage(a);
  },
  entree(a, ev, am) {
    if (ev.t !== 'd' || !a.cur || a.cur.tombe) return;
    const top = a.tour[a.tour.length - 1], cur = a.cur;
    const dx = cur.x - top.x;
    const gauche = Math.max(cur.x, top.x), droite = Math.min(cur.x + cur.w, top.x + top.w), recouvre = droite - gauche;
    if (recouvre < AMY.WMIN) {   // raté : l'étage tombe dans le vide
      cur.tombe = true; cur.vy = 0; cur.dy = 0; a.ev = 'hit'; a.parfaits = 0;
      return;
    }
    let x = gauche, w = recouvre;
    if (Math.abs(dx) <= AMY.PARFAIT) {
      x = top.x; w = Math.min(cur.w, top.w);
      a.parfaits++;
      if (a.parfaits >= 3) w = Math.min(AMY.W0, w + AMY.RECUP);
      Snd.play('paire');
      a.banner = { text: a.parfaits >= 3 ? 'PARFAIT ×' + a.parfaits + ' ! L\'étage s\'élargit' : 'PARFAIT !', t: 1.0, col: '#ffe27a', x: AM.W / 2, y: 120 };
      const yy = amyY(a, a.tour.length);
      tnBurst(am, x + w / 2, yy + AMY.H / 2, 14, '#ffe27a', 180, 0.6, 2);
      if (a.parfaits >= 3 && w > recouvre) x = Math.max(AMY.X0, Math.min(AMY.X1 - w, top.x + (top.w - w) / 2));
    } else {
      a.parfaits = 0; Snd.play('pose');
      // le morceau qui dépasse tombe
      if (dx < 0) a.chutes.push({ x: cur.x, w: gauche - cur.x, y: amyY(a, a.tour.length), vy: 0, pote: cur.pote, vr: -1 });
      else a.chutes.push({ x: droite, w: cur.x + cur.w - droite, y: amyY(a, a.tour.length), vy: 0, pote: cur.pote, vr: 1 });
    }
    a.tour.push({ x, w, pote: cur.pote });
    a.n = a.tour.length - 1;
    a.camCible = Math.max(0, (a.tour.length + 1) * AMY.H - 300);
    if (a.n < AMY.ETAGES) amyNouvelEtage(a);
    else a.cur = null;
  },
  step(a, dt, am) {
    // l'étage qui glisse
    const c = a.cur;
    if (c && !c.tombe) {
      c.x += c.dir * c.v * dt;
      if (c.x < AMY.X0) { c.x = AMY.X0; c.dir = 1; } else if (c.x + c.w > AMY.X1) { c.x = AMY.X1 - c.w; c.dir = -1; }
    } else if (c && c.tombe) { c.vy += 1400 * dt; c.dy += c.vy * dt; }
    // la caméra suit la tour, les morceaux tombés disparaissent
    a.cam += (a.camCible - a.cam) * Math.min(1, dt * 6);
    for (const ch of a.chutes) { ch.vy += 1400 * dt; ch.y += ch.vy * dt; }
    a.chutes = a.chutes.filter(ch => ch.y < AM.H + 100);
    if (a.ev) { const e = a.ev; a.ev = null; return e; }
    if (a.n >= AMY.ETAGES) return 'win';
    return null;
  },
  onHit(a, am) {   // l'étage raté disparaît en tombant, un nouveau repart (même largeur)
    if (a.cur) a.chutes.push({ x: a.cur.x, w: a.cur.w, y: amyY(a, a.tour.length) + (a.cur.dy || 0), vy: a.cur.vy || 0, pote: a.cur.pote, vr: 0 });
    a.manques++;
    amyNouvelEtage(a);
    a.banner = { text: 'Raté ! On réessaie cet étage.', t: 1.4, col: '#ffb3cd', x: AM.W / 2, y: 120 };
  },
  pos(a) { const t = a.tour[a.tour.length - 1]; return { x: t.x + t.w / 2, y: Math.max(120, amyY(a, a.tour.length - 1)) }; },

  draw(a, ctx, am) {
    amFond(ctx);
    const H = AMY.H;
    // les étages posés (le canapé en bas)
    a.tour.forEach((e, k) => {
      const y = amyY(a, k);
      if (y > AM.H || y < -H) return;
      if (e.sofa) { amyCanape(ctx, e.x, y, e.w, H); return; }
      amyEtage(ctx, e.pote, e.x, y, e.w, H);
    });
    // la ligne de repère : le bord de l'étage du dessous
    const top = a.tour[a.tour.length - 1];
    if (a.cur && !a.cur.tombe) {
      const yTop = amyY(a, a.tour.length - 1);
      ctx.save(); ctx.strokeStyle = 'rgba(255,246,220,0.35)'; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(top.x, yTop - H - 6); ctx.lineTo(top.x, yTop); ctx.moveTo(top.x + top.w, yTop - H - 6); ctx.lineTo(top.x + top.w, yTop); ctx.stroke(); ctx.restore();
    }
    // l'étage qui glisse (ou qui tombe)
    if (a.cur) amyEtage(ctx, a.cur.pote, a.cur.x, amyY(a, a.tour.length) + (a.cur.dy || 0), a.cur.w, H);
    for (const ch of a.chutes) { ctx.save(); ctx.globalAlpha = 0.9; amyEtage(ctx, ch.pote, ch.x, ch.y, ch.w, H); ctx.restore(); }
    // la jauge d'étages sur le côté
    const g = a.n / AMY.ETAGES;
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(AM.W - 26, 64, 12, 380);
    ctx.fillStyle = '#ffd1e1'; ctx.fillRect(AM.W - 26, 64 + 380 * (1 - g), 12, 380 * g);
    ctx.strokeStyle = '#1b0f22'; ctx.lineWidth = 2; ctx.strokeRect(AM.W - 26, 64, 12, 380);
    if (a.n === 0 && am.t < 12) {
      ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(am.time * 4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 22px sans-serif';
      tnTexte(ctx, tnTactile() ? 'Touche l\'écran pour lâcher l\'étage' : 'Clique (ou espace) pour lâcher l\'étage', AM.W / 2, 90, '#fff6dd', '#1b0f22'); ctx.restore();
    }
  },
  hud(a) { return 'Étage ' + a.n + ' / ' + AMY.ETAGES; }
});

// un étage = une rangée de photos de potes, coupée net aux bords
function amyEtage(ctx, pote, x, y, w, h) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let tx = x; tx < x + w; tx += h) amTuile(ctx, pote, tx, y, h);
  ctx.restore();
  ctx.strokeStyle = '#1b1320'; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
}
function amyCanape(ctx, x, y, w, h) {   // le canapé tout en bas : le socle de la pyramide
  ctx.fillStyle = '#1b1320'; ctx.fillRect(x - 6, y - 2, w + 12, h + 2);
  ctx.fillStyle = '#9b3d5f'; ctx.fillRect(x - 4, y, w + 8, h);
  ctx.fillStyle = '#c0587f'; ctx.fillRect(x - 4, y, w + 8, 10);
  ctx.fillStyle = '#7a2d49'; ctx.fillRect(x + w / 2 - 1, y + 10, 3, h - 10);   // la couture entre les deux coussins
  ctx.fillStyle = '#4a2a14'; ctx.fillRect(x - 6, y + h - 4, 14, 6); ctx.fillRect(x + w - 8, y + h - 4, 14, 6);   // les pieds
}
