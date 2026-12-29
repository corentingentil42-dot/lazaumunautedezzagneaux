/* ============================================================
   js/minijeux/kermesse-chenille.js — Famille, Kermesse, stand 3 « La Chenille » : le manège ramasse toute la bande, sans se mordre la queue ni rentrer dans le décor (façon Snake / Slither.io).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   STAND 3 — LA CHENILLE. La tête avance toute seule et se tourne vers le DOIGT (ou la souris) ; au clavier : ← →. Un pote attend sur la piste : on
   passe dessus, il monte dans un nouveau wagon (et la Chenille accélère un peu). But : toute la bande à bord. Une barbe à papa tombe si la tête
   touche la barrière, une meule de foin, une auto-tamponneuse (à partir de KMC.AUTOS passagers) ou un de ses propres wagons ; on repart du bas de la
   piste en gardant ses passagers. Les wagons suivent exactement la trace de la tête (KMC.PAS px d'écart).
   ===================================================================== */
const KMC = { X0: 24, X1: 776, Y0: 58, Y1: 480, V: 116, VPLUS: 3.4, VIRAGE: 4.1, PAS: 30, AUTOS: [4, 9], VAUTO: 70, INVUL: 1.6, ARRET: 0.9 };
const KMC_MEULES = [{ x: 232, y: 190, r: 24 }, { x: 568, y: 352, r: 24 }];

// où est le wagon n (0 = le premier) : à (n + 1) × PAS px en arrière le long de la trace
function kmcWagon(a, n) {
  const t = a.trace, d = a.dist - (n + 1) * KMC.PAS;
  for (let i = t.length - 1; i > 0; i--) {
    const p = t[i - 1], q = t[i];
    if (d >= p.d) { const u = q.d > p.d ? tnClamp((d - p.d) / (q.d - p.d), 0, 1) : 0; return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, sorti: true }; }
  }
  return { x: t[0].x, y: t[0].y, sorti: false };   // pas encore sorti du point de départ
}
function kmcLibre(a, x, y, marge) {   // cet endroit est-il dégagé pour y poser un passager ?
  if (Math.hypot(x - a.x, y - a.y) < 190) return false;
  for (const m of KMC_MEULES) if (Math.hypot(x - m.x, y - m.y) < m.r + 36 + marge) return false;
  for (let i = 0; i < a.wagons.length; i++) { const w = kmcWagon(a, i); if (Math.hypot(x - w.x, y - w.y) < 34 + marge) return false; }
  return true;
}
function kmcNouveauPassager(a) {
  if (!a.file.length) { a.passager = null; return; }
  let x = 400, y = 270;
  for (let essai = 0; essai < 80; essai++) {
    x = KMC.X0 + 50 + a.rnd() * (KMC.X1 - KMC.X0 - 100); y = KMC.Y0 + 60 + a.rnd() * (KMC.Y1 - KMC.Y0 - 100);
    if (kmcLibre(a, x, y, essai < 50 ? 10 : 0)) break;
  }
  a.passager = { id: a.file.shift(), x, y };
}
function kmcAuto(a) {
  const coins = [[90, 110], [710, 110], [90, 420], [710, 420]];
  let best = coins[0], bd = -1;
  for (const c of coins) { let d = Math.hypot(c[0] - a.x, c[1] - a.y); for (const o of a.autos) d = Math.min(d, Math.hypot(c[0] - o.x, c[1] - o.y)); if (d > bd) { bd = d; best = c; } }
  const an = Math.atan2(270 - best[1], 400 - best[0]) + (a.rnd() - 0.5) * 0.9;
  a.autos.push({ x: best[0], y: best[1], vx: Math.cos(an) * KMC.VAUTO, vy: Math.sin(an) * KMC.VAUTO, col: a.autos.length });
}
// (re)pose la tête de la Chenille ; les wagons déjà à bord ressortent derrière elle
function kmcDepart(a, x, y, dir) {
  a.x = x; a.y = y; a.dir = dir; a.dist = 0; a.trace = [{ x, y, d: 0 }]; a.cible = null; a.arret = KMC.ARRET; a.invul = KMC.INVUL;
}
function kmcNom(id) { const p = PERSONNAGES.find(q => q.id === id); return p ? p.nom : id; }

