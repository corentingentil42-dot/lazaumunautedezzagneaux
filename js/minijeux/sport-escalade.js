/* ============================================================
   js/minijeux/sport-escalade.js — École, EPS, épreuve 2 « Le Mur d'escalade » : rebondir de prise en prise jusqu'à la cloche (façon Doodle Jump).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 2 — LE MUR D'ESCALADE. Le perso rebondit tout seul ; on le dirige en gardant le doigt là où on veut qu'il aille (ou flèches / QD).
   Prises : planches (normales), tapis bleus qui glissent, prises fêlées (cassent au rebond, se raccrochent après SPE.REPOUSSE s), mini-trampolines (grand saut). La caméra ne redescend jamais :
   tomber sous l'écran = une gourde vide, et on repart de la dernière planche solide. SPE.HAUT px à monter (= 30 m) : la cloche est tout en haut.
   Altitudes en px, vers le HAUT (0 = le tapis de départ) ; à l'écran : y = SPE.SOL - (altitude - caméra).
   ===================================================================== */
const SPE = { HAUT: 3000, G: 1400, V: 660, VT: 1050, VX: 440, L: 104, SOL: 440, MARGE: 18, REPOUSSE: 1.8 };

function speMur(rnd) {   // les prises, de bas en haut ; l'écart vertical reste toujours atteignable (saut normal ≈ 155 px)
  const p = [{ y: 0, x: 400, x0: 400, w: 720, type: 'tapis' }];
  let y = 0, x = 400, dernier = 'tapis';
  while (y < SPE.HAUT - 130) {
    const k = y / SPE.HAUT;
    y += 70 + rnd() * (28 + 16 * k);
    x = tnClamp(x + (rnd() < 0.5 ? -1 : 1) * (60 + rnd() * 180), 90, SP.W - 90);
    let type = 'planche';
    const r = rnd();
    if (y > 400 && r < 0.07) type = 'trampo';
    else if (k > 0.25 && r < 0.3) type = 'mobile';
    else if (k > 0.5 && r < 0.52 && dernier !== 'fele') type = 'fele';
    dernier = type;
    p.push({ y: Math.round(y), x: Math.round(x), x0: Math.round(x), w: type === 'trampo' ? 76 : Math.round(SPE.L - 24 * k), type, ph: rnd() * 6.28, casse: 0 });
  }
  p.push({ y: SPE.HAUT, x: 400, x0: 400, w: 720, type: 'sommet' });
  return p;
}

