/* ============================================================
   js/minijeux/kermesse-peluches.js — Famille, Kermesse, stand 2 « La Pile de Peluches » : lâcher des peluches dans la caisse, deux pareilles fusionnent en une plus grosse (façon Suika, le jeu de la pastèque).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   STAND 2 — LA PILE DE PELUCHES. On vise avec le doigt (ou la souris) et on LÂCHE : la peluche tombe dans la caisse. Deux peluches identiques qui se
   touchent fusionnent en la suivante : poussin → grenouille → cochon → chat → panda → ours → AGNEAU GÉANT (but). Si une peluche reste au-dessus de
   la ligne rouge pendant KMP.DEBORDE s : une barbe à papa par terre, et le trop-plein (avec les poussins) est retiré. Petite physique de ronds
   (positions de Verlet, KMP.PAS sous-pas par image) : aucune bibliothèque.
   ===================================================================== */
const KMP = {
  X0: 260, X1: 540, SOL: 470, LIGNE: 140, LACHER: 90, G: 1500, PAS: 4, ITER: 5, DEBORDE: 2.2, RECHARGE: 0.45, VISEE: 320,
  R: [20, 28, 37, 47, 58, 70, 80],
  NOMS: ['Poussin', 'Grenouille', 'Cochon', 'Chat', 'Panda', 'Ours', 'Agneau géant']
};
const KMP_BUT = KMP.R.length - 1;

function kmpTirage(a) { const u = a.rnd(); return a.laches < 2 ? 0 : (u < 0.36 ? 0 : (u < 0.66 ? 1 : (u < 0.86 ? 2 : 3))); }
function kmpBalle(l, x, y) { return { l, x, y, px: x, py: y, r: KMP.R[l], age: 0, fini: false, pouf: 0.25 }; }
function kmpViser(a, x) { const r = KMP.R[a.main]; a.visee = tnClamp(x, KMP.X0 + r, KMP.X1 - r); }
function kmpLacher(a) {
  if (a.recharge > 0) return;
  const b = kmpBalle(a.main, a.visee + (a.rnd() - 0.5) * 0.6, KMP.LACHER);
  b.py = b.y - 0.6; b.pouf = 0;
  a.balles.push(b);
  a.laches++; a.recharge = KMP.RECHARGE;
  a.main = a.suivant; a.suivant = kmpTirage(a);
  kmpViser(a, a.visee);
  Snd.play('pose');
}
// un sous-pas de physique
function kmpPas(a, h) {
  const B = a.balles;
  for (const b of B) {
    let vx = (b.x - b.px) * 0.996, vy = (b.y - b.py) * 0.996;
    const v = Math.hypot(vx, vy), max = 900 * h;
    if (v > max) { vx *= max / v; vy *= max / v; }
    b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + KMP.G * h * h;
  }
  for (let it = 0; it < KMP.ITER; it++) {
    for (let i = 0; i < B.length; i++) {
      const p = B[i];
      if (p.fini) continue;
      for (let j = i + 1; j < B.length; j++) {
        const q = B[j];
        if (q.fini) continue;
        const dx = q.x - p.x, dy = q.y - p.y, min = p.r + q.r, d2 = dx * dx + dy * dy;
        if (d2 >= (min + 0.6) * (min + 0.6)) continue;
        if (p.l === q.l && p.l < KMP_BUT) { p.fini = q.fini = true; a.fusions.push([p, q]); break; }
        if (d2 >= min * min) continue;
        const d = Math.sqrt(d2) || 0.01, c = (min - d) * 0.9, nx = dx / d, ny = dy / d;
        const mp = p.r * p.r, mq = q.r * q.r, kp = mq / (mp + mq), kq = mp / (mp + mq);
        p.x -= nx * c * kp; p.y -= ny * c * kp; q.x += nx * c * kq; q.y += ny * c * kq;
        // on ne transforme qu'une partie de la correction en vitesse : pas de peluches catapultées
        p.px -= nx * c * kp * 0.6; p.py -= ny * c * kp * 0.6; q.px += nx * c * kq * 0.6; q.py += ny * c * kq * 0.6;
      }
    }
    for (const b of B) {
      if (b.x < KMP.X0 + b.r) { b.x = KMP.X0 + b.r; b.px = b.x + (b.px - b.x) * 0.3; }
      if (b.x > KMP.X1 - b.r) { b.x = KMP.X1 - b.r; b.px = b.x + (b.px - b.x) * 0.3; }
      if (b.y > KMP.SOL - b.r) { b.y = KMP.SOL - b.r; b.px = b.x + (b.px - b.x) * 0.9; if (b.py > b.y) b.py = b.y; }
    }
  }
}
function kmpFusionner(a, km) {
  for (const [p, q] of a.fusions) {
    const l = p.l + 1, x = tnClamp((p.x + q.x) / 2, KMP.X0 + KMP.R[l], KMP.X1 - KMP.R[l]), y = Math.min((p.y + q.y) / 2, KMP.SOL - KMP.R[l]);
    const b = kmpBalle(l, x, y);
    b.px = x - ((p.x - p.px) + (q.x - q.px)) * 0.2; b.py = y - ((p.y - p.py) + (q.y - q.py)) * 0.2;
    b.age = Math.min(p.age, q.age);
    a.balles.push(b);
    tnBurst(km, x, y, 10 + l * 4, KMP_COUL[l], 150 + l * 20, 0.6, 2);
    Snd.play('fusion');
    if (l > a.record) {
      a.record = l;
      if (l >= 3 && l < KMP_BUT) a.banner = { text: KMP.NOMS[l] + ' !', t: 1.1, col: '#ffe27a', y: 66 };
    }
    if (l >= KMP_BUT) { a.gagne = 1; a.champion = b; }
  }
  a.fusions.length = 0;
  a.balles = a.balles.filter(b => !b.fini);
}
const KMP_COUL = ['#ffd83a', '#7acc52', '#ff9ab8', '#f7a040', '#f6f2ea', '#b07a48', '#fff6e4'];

