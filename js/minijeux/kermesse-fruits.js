/* ============================================================
   js/minijeux/kermesse-fruits.js — Famille, Kermesse, stand 1 « Le Coupe-Fruits » : trancher d'un geste les fruits qui sautent, sans toucher les pétards (façon Fruit Ninja).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   STAND 1 — LE COUPE-FRUITS. Les fruits sautent par vagues ; on GLISSE le doigt (ou la souris cliquée) à travers pour les trancher : une lame
   immobile ne coupe rien (KMF.VITESSE). Un pétard tranché = une barbe à papa par terre. Les KMF.GRATUITS premiers fruits ratés sont gratuits, ensuite
   chacun coûte une barbe à papa. 3 fruits ou plus d'un seul geste = combo (points bonus). La pomme d'amour (rare) vaut KMF.AMOUR points. But : KMF.BUT.
   ===================================================================== */
const KMF = { BUT: 50, GRATUITS: 5, AMOUR: 4, G: 620, VITESSE: 230, BAS: 545 };
const KMF_FRUITS = {   // r = rayon de coupe, jus = couleur des éclaboussures
  pomme:    { r: 34, jus: '#fff0c0', peau: '#d8362e', clair: '#ff6a5a', chair: '#fff0c8' },
  orange:   { r: 34, jus: '#ffb13a', peau: '#f08a1c', clair: '#ffb24a', chair: '#ffc85a' },
  citron:   { r: 30, jus: '#ffe86a', peau: '#f2c81e', clair: '#ffe46a', chair: '#fff2a0' },
  kiwi:     { r: 30, jus: '#a8e050', peau: '#8a6030', clair: '#b08848', chair: '#9ccc3c' },
  pasteque: { r: 46, jus: '#ff5a6e', peau: '#2f7a36', clair: '#58a84c', chair: '#ee4458' },
  fraise:   { r: 28, jus: '#ff6a80', peau: '#e02848', clair: '#ff5a72', chair: '#ff9aa8' },
  amour:    { r: 34, jus: '#ff3a4a', peau: '#c01020', clair: '#ff4a58', chair: '#fff0c8' }
};
const KMF_NOMS = ['pomme', 'orange', 'citron', 'kiwi', 'pasteque', 'fraise'];

function kmfVague(a) {
  const f = Math.min(1, a.n / KMF.BUT);
  const nb = 1 + Math.floor(a.rnd() * (1.6 + f * 2.6));
  let petards = 0;
  for (let i = 0; i < nb; i++) {
    const x = 130 + a.rnd() * 540;
    const petard = a.vagues > 2 && petards < (f > 0.45 ? 2 : 1) && a.rnd() < 0.2 + f * 0.1;
    if (petard) petards++;
    const amour = !petard && a.vagues > 3 && a.rnd() < 0.05;
    const type = petard ? 'petard' : (amour ? 'amour' : KMF_NOMS[Math.floor(a.rnd() * KMF_NOMS.length)]);
    a.objets.push({ type, x, y: KMF.BAS + i * 6, vx: (400 - x) * (0.16 + a.rnd() * 0.3) + (a.rnd() - 0.5) * 60, vy: -(615 + a.rnd() * 105),
      r: petard ? 30 : KMF_FRUITS[type].r, rot: a.rnd() * 6.28, vr: (a.rnd() - 0.5) * 4, attente: i * (0.08 + a.rnd() * 0.12) });
  }
  if (petards === nb) a.objets.push({ type: 'pomme', x: 400, y: KMF.BAS, vx: (a.rnd() - 0.5) * 120, vy: -660, r: 34, rot: 0, vr: 2, attente: 0.1 });
  a.vagues++;
  Snd.play('pose');
}
function kmfDistSeg(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy;
  const t = l2 ? tnClamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1) : 0;
  return Math.hypot(px - x0 - dx * t, py - y0 - dy * t);
}
function kmfFinGeste(a) {   // fin d'un coup de lame : le combo est compté
  if (a.coup >= 3) {
    const bonus = a.coup - 2;
    a.n += bonus; a.combos++;
    a.banner = { text: 'COMBO ×' + a.coup + ' ! +' + bonus, t: 1.1, col: '#ffe27a', y: 86 };
    Snd.play('coin');
  }
  a.coup = 0;
}
function kmfTrancher(a, o, angle, km) {
  o.fini = true;
  if (o.type === 'petard') { a.ev = 'petard'; a.boum = { x: o.x, y: o.y, t: 0.5 }; return; }
  const d = KMF_FRUITS[o.type], nx = -Math.sin(angle), ny = Math.cos(angle);
  for (const s of [-1, 1]) a.moities.push({ type: o.type, x: o.x + nx * s * 6, y: o.y + ny * s * 6, vx: o.vx * 0.6 + nx * s * 120, vy: Math.min(o.vy, 0) * 0.4 + ny * s * 120 - 60, angle, cote: s, vr: s * (1.5 + a.rnd() * 2) });
  a.taches.push({ x: o.x, y: o.y, col: d.jus, t: 3.2, r: o.r * 0.7, g: Math.floor(a.rnd() * 1000) });
  if (a.taches.length > 10) a.taches.shift();
  const vaut = o.type === 'amour' ? KMF.AMOUR : 1;
  a.n += vaut; a.coup++; a.depuis = 0;
  if (vaut > 1) a.banner = { text: 'Pomme d\'amour ! +' + vaut, t: 1.1, col: '#ff8a94', y: 86 };
  tnBurst(km, o.x, o.y, 14, d.jus, 230, 0.5, 2);
  Snd.play('tranche');
}