SP_ACTS.push({
  echec: { titre: 'PLOUF, SUR LE TAPIS…', msg: 'Trop de chutes du mur d\'escalade.' },
  num: 2, nom: 'Le Mur d\'escalade', sous: 'Jusqu\'à la cloche, tout en haut',
  tips: ['Tu rebondis tout seul. Garde le doigt (ou la souris cliquée) là où tu veux aller : le perso te suit. Au clavier : les flèches.',
         'Les prises fêlées cassent quand on rebondit dessus, les mini-trampolines te propulsent. Si tu tombes sous l\'écran, une gourde se vide.'],

  init(a, rnd) {
    a.plats = speMur(rnd);
    a.x = 400; a.alt = 0; a.vy = SPE.V; a.vx = 0; a.cam = 0; a.sur = a.plats[0]; a.t = 0; a.dir = 'down'; a.debris = []; a.banner = null; a.saut = 0;
  },
  entree() {},

  step(a, dt, sp) {
    a.t += dt;
    for (const p of a.plats) {
      if (p.type === 'mobile') p.x = tnClamp(p.x0 + Math.sin(a.t * 1.5 + p.ph) * 90, 70, SP.W - 70);
      if (p.casse > 0) p.casse = Math.max(0, p.casse - dt);   // une prise fêlée se raccroche au bout d'un moment (sinon on pouvait rester coincé dessous)
    }
    // la direction : les flèches d'abord, sinon le doigt
    const k = sp.keys;
    let cible = 0;
    if (k.arrowleft || k.q || k.a) cible = -SPE.VX;
    else if (k.arrowright || k.d) cible = SPE.VX;
    else if (sp.ptr.down) { const d = sp.ptr.x - a.x; cible = Math.abs(d) < 5 ? 0 : tnClamp(d * 9, -SPE.VX, SPE.VX); }
    a.vx += (cible - a.vx) * Math.min(1, dt * 16);
    a.dir = a.vx < -40 ? 'left' : (a.vx > 40 ? 'right' : 'up');
    const n = Math.ceil(dt * 120), h = dt / n;
    for (let i = 0; i < n; i++) {
      a.x = tnClamp(a.x + a.vx * h, 30, SP.W - 30);
      const avant = a.alt;
      a.vy -= SPE.G * h; a.alt += a.vy * h;
      if (a.vy < 0) for (const p of a.plats) {
        if (p.casse > 0 || avant < p.y || a.alt > p.y || Math.abs(a.x - p.x) > p.w / 2 + 14) continue;
        a.alt = p.y; a.saut = 0.18;
        a.vy = p.type === 'trampo' ? SPE.VT : SPE.V;
        Snd.play(p.type === 'trampo' ? 'boost' : 'step');
        if (p.type === 'fele') { p.casse = SPE.REPOUSSE; a.debris.push({ x: p.x, alt: p.y, w: p.w, v: 0 }); Snd.play('pose'); }
        if (p.type === 'planche' || p.type === 'tapis' || p.type === 'trampo') a.sur = p;
        if (p.type === 'trampo') tnBurst(sp, a.x, SPE.SOL - (p.y - a.cam), 14, '#ffd23f', 180, 0.5, 2);
        break;
      }
    }
    a.saut = Math.max(0, a.saut - dt);
    for (const d of a.debris) { d.v += 900 * dt; d.alt -= d.v * dt; }
    a.debris = a.debris.filter(d => d.alt > a.cam - 120);
    const camCible = Math.max(a.cam, a.alt - 210);
    a.cam += (camCible - a.cam) * Math.min(1, dt * 8);
    if (a.alt >= SPE.HAUT) { a.alt = SPE.HAUT; Snd.play('cloche2'); return 'win'; }
    if (SPE.SOL - (a.alt - a.cam) > SP.H + SPE.MARGE) return 'hit';
    return null;
  },
  onHit(a) {   // on repart de la dernière planche solide ; les prises fêlées se réparent
    const p = a.sur;
    a.x = p.x; a.alt = p.y; a.vy = SPE.V; a.vx = 0; a.cam = Math.max(0, p.y - 60); a.debris = [];
    for (const q of a.plats) q.casse = 0;
    a.banner = { text: 'Chute ! On repart de là.', t: 1.4, col: '#ffb3a8' };
  },
  pos(a) { return { x: a.x, y: tnClamp(SPE.SOL - (a.alt - a.cam), 80, 460) }; },

  draw(a, ctx, sp) {
    const Y = alt => Math.round((SPE.SOL - (alt - a.cam)) / 2) * 2;
    speFond(ctx, a.cam);
    // les repères de hauteur, tous les 5 m
    for (let m = 5; m < SPE.HAUT / 100; m += 5) {
      const y = Y(m * 100);
      if (y < 0 || y > SP.H) continue;
      for (let x = 70; x < SP.W - 40; x += 24) daR(ctx, x, y, 12, 2, 'rgba(255,246,221,0.45)');
      daTexte(ctx, m + ' m', 40, y, '#fff6dd', 2);
    }
    for (const p of a.plats) {
      const y = Y(p.y);
      if (y < -90 || y > SP.H + 20 || p.casse > 0) continue;
      spePrise(ctx, p, y, sp.time);
    }
    for (const d of a.debris) { const y = Y(d.alt); speMorceau(ctx, d.x - d.w / 4 - 6, y + 4, d.w / 2 - 4); speMorceau(ctx, d.x + d.w / 4 + 6, y + 14, d.w / 2 - 4); }
    spPerso(ctx, state.persoActif, a.x, Y(a.alt) + 2, 68, a.dir, Math.floor(a.t * 8), a.saut > 0);
    // le doigt : une petite flèche en bas montre où l'on va
    if (sp.ptr.down) { const x = Math.round(tnClamp(sp.ptr.x, 20, SP.W - 20) / 2) * 2; for (let i = 0; i < 5; i++) daR(ctx, x - 10 + i * 2, 492 - i * 4, 20 - i * 4, 4, i ? '#ffe38a' : OUT); }
  },
  drawHud(a, ctx) {   // la corde à droite : où on en est
    const f = tnClamp(a.alt / SPE.HAUT, 0, 1), h = 360;
    daCadre(ctx, SP.W - 30, 82, 14, h + 8, '#3a2a20', 4);
    const hp = Math.round(h * f / 2) * 2; daR(ctx, SP.W - 26, 86 + h - hp, 6, hp, '#ffd23f');
    daTexte(ctx, '♛', SP.W - 23, 70, '#ffe38a', 2);   // (plus bas que le coin : sur téléphone « Quitter » y mord)
  },
  hud(a) { return Math.floor(a.alt / 100) + ' / ' + (SPE.HAUT / 100) + ' m'; }
});