KM_ACTS.push({
  echec: { titre: 'AVALANCHE DE PELUCHES !', msg: 'La caisse débordait de partout.' },
  num: 2, nom: 'La Pile de Peluches', sous: 'Gagne le gros lot : l\'Agneau géant',
  tips: ['Vise avec le doigt (ou la souris) et LÂCHE pour laisser tomber la peluche. Deux pareilles qui se touchent deviennent une plus grosse.',
         'Fabrique l\'AGNEAU GÉANT. Si ça dépasse la ligne rouge trop longtemps : une barbe à papa par terre.'],

  init(a, rnd) {
    a.rnd = rnd; a.balles = []; a.fusions = []; a.laches = 0; a.recharge = 0.2; a.record = 0; a.trop = 0; a.gagne = 0; a.champion = null; a.vise = false;
    a.main = 0; a.suivant = 0; a.visee = (KMP.X0 + KMP.X1) / 2; a.temps = 0; a.banner = null;
  },
  entree(a, ev) {
    if (a.gagne) return;
    if (ev.t === 'd') { a.vise = true; kmpViser(a, ev.x); }
    else if (ev.t === 'm') kmpViser(a, ev.x);
    else if (ev.t === 'u' && a.vise) { a.vise = false; kmpViser(a, ev.x); kmpLacher(a); }
    else if (ev.t === 'x') a.vise = false;
    else if (ev.t === 'k' && (ev.k === ' ' || ev.k === 'enter' || ev.k === 'arrowdown' || ev.k === 's')) kmpLacher(a);
  },

  step(a, dt, km) {
    a.temps += dt; a.recharge = Math.max(0, a.recharge - dt);
    const k = km.keys;
    if (k.arrowleft || k.q || k.a) kmpViser(a, a.visee - KMP.VISEE * dt);
    if (k.arrowright || k.d) kmpViser(a, a.visee + KMP.VISEE * dt);
    const h = dt / KMP.PAS;
    for (let i = 0; i < KMP.PAS && dt > 0; i++) { kmpPas(a, h); if (a.fusions.length) kmpFusionner(a, km); }
    let haut = false;
    for (const b of a.balles) { b.age += dt; b.pouf = Math.max(0, b.pouf - dt); if (b.age > 1.1 && b.y - b.r < KMP.LIGNE) haut = true; }
    if (a.gagne) { a.gagne += dt; return a.gagne > 2.2 ? 'win' : null; }   // on laisse admirer l'agneau
    a.trop = haut ? a.trop + dt : Math.max(0, a.trop - dt * 2);
    if (a.trop >= KMP.DEBORDE) { a.trop = 0; return 'hit'; }
    return null;
  },
  onHit(a, km) {
    const partent = a.balles.filter(b => b.y - b.r < KMP.LIGNE + 40 || b.l === 0);
    for (const b of partent) tnBurst(km, b.x, b.y, 8, KMP_COUL[b.l], 180, 0.7, 2);
    a.balles = a.balles.filter(b => !partent.includes(b));
    a.recharge = 0.8;
    a.banner = { text: 'Ça déborde ! Le trop-plein est retiré.', t: 1.6, col: '#ffb3a8', y: 66 };
  },
  pos(a) { return a.champion ? { x: a.champion.x, y: a.champion.y } : { x: 400, y: KMP.LIGNE }; },

  draw(a, ctx, km) {
    daDecor(ctx, 'kmp', kmpPeindreStand);
    const X0 = KMP.X0, X1 = KMP.X1;
    // la caisse
    daR(ctx, X0, KMP.LIGNE - 30, X1 - X0, KMP.SOL - KMP.LIGNE + 30, 'rgba(255,241,222,0.20)');
    for (const x of [X0 - 14, X1]) { daCadre(ctx, x, KMP.LIGNE - 36, 14, KMP.SOL - KMP.LIGNE + 42, '#c58f52', 4); daR(ctx, x + 4, KMP.LIGNE - 32, 2, KMP.SOL - KMP.LIGNE + 34, '#e0b070'); }
    daCadre(ctx, X0 - 14, KMP.SOL, X1 - X0 + 28, 18, '#a8723a', 4); daR(ctx, X0 - 10, KMP.SOL + 4, X1 - X0 + 20, 2, '#e0b070');
    // la ligne rouge
    const alerte = a.trop > 0.15, cl = alerte && Math.floor(km.time * 7) % 2 === 0;
    for (let x = X0; x < X1; x += 16) daR(ctx, x + 2, KMP.LIGNE - 2, 10, 4, cl ? '#fff6dd' : (alerte ? '#ff3a4a' : '#c8462e'));
    if (alerte) daTexte(ctx, String(Math.max(1, Math.ceil(KMP.DEBORDE - a.trop))), X1 + 36, KMP.LIGNE, '#ff6b5a', 4);
    // la visée
    if (!a.gagne) {
      for (let y = KMP.LACHER + KMP.R[a.main] + 8; y < KMP.SOL - 8; y += 16) daR(ctx, Math.round(a.visee / 2) * 2 - 2, y, 4, 6, 'rgba(255,246,221,0.45)');
      daPose(ctx, kmpSprite(a.main), a.visee, KMP.LACHER, 2, a.recharge > 0 ? 0.45 : 1);
    }
    for (const b of a.balles) {
      if (b.pouf > 0) daDisque(ctx, b.x, b.y, b.r + 6 + (0.25 - b.pouf) * 40, 'rgba(255,246,221,' + (b.pouf * 2).toFixed(2) + ')');
      daPose(ctx, kmpSprite(b.l), b.x, b.y, 2);
    }
    // à gauche : la suivante et le gros lot ; à droite : la chaîne des fusions
    daPlanche(ctx, 34, 60, 150, 116, DA_THEMES.foire);
    daTexte(ctx, 'ENSUITE', 109, 80, '#fff6dd', 2);
    daPose(ctx, kmpSprite(a.suivant, 9 + a.suivant * 3), 109, 132, 2);
    daPlanche(ctx, 34, 270, 150, 196, DA_THEMES.foire);
    daTexte(ctx, 'LE GROS LOT', 109, 290, '#ffe38a', 2);
    daPose(ctx, kmpSprite(KMP_BUT, 32), 109, 382, 2);
    daPlanche(ctx, 624, 60, 142, 406, DA_THEMES.foire);
    for (let l = 0; l <= KMP_BUT; l++) {
      const y = 86 + l * 46 + (l === KMP_BUT ? 30 : 0), vu = l <= Math.max(a.record, 2);
      daPose(ctx, kmpSprite(l, l === KMP_BUT ? 18 : 6 + l), 695, y, 2, vu ? 1 : 0.4);
      if (l < KMP_BUT) daTexte(ctx, '↓', 740, y + 24, '#fff6dd', 2);
    }
    if (a.laches === 0 && a.temps < 10) daEtiquette(ctx, tnTactile() ? 'Vise, puis lève le doigt' : 'Vise, puis clique', 400, 200, '#fff6dd', 2, 'foire', 0.8 + 0.2 * Math.sin(km.time * 4));
  },
  hud(a) { return 'Record : ' + (a.record >= KMP_BUT ? 'AGNEAU !' : KMP.NOMS[a.record]); }
});