KM_ACTS.push({
  echec: { titre: 'QUELLE COMPOTE !', msg: 'Trop de pétards tranchés (ou de fruits par terre).' },
  num: 1, nom: 'Le Coupe-Fruits', sous: 'La salade de fruits n\'attend que toi',
  tips: ['GLISSE le doigt (ou la souris cliquée) à travers les fruits pour les trancher. Trois d\'un seul geste : combo !',
         'Ne touche pas aux PÉTARDS. Les ' + KMF.GRATUITS + ' premiers fruits ratés sont gratuits. Il en faut ' + KMF.BUT + '.'],

  init(a, rnd) {
    a.rnd = rnd; a.n = 0; a.rates = 0; a.combos = 0; a.vagues = 0; a.objets = []; a.moities = []; a.taches = []; a.lame = []; a.segs = [];
    a.prec = null; a.coup = 0; a.depuis = 0; a.pause = 0.6; a.ev = null; a.boum = null; a.vit = 0; a.temps = 0; a.coupe = false; a.banner = null;
  },
  entree(a, ev) {
    if (ev.t === 'd') { kmfFinGeste(a); a.prec = { x: ev.x, y: ev.y }; a.lame.length = 0; a.lame.push({ x: ev.x, y: ev.y, t: a.temps }); }
    else if (ev.t === 'm' && a.prec) {
      if (ev.x === a.prec.x && ev.y === a.prec.y) return;
      a.segs.push({ x0: a.prec.x, y0: a.prec.y, x1: ev.x, y1: ev.y });
      a.prec = { x: ev.x, y: ev.y };
      a.lame.push({ x: ev.x, y: ev.y, t: a.temps });
      if (a.lame.length > 16) a.lame.shift();
    } else if (ev.t === 'u' || ev.t === 'x') { a.prec = null; a.finir = true; }
  },

  step(a, dt, km) {
    a.temps += dt; a.depuis += dt;
    // la lame : assez rapide pour couper ?
    let long = 0;
    for (const s of a.segs) long += Math.hypot(s.x1 - s.x0, s.y1 - s.y0);
    a.vit = dt > 0 ? long / dt : 0;
    const coupe = a.vit >= KMF.VITESSE;
    // les fruits volent
    if (a.objets.length === 0) { a.pause -= dt; if (a.pause <= 0) { kmfVague(a); a.pause = Math.max(0.15, 0.5 - a.n * 0.007); } }
    for (const o of a.objets) {
      if (o.attente > 0) { o.attente -= dt; continue; }
      o.vy += KMF.G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
      if (coupe) for (const s of a.segs) if (kmfDistSeg(o.x, o.y, s.x0, s.y0, s.x1, s.y1) < o.r * (o.type === 'petard' ? 0.8 : 1.05)) { kmfTrancher(a, o, Math.atan2(s.y1 - s.y0, s.x1 - s.x0), km); break; }
      if (a.ev === 'petard') break;
      if (!o.fini && o.vy > 0 && o.y > KMF.BAS + 20) {
        o.fini = true;
        if (o.type !== 'petard') {
          a.rates++;
          if (a.rates > KMF.GRATUITS) a.ev = 'rate';
          else a.banner = { text: a.rates === KMF.GRATUITS ? 'Raté ! C\'était le dernier gratuit.' : 'Raté ! (celui-là est gratuit)', t: 1, col: '#ffd0c8', y: 86 };
        }
      }
    }
    a.segs.length = 0;
    a.objets = a.objets.filter(o => !o.fini);
    if (a.coup > 0 && (a.depuis > 0.28 || a.finir)) kmfFinGeste(a);
    a.finir = false;
    for (const m of a.moities) { m.vy += KMF.G * 1.3 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.angle += m.vr * dt; }
    a.moities = a.moities.filter(m => m.y < KMF.BAS + 60);
    for (const t of a.taches) t.t -= dt;
    a.taches = a.taches.filter(t => t.t > 0);
    if (a.boum) { a.boum.t -= dt; if (a.boum.t <= 0) a.boum = null; }
    if (a.ev) {
      a.cause = a.ev; a.ev = null;
      return 'hit';
    }
    if (a.n >= KMF.BUT) return 'win';
    return null;
  },
  onHit(a) {
    if (a.cause === 'petard') {
      a.objets.length = 0; a.pause = 1.1; a.coup = 0;   // le souffle chasse tout : on repart sur une vague neuve
      a.banner = { text: 'BOUM ! C\'était un pétard.', t: 1.4, col: '#ffb3a8', y: 86 };
    } else a.banner = { text: 'Fruit par terre ! Une barbe à papa aussi.', t: 1.3, col: '#ffb3a8', y: 86 };
  },
  pos(a) { return a.boum ? { x: a.boum.x, y: a.boum.y } : (a.cause === 'rate' ? { x: 400, y: 470 } : { x: 400, y: 260 }); },

  draw(a, ctx, km) {
    daDecor(ctx, 'kmf', kmfPeindreStand);
    for (const t of a.taches) {   // le jus sur la toile du stand
      ctx.save(); ctx.globalAlpha = 0.5 * Math.min(1, t.t);
      daDisque(ctx, t.x, t.y, t.r, t.col);
      for (let i = 0; i < 6; i++) { const an = hash2(i, t.g, 5) * 6.28, d = t.r + 4 + hash2(i, t.g, 6) * 20; daDisque(ctx, t.x + Math.cos(an) * d, t.y + Math.sin(an) * d, 3 + Math.floor(hash2(i, t.g, 7) * 6), t.col); }
      ctx.restore();
    }
    for (const m of a.moities) daPose(ctx, kmfSpriteMoitie(m.type, m.angle, m.cote), m.x, m.y, 2);
    for (const o of a.objets) {
      if (o.attente > 0) continue;
      if (o.type === 'petard') {
        daPose(ctx, kmfSpritePetard(), o.x, o.y - 6, 2);
        const e = Math.floor(km.time * 18) % 2;
        daR(ctx, Math.round((o.x + 16) / 2) * 2 - (e ? 4 : 2), Math.round((o.y - 42) / 2) * 2 - 2, e ? 10 : 6, 4, '#ffe27a');
        daR(ctx, Math.round((o.x + 16) / 2) * 2 - 2, Math.round((o.y - 42) / 2) * 2 - (e ? 2 : 4), 4, e ? 6 : 10, '#ff8a3a');
      } else {
        if (o.type === 'amour') daDisque(ctx, o.x, o.y, o.r + 8 + Math.sin(km.time * 9) * 3, 'rgba(255,230,120,0.35)');
        daPose(ctx, kmfSprite(o.type, o.rot), o.x, o.y, 2);
      }
    }
    if (a.boum) { const k = 1 - a.boum.t / 0.5; daDisque(ctx, a.boum.x, a.boum.y, 30 + k * 90, 'rgba(255,200,80,' + (0.7 * (1 - k)).toFixed(2) + ')'); daDisque(ctx, a.boum.x, a.boum.y, 20 + k * 50, 'rgba(255,246,221,' + (0.8 * (1 - k)).toFixed(2) + ')'); }
    // la traînée de la lame
    for (let i = 1; i < a.lame.length; i++) {
      const p = a.lame[i - 1], q = a.lame[i], age = a.temps - q.t;
      if (age > 0.14) continue;
      const e = Math.max(2, Math.round((i / a.lame.length) * 10 * (1 - age / 0.14) / 2) * 2);
      daTrait(ctx, p.x, p.y, q.x, q.y, e + 4, 'rgba(30,22,18,0.35)');
      daTrait(ctx, p.x, p.y, q.x, q.y, e, '#fff6dd');
    }
    if (a.n === 0 && a.temps < 8) daEtiquette(ctx, tnTactile() ? 'Glisse le doigt à travers les fruits' : 'Clique et glisse à travers les fruits', KM.W / 2, 120, '#fff6dd', 2, 'foire', 0.8 + 0.2 * Math.sin(km.time * 4));
  },
  drawHud(a, ctx) {
    const libres = Math.max(0, KMF.GRATUITS - a.rates);
    daEtiquette(ctx, libres > 0 ? 'Ratés gratuits : ' + libres : 'Plus de raté gratuit !', KM.W / 2, 482, libres > 0 ? '#fff6dd' : '#ffd0c8', 2, 'foire');
  },
  hud(a) { return 'Fruits ' + Math.min(KMF.BUT, a.n) + ' / ' + KMF.BUT; }
});