// le mur d'escalade : des panneaux de bois peints et leurs petites prises de couleur, qui défilent
function speFond(ctx, cam) {
  daR(ctx, 0, 0, SP.W, SP.H, '#c9a06a');
  const d = cam % 200;
  for (let j = -1; j < 4; j++) {
    const n = Math.floor(cam / 200) + 2 - j;   // numéro du panneau (stable quand on monte)
    const y = Math.round((j * 200 + d - 100) / 2) * 2;
    for (let i = 0; i < 5; i++) {
      const x = i * 160, h = hash2(i, n, 5);
      daR(ctx, x, y, 160, 200, h < 0.33 ? '#c9a06a' : h < 0.66 ? '#c29862' : '#d0a974');
      daR(ctx, x, y, 160, 2, '#8a6238'); daR(ctx, x, y, 2, 200, '#8a6238'); daR(ctx, x + 2, y + 2, 156, 2, '#e0bc88');
      for (const [bx, by] of [[10, 10], [146, 10], [10, 186], [146, 186]]) daR(ctx, x + bx, y + by, 4, 4, '#8a6238');
      for (let k = 0; k < 2; k++) {   // prises décoratives, toutes pâles : on ne s'y accroche pas
        const px = x + 24 + Math.floor(hash2(i * 7 + k, n, 9) * 56) * 2, py = y + 24 + Math.floor(hash2(i * 7 + k, n, 10) * 76) * 2;
        const col = ['#a9836a', '#8f9a86', '#8a92a8', '#b0946a'][Math.floor(hash2(i * 7 + k, n, 11) * 4)];
        daR(ctx, px, py, 14, 8, col); daR(ctx, px + 2, py - 2, 8, 2, col); daR(ctx, px + 4, py + 2, 4, 4, '#8a6238');
      }
    }
  }
}
function speMorceau(ctx, x, y, w) { daCadre(ctx, Math.round((x - w / 2) / 2) * 2, y, Math.round(w / 2) * 2, 14, '#b9a89a', 4); }
function spePrise(ctx, p, y, t) {
  const w = Math.round(p.w / 2) * 2, x = Math.round((p.x - w / 2) / 2) * 2;
  if (p.type === 'sommet') {   // le haut du mur : la poutre et la cloche
    daPlanche(ctx, x, y, w, 20, DA_THEMES.gym, true);
    const cx = 400, b = Math.round(Math.sin(t * 2) * 2) * 2;
    daR(ctx, cx - 2, y - 64, 4, 20, OUT);
    daCadre(ctx, cx - 14 + b, y - 48, 28, 30, '#ffd23f', 4); daCadre(ctx, cx - 22 + b, y - 24, 44, 14, '#ffd23f', 4); daR(ctx, cx - 4 + b, y - 10, 8, 8, '#d9951a');
    daR(ctx, cx - 10 + b, y - 44, 4, 18, '#fff0a8');
    return;
  }
  if (p.type === 'tapis') { daCadre(ctx, x, y, w, 26, '#4a86b8', 4); daR(ctx, x + 4, y + 4, w - 8, 4, '#7fb8e6'); return; }
  if (p.type === 'trampo') {
    daCadre(ctx, x + 6, y + 8, 10, 18, '#8a8f9a', 4); daCadre(ctx, x + w - 16, y + 8, 10, 18, '#8a8f9a', 4);
    daCadre(ctx, x, y, w, 14, '#c8462e', 4); daR(ctx, x + 8, y + 4, w - 16, 4, '#2f2420'); daR(ctx, x + 4, y + 4, 4, 4, '#ffd23f'); daR(ctx, x + w - 8, y + 4, 4, 4, '#ffd23f');
    return;
  }
  const col = p.type === 'mobile' ? ['#4a86b8', '#7fb8e6', '#2f5e88'] : (p.type === 'fele' ? ['#b9a89a', '#d8cbbf', '#8a7a6e'] : ['#e08a3c', '#ffb768', '#a85a20']);
  daCadre(ctx, x, y, w, 18, col[0], 4); daR(ctx, x + 4, y + 4, w - 8, 4, col[1]); daR(ctx, x + 4, y + 12, w - 8, 2, col[2]);
  daR(ctx, x + 12, y + 8, 4, 4, OUT); daR(ctx, x + w - 16, y + 8, 4, 4, OUT);
  if (p.type === 'fele') { const m = x + Math.round(w / 4) * 2; daR(ctx, m, y + 2, 2, 6, OUT); daR(ctx, m + 2, y + 8, 2, 4, OUT); daR(ctx, m - 2, y + 12, 2, 4, OUT); daR(ctx, m + 4, y + 10, 6, 2, OUT); }
  if (p.type === 'mobile') { const f = Math.floor(t * 4) % 2 * 2; daR(ctx, x - 10 - f, y + 8, 6, 2, '#fff6dd'); daR(ctx, x + w + 4 + f, y + 8, 6, 2, '#fff6dd'); }
}