function kmpPeindreStand(g) {
  aR(g, 0, 0, 400, 250, '#3d5a7a');
  for (let x = 0; x < 400; x += 24) { aR(g, x, 0, 12, 250, '#446286'); aR(g, x + 23, 0, 1, 250, '#33506e'); }
  for (const y of [96, 130]) for (const x0 of [0, 300]) { aR(g, x0, y, 100, 6, OUT); aR(g, x0, y + 1, 100, 3, '#c58f52'); }   // les étagères de lots
  for (let x = 0; x < 400; x += 32) { const col = (x / 32) % 2 ? '#f6efdc' : '#c8462e'; aR(g, x, 0, 32, 22, col); for (let j = 0; j < 7; j++) { const w = Math.round(32 * Math.sqrt(1 - (j / 7) * (j / 7))); aR(g, x + 16 - w / 2, 22 + j, w, 1, col); } }
  aR(g, 0, 236, 400, 14, '#7a4a24'); aR(g, 0, 236, 400, 2, OUT); aR(g, 0, 238, 400, 2, '#a8723a');
}
// les peluches : des bêtes toutes rondes (rayon = celui de la physique) ; taille = rayon en pixels d'art, si on veut une miniature
function kmpSprite(l, taille) {
  const ra = taille || Math.round(KMP.R[l] / 2), T = 2 * ra + 2;
  return daPixeliser('peluche:' + l + ':' + ra, T, T, g => {
    const c = T / 2, k = ra / 20;
    g.translate(c, c); g.scale(k, k);   // on dessine comme si le rayon valait 20
    const D = (x, y, rx, ry, col, an) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, an || 0, 0, 6.29); g.fill(); };
    const oeil = (x, y) => { D(x, y, 2.3, 2.8, '#2a1c14'); g.fillStyle = '#ffffff'; g.fillRect(x - 1.4, y - 2, 1.6, 1.6); };
    const joues = (y, e) => { D(-e, y, 2.8, 1.9, 'rgba(255,120,140,0.75)'); D(e, y, 2.8, 1.9, 'rgba(255,120,140,0.75)'); };
    if (l === 0) {   // poussin
      D(0, 0, 20, 20, '#ffd83a'); D(-7, -9, 6, 4, '#fff09a', -0.6); D(-2, -18, 2, 5, '#ffb81a', -0.5); D(3, -18, 2, 5, '#ffb81a', 0.5);
      oeil(-7, -3); oeil(7, -3); g.fillStyle = '#f7801a'; g.beginPath(); g.moveTo(-5, 2); g.lineTo(5, 2); g.lineTo(0, 9); g.fill(); joues(5, 12);
    } else if (l === 1) {   // grenouille
      D(0, 2, 20, 18, '#6cbc48'); D(-9, -12, 8, 8, '#6cbc48'); D(9, -12, 8, 8, '#6cbc48'); D(0, 9, 13, 8, '#c8e88a');
      D(-9, -12, 5, 5, '#ffffff'); D(9, -12, 5, 5, '#ffffff'); oeil(-9, -12); oeil(9, -12);
      g.strokeStyle = '#2a4a1c'; g.lineWidth = 2; g.beginPath(); g.arc(0, -1, 9, 0.35, 2.8); g.stroke(); joues(3, 13);
    } else if (l === 2) {   // cochon
      D(0, 0, 20, 20, '#ff9ab8'); D(-12, -15, 6, 5, '#e8708f', -0.7); D(12, -15, 6, 5, '#e8708f', 0.7); D(-7, -9, 6, 4, '#ffc0d4', -0.6);
      oeil(-8, -4); oeil(8, -4); D(0, 4, 8, 6, '#e8708f'); g.fillStyle = '#7a2840'; g.fillRect(-4, 2, 2.4, 4); g.fillRect(2, 2, 2.4, 4); joues(4, 14);
    } else if (l === 3) {   // chat
      for (const s of [-1, 1]) { g.fillStyle = '#f08a2c'; g.beginPath(); g.moveTo(s * 18, -5); g.lineTo(s * 17, -21); g.lineTo(s * 4, -17); g.fill(); g.fillStyle = '#ffc0a0'; g.beginPath(); g.moveTo(s * 15, -10); g.lineTo(s * 14.5, -17); g.lineTo(s * 8, -15); g.fill(); }
      D(0, 1, 20, 19, '#f7a040'); g.fillStyle = '#d97820'; for (const x of [-5, 0, 5]) g.fillRect(x - 1, -17, 2, 6);
      D(0, 8, 10, 7, '#ffe0b8'); oeil(-8, -2); oeil(8, -2); D(0, 4, 2.4, 1.8, '#a83a4a');
      g.strokeStyle = '#4a2412'; g.lineWidth = 1; for (const s of [-1, 1]) for (const dy of [5, 9]) { g.beginPath(); g.moveTo(s * 6, dy); g.lineTo(s * 17, dy - 1.5); g.stroke(); }
    } else if (l === 4) {   // panda
      D(-13, -14, 7, 7, '#33303a'); D(13, -14, 7, 7, '#33303a'); D(0, 0, 20, 20, '#f6f2ea'); D(-6, -12, 6, 4, '#ffffff', -0.4);
      D(-8, -3, 5.5, 7, '#33303a', 0.5); D(8, -3, 5.5, 7, '#33303a', -0.5); D(-8, -3, 2.4, 2.4, '#ffffff'); D(8, -3, 2.4, 2.4, '#ffffff'); D(-7.5, -2.5, 1.4, 1.4, '#2a1c14'); D(7.5, -2.5, 1.4, 1.4, '#2a1c14');
      D(0, 5, 3.6, 2.6, '#33303a'); g.strokeStyle = '#33303a'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 8, 4, 0.4, 2.7); g.stroke(); joues(7, 14);
    } else if (l === 5) {   // ours
      D(-13, -13, 7.5, 7.5, '#8a5a30'); D(13, -13, 7.5, 7.5, '#8a5a30'); D(-13, -13, 4, 4, '#e0b080'); D(13, -13, 4, 4, '#e0b080');
      D(0, 0, 20, 20, '#a87040'); D(-7, -10, 6, 4, '#c08a58', -0.6); D(0, 7, 10, 8, '#f0d0a0'); oeil(-8, -3); oeil(8, -3);
      D(0, 3, 4, 3, '#3a2418'); g.strokeStyle = '#3a2418'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 5); g.lineTo(0, 9); g.stroke(); g.beginPath(); g.arc(0, 7, 4, 0.5, 2.6); g.stroke();
      g.fillStyle = '#c8462e'; g.beginPath(); g.moveTo(0, 16); g.lineTo(-9, 12); g.lineTo(-9, 19); g.fill(); g.beginPath(); g.moveTo(0, 16); g.lineTo(9, 12); g.lineTo(9, 19); g.fill(); D(0, 16, 2.6, 2.6, '#8e2f20');
    } else {   // l'agneau géant
      for (let i = 0; i < 12; i++) { const an = i / 12 * 6.2832; D(Math.cos(an) * 14.5, Math.sin(an) * 14.5, 5.8, 5.8, '#fff6e4'); }
      D(0, 0, 15, 15, '#fff6e4'); for (const [x, y] of [[-10, -9], [9, -11], [12, 8], [-11, 10]]) D(x, y, 3, 2.4, '#e8d8bc');
      D(-12, 1, 6, 3.4, '#c99a7a', 0.45); D(12, 1, 6, 3.4, '#c99a7a', -0.45);
      D(0, 3, 9.5, 11, '#f1cfae'); for (const [x, y] of [[-5, -8], [0, -10], [5, -8]]) D(x, y, 4.2, 4, '#fff6e4');
      oeil(-4, 0); oeil(4, 0); D(0, 7, 2.6, 1.8, '#a8506a'); g.strokeStyle = '#6a3a2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 8); g.lineTo(0, 10.5); g.stroke();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-7, -13); g.lineTo(-8, -20); g.lineTo(-3.5, -16); g.lineTo(0, -20); g.lineTo(3.5, -16); g.lineTo(8, -20); g.lineTo(7, -13); g.fill();
    }
  });
}