// le stand : une grande toile de tente rayée et un comptoir
function kmfPeindreStand(g) {
  for (let x = 0; x < 400; x += 40) { aR(g, x, 0, 20, 250, '#6e3a52'); aR(g, x + 20, 0, 20, 250, '#5c3048'); aR(g, x + 19, 0, 1, 250, '#4a2438'); }
  for (let x = 0; x < 400; x += 32) {   // le feston de l'auvent
    const col = (x / 32) % 2 ? '#f6efdc' : '#c8462e';
    aR(g, x, 0, 32, 26, col);
    for (let j = 0; j < 9; j++) { const w = Math.round(32 * Math.sqrt(1 - (j / 9) * (j / 9))); aR(g, x + 16 - w / 2, 26 + j, w, 1, col); }
  }
  aR(g, 0, 226, 400, 24, '#a8723a'); aR(g, 0, 226, 400, 2, OUT); aR(g, 0, 228, 400, 3, '#e0b070'); aR(g, 0, 238, 400, 1, '#7a4a24');
  for (let x = 20; x < 400; x += 56) aR(g, x, 231, 1, 19, '#7a4a24');
}
function kmfDisque(g, x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill(); }
// un fruit entier (tourné par seizièmes de tour, pour rester net)
function kmfSprite(type, rot) {
  const k = ((Math.round(rot / (Math.PI / 8)) % 16) + 16) % 16, d = KMF_FRUITS[type], R = Math.round(d.r / 2), T = 2 * R + 12;
  return daPixeliser('fruit:' + type + ':' + k, T, T, g => {
    const c = T / 2;
    g.translate(c, c); g.rotate(k * Math.PI / 8);
    if (type === 'amour') { g.fillStyle = '#f1d3a0'; g.fillRect(-1.5, R - 3, 3, 9); }
    if (type === 'citron') {
      kmfDisque(g, 0, 0, R + 1, R * 0.82, d.peau); kmfDisque(g, R, 0, 3, 3, d.peau); kmfDisque(g, -R, 0, 3, 3, d.peau);
      kmfDisque(g, -R * 0.35, -R * 0.35, R * 0.4, R * 0.24, d.clair);
    } else if (type === 'fraise') {
      g.fillStyle = d.peau; g.beginPath(); g.moveTo(-R, -R * 0.4); g.quadraticCurveTo(-R, -R, 0, -R * 0.8); g.quadraticCurveTo(R, -R, R, -R * 0.4); g.quadraticCurveTo(R * 0.7, R * 0.7, 0, R + 1); g.quadraticCurveTo(-R * 0.7, R * 0.7, -R, -R * 0.4); g.fill();
      kmfDisque(g, -R * 0.4, -R * 0.35, R * 0.25, R * 0.2, d.clair);
      g.fillStyle = '#ffe27a'; for (const [x, y] of [[-0.45, 0], [0.1, -0.2], [0.5, 0.05], [-0.15, 0.35], [0.3, 0.45], [0, 0.7]]) g.fillRect(x * R, y * R, 1.4, 1.4);
      g.fillStyle = '#3f8a34'; for (const x of [-0.55, 0, 0.55]) { g.beginPath(); g.ellipse(x * R, -R * 0.82, R * 0.34, R * 0.17, x * 0.8, 0, 6.29); g.fill(); }
    } else {
      kmfDisque(g, 0, 0, R, R, d.peau);
      if (type === 'pasteque') { g.strokeStyle = '#1c5226'; g.lineWidth = 2.4; for (const x of [-0.62, -0.2, 0.22, 0.64]) { g.beginPath(); g.ellipse(x * R * 0.5, 0, Math.abs(x) * R * 0.95 + 1, R - 1, 0, x < 0 ? 1.7 : -1.4, x < 0 ? 4.6 : 1.4); g.stroke(); } }
      kmfDisque(g, -R * 0.36, -R * 0.4, R * 0.3, R * 0.22, d.clair);
      if (type === 'orange') { g.fillStyle = '#c86a0c'; for (let i = 0; i < 14; i++) g.fillRect((hash2(i, 1, 9) - 0.5) * R * 1.4, (hash2(i, 2, 9) - 0.5) * R * 1.4, 1, 1); kmfDisque(g, 0, -R + 2, 2.4, 1.6, '#3f8a34'); }
      if (type === 'kiwi') { g.fillStyle = '#6a4820'; for (let i = 0; i < 26; i++) g.fillRect((hash2(i, 3, 9) - 0.5) * R * 1.5, (hash2(i, 4, 9) - 0.5) * R * 1.5, 1, 1); }
      if (type === 'pomme' || type === 'amour') {
        g.fillStyle = '#5a3a22'; g.fillRect(-1, -R - 4, 2, 6);
        g.fillStyle = '#4a9a34'; g.beginPath(); g.ellipse(4, -R - 1, 4, 2.2, -0.5, 0, 6.29); g.fill();
      }
      if (type === 'amour') { g.fillStyle = '#ffd0d4'; g.fillRect(-R * 0.55, -R * 0.55, 3, 2); g.fillRect(R * 0.2, R * 0.35, 2, 2); }
    }
  });
}
// une moitié tranchée : la face coupée (chair, pépins) bordée de la peau ; cote = -1 ou +1 par rapport au coup de lame
function kmfSpriteMoitie(type, angle, cote) {
  const k = ((Math.round(angle / (Math.PI / 8)) % 16) + 16) % 16, d = KMF_FRUITS[type], R = Math.round(d.r / 2), T = 2 * R + 6;
  return daPixeliser('moitie:' + type + ':' + k + ':' + cote, T, T, g => {
    g.translate(T / 2, T / 2); g.rotate(k * Math.PI / 8); if (cote < 0) g.scale(1, -1);
    const demi = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(0, 0, r, 0, Math.PI); g.fill(); };
    demi(R, d.peau);
    if (type === 'pasteque') demi(R - 2.5, '#e8f4d0');
    demi(R - (type === 'pasteque' ? 4.5 : 2.5), d.chair);
    if (type === 'orange' || type === 'citron') { g.strokeStyle = '#fff6dd'; g.lineWidth = 1.2; for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i * Math.PI / 5) * (R - 3), Math.sin(i * Math.PI / 5) * (R - 3)); g.stroke(); } }
    else if (type === 'kiwi') { demi(R * 0.3, '#f2f4d8'); g.fillStyle = '#2a1c14'; for (let i = 1; i < 6; i++) g.fillRect(Math.cos(i * Math.PI / 6) * R * 0.5 - 0.5, Math.sin(i * Math.PI / 6) * R * 0.5 - 0.5, 1.4, 1.4); }
    else if (type === 'pasteque') { g.fillStyle = '#2a1c14'; for (let i = 1; i < 6; i++) g.fillRect(Math.cos(i * Math.PI / 6) * R * 0.5 - 1, Math.sin(i * Math.PI / 6) * R * 0.5 - 1, 2, 2.6); }
    else if (type === 'fraise') { demi(R * 0.35, '#ffe0e4'); }
    else { g.fillStyle = '#5a3a22'; g.fillRect(-3, R * 0.25, 2, 2.6); g.fillRect(2, R * 0.25, 2, 2.6); }
  });
}
function kmfSpritePetard() {
  return daPixeliser('petard', 34, 36, g => {
    kmfDisque(g, 16, 21, 14, 14, '#2e2a3c'); kmfDisque(g, 11, 15, 4, 3, '#6a6284');
    g.fillStyle = '#c8462e'; g.fillRect(3, 20, 26, 6); g.fillStyle = '#ff6b5a'; g.fillRect(3, 20, 26, 2);
    g.fillStyle = '#fff6dd'; g.fillRect(11, 22, 2, 2); g.fillRect(19, 22, 2, 2);
    g.fillStyle = '#8a8f9a'; g.fillRect(18, 4, 8, 6);
    g.strokeStyle = '#e0c694'; g.lineWidth = 2; g.beginPath(); g.moveTo(22, 5); g.quadraticCurveTo(23, -1, 29, 2); g.stroke();
  });
}