KM_ACTS.push({
  echec: { titre: 'DÉRAILLÉE !', msg: 'La Chenille a fini dans le décor un peu trop souvent.' },
  num: 3, nom: 'La Chenille', sous: 'Personne ne rentre à pied : toute la bande monte à bord',
  tips: ['La Chenille avance toute seule : elle tourne vers ton DOIGT (ou la souris ; au clavier ← →). Passe sur un pote pour l\'embarquer.',
         'Évite la barrière, les meules de foin, les autos-tamponneuses et ta propre queue.'],

  init(a, rnd) {
    a.rnd = rnd; a.wagons = []; a.autos = []; a.temps = 0; a.banner = null; a.motif = null;
    a.file = ecMelange(PERSONNAGES.map(p => p.id).filter(id => id !== state.persoActif), rnd);
    a.total = a.file.length;
    kmcDepart(a, 130, 440, -0.45);
    kmcNouveauPassager(a);
    amChargerVisages();
  },
  entree(a, ev) {
    if (ev.t === 'd' || ev.t === 'm') a.cible = { x: ev.x, y: ev.y };
    else if ((ev.t === 'u' && !ev.souris) || ev.t === 'x') a.cible = null;
  },

  step(a, dt, km) {
    a.temps += dt; a.invul = Math.max(0, a.invul - dt);
    // la direction (on peut déjà tourner pendant l'arrêt du départ)
    const k = km.keys, g = k.arrowleft || k.q || k.a, d = k.arrowright || k.d;
    let dd = 0;
    if (g || d) dd = (g ? -1 : 0) + (d ? 1 : 0);
    else if (a.cible && Math.hypot(a.cible.x - a.x, a.cible.y - a.y) > 30) {
      let e = Math.atan2(a.cible.y - a.y, a.cible.x - a.x) - a.dir;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      dd = tnClamp(e / (KMC.VIRAGE * dt || 1), -1, 1);
    }
    a.dir += dd * KMC.VIRAGE * dt;
    // les autos-tamponneuses rebondissent sur la barrière et les meules
    for (const o of a.autos) {
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < KMC.X0 + 22 && o.vx < 0 || o.x > KMC.X1 - 22 && o.vx > 0) o.vx = -o.vx;
      if (o.y < KMC.Y0 + 22 && o.vy < 0 || o.y > KMC.Y1 - 22 && o.vy > 0) o.vy = -o.vy;
      for (const m of KMC_MEULES) {
        const nx = o.x - m.x, ny = o.y - m.y, dm = Math.hypot(nx, ny);
        if (dm < m.r + 20 && dm > 0) { const vn = (o.vx * nx + o.vy * ny) / dm; if (vn < 0) { o.vx -= 2 * vn * nx / dm; o.vy -= 2 * vn * ny / dm; } }
      }
    }
    if (a.arret > 0) { a.arret -= dt; return null; }
    const v = KMC.V + KMC.VPLUS * a.wagons.length;
    a.x += Math.cos(a.dir) * v * dt; a.y += Math.sin(a.dir) * v * dt; a.dist += v * dt;
    const dern = a.trace[a.trace.length - 1];
    if (a.dist - dern.d >= 3) a.trace.push({ x: a.x, y: a.y, d: a.dist });
    const garde = (a.wagons.length + 2) * KMC.PAS;
    while (a.trace.length > 2 && a.trace[1].d < a.dist - garde) a.trace.shift();
    // on embarque
    const p = a.passager;
    if (p && Math.hypot(a.x - p.x, a.y - p.y) < 32) {
      a.wagons.push(p.id);
      tnBurst(km, p.x, p.y, 18, '#ffe27a', 200, 0.7, 2);
      Snd.play('coin');
      a.banner = { text: kmcNom(p.id) + ' monte à bord !', t: 1.1, col: '#ffe27a', y: 76 };
      if (KMC.AUTOS.includes(a.wagons.length) && a.autos.length < KMC.AUTOS.indexOf(a.wagons.length) + 1) {
        kmcAuto(a);
        a.banner = { text: 'Attention : auto-tamponneuse !', t: 1.6, col: '#ffb3a8', y: 76 };
        Snd.play('sifflet');
      }
      kmcNouveauPassager(a);
      if (a.wagons.length >= a.total) return 'win';
    }
    // les bêtises
    if (a.invul > 0) {   // juste après le départ : la barrière arrête mais ne compte pas
      a.x = tnClamp(a.x, KMC.X0 + 13, KMC.X1 - 13); a.y = tnClamp(a.y, KMC.Y0 + 13, KMC.Y1 - 13);
      return null;
    }
    if (a.x < KMC.X0 + 11 || a.x > KMC.X1 - 11 || a.y < KMC.Y0 + 11 || a.y > KMC.Y1 - 11) a.motif = 'barriere';
    else if (KMC_MEULES.some(m => Math.hypot(a.x - m.x, a.y - m.y) < m.r + 9)) a.motif = 'meule';
    else if (a.autos.some(o => Math.hypot(a.x - o.x, a.y - o.y) < 29)) a.motif = 'auto';
    else {
      a.motif = null;
      for (let i = 3; i < a.wagons.length; i++) { const w = kmcWagon(a, i); if (w.sorti && Math.hypot(a.x - w.x, a.y - w.y) < 19) { a.motif = 'queue'; break; } }
    }
    return a.motif ? 'hit' : null;
  },
  onHit(a) {
    const txt = { barriere: 'La barrière !', meule: 'Une meule de foin !', auto: 'Tamponné !', queue: 'Tu t\'es mordu la queue !' };
    a.banner = { text: txt[a.motif] + ' Tes passagers restent à bord.', t: 1.6, col: '#ffb3a8', y: 76 };
    kmcDepart(a, 400, 440, a.rnd() < 0.5 ? -0.25 : Math.PI + 0.25);
    for (const o of a.autos) if (o.y > 300) { o.y = 130; o.vy = Math.abs(o.vy) * (a.rnd() < 0.5 ? -1 : 1); }
  },
  pos(a) { return { x: a.x, y: a.y }; },

  draw(a, ctx, km) {
    daDecor(ctx, 'kmc', kmcPeindrePiste);
    for (const m of KMC_MEULES) { daOvale(ctx, m.x, m.y + 16, 28, 10, 'rgba(0,0,0,0.28)'); daPose(ctx, kmcSpriteMeule(), m.x, m.y - 2, 2); }
    // le passager qui attend
    const p = a.passager;
    if (p) {
      daDisque(ctx, p.x, p.y, 26 + Math.sin(km.time * 6) * 4, 'rgba(255,230,120,0.30)');
      daOvale(ctx, p.x, p.y + 18, 18, 6, 'rgba(0,0,0,0.28)');
      const saut = Math.abs(Math.sin(km.time * 5)) * 6;
      if (!daPerso(ctx, p.id, p.x, p.y + 22 - saut, 58, 'down', 0, false)) amTuile(ctx, p.id, Math.round((p.x - 19) / 2) * 2, Math.round((p.y - 18 - saut) / 2) * 2, 38);   // pas de sprite : sa photo
      const yf = p.y - 50 - Math.abs(Math.sin(km.time * 5)) * 6;
      daTexte(ctx, '↓', p.x, Math.max(52, yf), '#ffe38a', 3);
    }
    // les wagons, de la queue vers la tête
    const clign = a.invul > 0 && a.arret <= 0 && Math.floor(km.time * 12) % 2 === 0;
    const pos = a.wagons.map((id, i) => kmcWagon(a, i));
    for (let i = a.wagons.length - 1; i >= 0; i--) {
      const w = pos[i], av = i ? pos[i - 1] : { x: a.x, y: a.y };
      daTrait(ctx, w.x, w.y, av.x, av.y, 8, OUT);
      daOvale(ctx, w.x, w.y + 14, 17, 7, 'rgba(0,0,0,0.25)');
      daCadre(ctx, Math.round((w.x - 17) / 2) * 2, Math.round((w.y - 8) / 2) * 2, 34, 22, i % 2 ? '#4a9a5a' : '#6cbc48', 4);
      for (const s of [-1, 1]) daDisque(ctx, w.x + s * 11, w.y + 14, 5, OUT);
      amTuile(ctx, a.wagons[i], Math.round((w.x - 13) / 2) * 2, Math.round((w.y - 18) / 2) * 2, 26, clign ? 0.45 : 1);
    }
    // la tête
    daOvale(ctx, a.x, a.y + 15, 18, 7, 'rgba(0,0,0,0.28)');
    daPose(ctx, kmcSpriteTete(a.dir), a.x, a.y - 4, 2, clign ? 0.45 : 1);
    // les autos-tamponneuses
    for (const o of a.autos) { daOvale(ctx, o.x, o.y + 14, 24, 9, 'rgba(0,0,0,0.28)'); daPose(ctx, kmcSpriteAuto(o.col, o.vx < 0), o.x, o.y - 6, 2); }
    if (a.arret > 0 && a.wagons.length === 0) daEtiquette(ctx, tnTactile() ? 'La Chenille suit ton doigt' : 'La Chenille suit la souris (ou ← →)', 400, 130, '#fff6dd', 2, 'foire');
  },
  hud(a) { return 'À bord ' + a.wagons.length + ' / ' + a.total; }
});

// la piste vue de dessus : herbe, terre battue et barrière de bois
function kmcPeindrePiste(g) {
  aR(g, 0, 0, 400, 250, '#3d7532');
  aR(g, 12, 29, 376, 211, '#5ea24a');
  for (let y = 29; y < 240; y += 24) for (let x = 12 + ((y - 29) / 24 % 2) * 24; x < 388; x += 48) aR(g, x, y, Math.min(24, 388 - x), Math.min(24, 240 - y), '#579a45');
  for (let i = 0; i < 420; i++) { const x = 14 + Math.floor(hash2(i, 1, 31) * 370), y = 32 + Math.floor(hash2(i, 2, 31) * 204), c = hash2(i, 3, 31) < 0.5 ? '#478a3a' : '#7ac05a'; aR(g, x, y, 1, 2, c); aR(g, x + 2, y + 1, 1, 1, c); }
  for (let i = 0; i < 40; i++) { const x = 18 + Math.floor(hash2(i, 4, 31) * 360), y = 36 + Math.floor(hash2(i, 5, 31) * 196); aR(g, x, y, 2, 2, ['#fff6dd', '#ffd23f', '#ff8fa8'][i % 3]); }
  // la barrière
  for (const [x, y, w, h] of [[8, 25, 384, 4], [8, 240, 384, 4], [8, 25, 4, 219], [388, 25, 4, 219]]) { aR(g, x - 1, y - 1, w + 2, h + 2, OUT); aR(g, x, y, w, h, '#c58f52'); aR(g, x, y, w, 1, '#e0b070'); }
  for (let x = 8; x <= 388; x += 20) for (const y of [23, 238]) { aR(g, x - 1, y - 1, 6, 10, OUT); aR(g, x, y, 4, 8, '#c8462e'); aR(g, x, y, 4, 2, '#f6efdc'); }
  for (let y = 43; y < 232; y += 20) for (const x of [8, 387]) { aR(g, x - 1, y - 1, 7, 8, OUT); aR(g, x, y, 5, 6, '#c8462e'); aR(g, x, y, 5, 2, '#f6efdc'); }
}
function kmcSpriteMeule() {
  return daPixeliser('meule', 28, 26, g => {
    const D = (x, y, rx, ry, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.29); g.fill(); };
    D(14, 14, 14, 12, '#d9a82c'); D(14, 12, 13, 10, '#f0c440'); D(10, 9, 6, 4, '#ffe27a');
    g.fillStyle = '#b8861c'; for (let i = 0; i < 26; i++) g.fillRect(3 + hash2(i, 1, 41) * 21, 4 + hash2(i, 2, 41) * 18, 3, 1);
    g.fillStyle = '#c8462e'; g.fillRect(1, 15, 26, 2);
  });
}
function kmcSpriteTete(dir) {
  const k = ((Math.round(dir / (Math.PI / 8)) % 16) + 16) % 16;
  return daPixeliser('tete-chenille:' + k, 24, 24, g => {
    const D = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill(); };
    const an = k * Math.PI / 8, cx = 12, cy = 13, vx = Math.cos(an), vy = Math.sin(an);
    g.strokeStyle = '#2a4a1c'; g.lineWidth = 1.4;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 3, cy - 6); g.lineTo(cx + s * 7, cy - 12); g.stroke(); D(cx + s * 7, cy - 11, 2, '#ffd23f'); }
    D(cx, cy, 9.5, '#7acc52'); D(cx - 3, cy - 4, 3, '#a8e880');
    for (const s of [-1, 1]) {   // les yeux regardent où elle va
      const ex = cx + vx * 3.5 - vy * s * 3.8, ey = cy + vy * 3.5 + vx * s * 3.8;
      D(ex, ey, 2.8, '#ffffff'); D(ex + vx, ey + vy, 1.5, '#2a1c14');
    }
    D(cx + vx * 7.5, cy + vy * 7.5, 1.6, '#c8462e');
  });
}
function kmcSpriteAuto(c, gauche) {
  const col = ['#c8462e', '#4a86b8', '#8a5ac8'][c % 3], clair = ['#ff7a5a', '#7fb8e6', '#b890f0'][c % 3];
  return daPixeliser('auto:' + (c % 3) + (gauche ? 'g' : 'd'), 26, 24, g => {
    if (gauche) { g.translate(26, 0); g.scale(-1, 1); }
    const R = (x, y, w, h, coul) => { g.fillStyle = coul; g.fillRect(x, y, w, h); };
    R(4, 0, 2, 13, '#8a8f9a'); R(2, 0, 6, 2, '#ffd23f');   // la perche
    g.fillStyle = col; g.beginPath(); g.moveTo(2, 12); g.lineTo(18, 9); g.quadraticCurveTo(26, 10, 25, 19); g.lineTo(2, 19); g.fill();
    R(4, 12, 14, 2, clair); R(18, 7, 2, 5, '#2a1c14'); R(8, 8, 6, 5, '#f1cfae'); R(8, 6, 6, 3, '#5a3a22');
    R(0, 18, 26, 5, '#3a3a44'); R(2, 19, 22, 1, '#8a8f9a'); R(22, 14, 3, 2, '#ffe27a');
  });
}
