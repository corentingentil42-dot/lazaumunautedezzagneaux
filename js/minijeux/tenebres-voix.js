/* ============================================================
   js/minijeux/tenebres-voix.js — Ténèbres, acte III « La Voix » : esquive dans une boîte face à la Voix des Ténèbres, 4 épreuves, puis elle parle.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ACTE III — LA VOIX (inspirations : les combats d'Undertale, Touhou, Cuphead pour les attaques annoncées).
   Tout au fond du gouffre, la Voix des Ténèbres (celle du témoignage !) ne parle qu'à ceux qui lui tiennent tête. Tu déplaces une petite
   flamme dans une boîte ; elle t'envoie 4 épreuves, entrecoupées de répliques. Rien ne fait mal sans prévenir :
     1. La Pluie      — des gouttes d'ombre tombent du plafond (une sur cinq vise ta position)
     2. Les Faisceaux — des rayons horizontaux / verticaux : une ligne fine t'avertit, puis le rayon frappe
     3. Les Serpents  — deux serpents d'orbes en miroir, qui ondulent depuis la bouche de la Voix
     4. Le Grand Final— pluie plus calme + rayons plus vifs, tout ensemble
   La flamme est minuscule (rayon de touche VOIX.R, bien plus petit que son dessin) : l'esquive se joue au cheveu, mais c'est équitable.
   Un contact = une lanterne en moins, ~2 s d'invulnérabilité et les orbes proches disparaissent. Pendant les répliques, rien ne fait mal.
   Le scénario (VOIX_SCRIPT) liste les répliques et les épreuves dans l'ordre : on le modifie ici sans toucher au reste. Logique (voixStep)
   séparée du dessin (voixDraw / voixHud).
   ===================================================================== */
const VOIX = { BX: 250, BY: 254, BW: 300, BH: 206, V: 190, R: 5, INV: 1.9, RAYON_L: 30, BOSS_X: 400, BOSS_Y: 104 };
const VOIX_SCRIPT = [
  { t: 'dit', txt: 'Qui ose descendre jusque chez moi ? … Ah. Un Z\'Agneau. Plus personne n\'était venu depuis des mois.', dur: 4.2 },
  { t: 'pat', id: 'pluie', nom: 'I · La Pluie', dur: 9 },
  { t: 'dit', txt: 'Le noir, c\'est reposant, non ? Continue, je t\'en prie.', dur: 2.6 },
  { t: 'pat', id: 'faisceaux', nom: 'II · Les Faisceaux', dur: 10.5 },
  { t: 'dit', txt: 'Tu veux un indice ? Je les vends cher. Mais je suis joueur.', dur: 2.8 },
  { t: 'pat', id: 'serpents', nom: 'III · Les Serpents', dur: 10.5 },
  { t: 'dit', txt: 'Dernier tour. Après, j\'ai rendez-vous avec le Néant.', dur: 2.8 },
  { t: 'pat', id: 'choeur', nom: 'IV · Le Grand Final', dur: 11 },
  { t: 'dit', txt: '… Pas mal du tout. Approche. Je vais te dire ce que j\'ai vu, cette nuit-là.', dur: 4.6, fin: true }
];
const VOIX_NB_EPREUVES = VOIX_SCRIPT.filter(s => s.t === 'pat').length;

function voixInit(a, rnd, tn) {
  a.rnd = rnd; a.t = 0; a.i = 0; a.st = 0; a.acc = 0; a.n = 0; a.vt = 1.2; a.nv = 0;
  a.px = VOIX.BX + VOIX.BW / 2; a.py = VOIX.BY + VOIX.BH * 0.7; a.inv = 0;
  a.bullets = []; a.beams = []; a.fade = 1; a.main = 0; a.banner = null; a.epreuve = 0;
}
function voixRayon(a, o, c, warn) { a.beams.push({ o, c, warn, fire: 0.34, t: 0 }); Snd.play('beep'); }
function voixVolee(a, warn, mode) {
  const bx = VOIX.BX, by = VOIX.BY, rnd = a.rnd;
  const alea = (min, max, ref, ecart) => { let v; for (let i = 0; i < 12; i++) { v = min + rnd() * (max - min); if (Math.abs(v - ref) >= ecart) break; } return v; };
  if (mode === 'v') { voixRayon(a, 'v', a.px, warn); voixRayon(a, 'v', alea(bx + 18, bx + VOIX.BW - 18, a.px, 90), warn); }
  else if (mode === 'h') { voixRayon(a, 'h', a.py, warn); voixRayon(a, 'h', alea(by + 18, by + VOIX.BH - 18, a.py, 80), warn); }
  else { voixRayon(a, 'v', a.px, warn); voixRayon(a, 'h', a.py, warn); }
}
const VOIX_PAT = {
  pluie(a, dt, seg) {
    const k = a.st / seg.dur;
    if (a.st > seg.dur - 1.4) return;
    a.acc += dt;
    const iv = tnLerp(0.27, 0.17, k);
    while (a.acc >= iv) {
      a.acc -= iv; a.n++;
      const visee = a.n % 5 === 0;
      const x = visee ? tnClamp(a.px + (a.rnd() - 0.5) * 36, VOIX.BX + 10, VOIX.BX + VOIX.BW - 10) : VOIX.BX + 10 + a.rnd() * (VOIX.BW - 20);
      a.bullets.push({ x, y: VOIX.BY - 14, vx: 0, vy: tnLerp(125, 160, k), r: 7, k: 'goutte' });
    }
  },
  faisceaux(a, dt, seg) {
    a.vt -= dt;
    if (a.st > 0.5 && a.st < seg.dur - 1.7 && a.vt <= 0) { voixVolee(a, 0.95, ['v', 'h', 'vh'][a.nv++ % 3]); a.vt = 2.05; }
  },
  serpents(a, dt, seg) {
    const k = a.st / seg.dur;
    if (a.st > seg.dur - 1.6) return;
    a.acc += dt;
    const iv = 0.15, v = tnLerp(105, 125, k), cx = VOIX.BX + VOIX.BW / 2, y0 = VOIX.BY - 14;
    while (a.acc >= iv) {
      a.acc -= iv; a.n++;
      const ang = Math.PI / 2 + 1.0 * Math.sin(a.n * 0.19);
      a.bullets.push({ x: cx, y: y0, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, r: 5, k: 'orbe' });
      const ang2 = Math.PI - ang;   // le miroir
      a.bullets.push({ x: cx, y: y0, vx: Math.cos(ang2) * v, vy: Math.sin(ang2) * v, r: 5, k: 'orbe' });
    }
  },
  choeur(a, dt, seg) {
    const k = a.st / seg.dur;
    a.vt -= dt;
    if (a.st < seg.dur - 1.6) {
      a.acc += dt;
      const iv = 0.4;
      while (a.acc >= iv) {
        a.acc -= iv; a.n++;
        const x = (a.n % 3 === 0) ? tnClamp(a.px + (a.rnd() - 0.5) * 36, VOIX.BX + 10, VOIX.BX + VOIX.BW - 10) : VOIX.BX + 10 + a.rnd() * (VOIX.BW - 20);
        a.bullets.push({ x, y: VOIX.BY - 14, vx: 0, vy: 140, r: 7, k: 'goutte' });
      }
      if (a.st > 0.6 && a.vt <= 0) { voixVolee(a, 0.85, ['vh', 'v', 'h'][a.nv++ % 3]); a.vt = 2.3; }
    }
  }
};
function voixRayonActif(b) { return b.t >= b.warn && b.t < b.warn + b.fire; }
function voixStep(a, dt, keys, tn) {
  a.t += dt; a.st += dt;
  a.inv = Math.max(0, a.inv - dt);
  if (a.banner) a.banner.t -= dt;
  const d = tnDir(keys);
  if (d.x || d.y) { const l = Math.hypot(d.x, d.y); a.px += d.x / l * VOIX.V * dt; a.py += d.y / l * VOIX.V * dt; }
  a.px = tnClamp(a.px, VOIX.BX + 7, VOIX.BX + VOIX.BW - 7);
  a.py = tnClamp(a.py, VOIX.BY + 7, VOIX.BY + VOIX.BH - 7);
  const seg = VOIX_SCRIPT[a.i];
  if (seg.t === 'pat') VOIX_PAT[seg.id](a, dt, seg);
  if (seg.fin) {   // la Voix se dissout en lucioles pendant sa dernière réplique
    a.fade = 1 - tnClamp((a.st - 1.8) / (seg.dur - 1.8), 0, 1);
    if (a.fade < 1 && a.fade > 0) for (let i = 0; i < 2; i++) tn.parts.push({ x: VOIX.BOSS_X + (Math.random() - 0.5) * 150, y: VOIX.BOSS_Y + (Math.random() - 0.3) * 90, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 40, l: 0, m: 1.4, c: '#ffe27a', sz: 2, g: -10 });
  }
  for (let i = a.bullets.length - 1; i >= 0; i--) {
    const b = a.bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y > VOIX.BY + VOIX.BH + 40 || b.x < VOIX.BX - 40 || b.x > VOIX.BX + VOIX.BW + 40 || b.y < VOIX.BY - 80) a.bullets.splice(i, 1);
  }
  for (let i = a.beams.length - 1; i >= 0; i--) {
    const b = a.beams[i], avant = b.t; b.t += dt;
    if (avant < b.warn && b.t >= b.warn) Snd.play('zap');
    if (b.t > b.warn + b.fire + 0.25) a.beams.splice(i, 1);
  }
  let touche = false;
  if (seg.t === 'pat' && a.inv <= 0) {
    for (const b of a.bullets) if (Math.hypot(b.x - a.px, b.y - a.py) < b.r + VOIX.R) { touche = true; break; }
    if (!touche) for (const b of a.beams) if (voixRayonActif(b) && Math.abs((b.o === 'v' ? a.px : a.py) - b.c) < VOIX.RAYON_L / 2 + VOIX.R) { touche = true; break; }
  }
  a.main = tnLerp(a.main, a.beams.length ? 1 : 0, Math.min(1, dt * 6));
  if (a.st >= seg.dur) {
    a.i++; a.st = 0; a.acc = 0; a.n = 0; a.vt = 1.0; a.bullets.length = 0; a.beams.length = 0;
    if (a.i >= VOIX_SCRIPT.length) return 'win';
    if (VOIX_SCRIPT[a.i].t === 'pat') { a.epreuve++; Snd.play('go'); }
    else Snd.play('blip');
  }
  return touche ? 'hit' : null;
}
function voixOnHit(a, tn) {
  a.inv = VOIX.INV;
  a.bullets = a.bullets.filter(b => Math.hypot(b.x - a.px, b.y - a.py) > 75);
}

/* ---------- dessin ---------- */
function voixFond(g, a) {
  const f = g.createLinearGradient(0, 0, 0, 500); f.addColorStop(0, '#0a0517'); f.addColorStop(1, '#150a2c');
  g.fillStyle = f; g.fillRect(0, 0, 800, 500);
  for (let i = 0; i < 40; i++) {
    const x = tnHash(i, 7) * 800, y = tnHash(i, 8) * 330, tw = 0.2 + 0.25 * Math.sin(a.t * (1 + tnHash(i, 9) * 2) + i);
    g.fillStyle = 'rgba(190,160,255,' + tw.toFixed(2) + ')'; g.fillRect(x, y, 2, 2);
  }
  // deux colonnes de la salle en silhouette
  for (const x of [60, 740]) {
    g.fillStyle = '#0f0820'; g.fillRect(x - 34, 0, 68, 500);
    g.fillStyle = '#1a1038'; g.fillRect(x - 34, 0, 8, 500); g.fillStyle = '#07040f'; g.fillRect(x + 26, 0, 8, 500);
    for (let y = 40; y < 500; y += 70) { g.fillStyle = '#07040f'; g.fillRect(x - 34, y, 68, 4); }
  }
  // sol de brume
  for (let i = 0; i < 6; i++) tnHalo(g, ((i * 190 + a.t * 14) % 1000) - 100, 470, 120, '110,70,200', 0.1);
}
function voixBoss(g, a) {
  const cx = VOIX.BOSS_X, cy = VOIX.BOSS_Y, t = a.t, seg = VOIX_SCRIPT[Math.min(a.i, VOIX_SCRIPT.length - 1)];
  g.save(); g.globalAlpha = Math.max(0, a.fade);
  const colere = a.beams.length > 0 || (seg.t === 'pat' && seg.id === 'serpents');
  tnHalo(g, cx, cy, 230, colere ? '200,50,110' : '120,60,220', 0.34);
  const onde = (x) => Math.sin(t * 2.4 + x * 0.06) * 4;
  const cape = (k, col) => {   // la grande cape : dôme du capuchon, épaules, ourlet déchiqueté qui ondule
    g.fillStyle = col; g.beginPath();
    g.moveTo(cx - 104 * k, cy + 74 + 4 * k);
    g.lineTo(cx - 70 * k, cy - 6);
    g.quadraticCurveTo(cx - 54 * k, cy - 70 * k, cx, cy - 72 * k);
    g.quadraticCurveTo(cx + 54 * k, cy - 70 * k, cx + 70 * k, cy - 6);
    g.lineTo(cx + 104 * k, cy + 78 * k);
    for (let i = 0; i <= 10; i++) { const x = cx + 104 * k - i * 20.8 * k; g.lineTo(x, cy + 74 * k + (i % 2 ? 14 : -2) + onde(x)); }
    g.closePath(); g.fill();
  };
  cape(1.06, colere ? '#a8305f' : '#5a37b8'); cape(1, '#0b0519');
  // plis de la cape
  g.fillStyle = '#150a2c'; for (let i = -3; i <= 3; i++) g.fillRect(cx + i * 22 - 2, cy + 20, 4, 60);
  // visage dans le capuchon : un trou noir, deux yeux, une bouche
  tnEll(g, cx, cy - 12, 36, 42, '#020108');
  tnHalo(g, cx, cy - 12, 60, colere ? '255,60,100' : '170,120,255', 0.16);
  const ex = tnClamp((a.px - cx) / 50, -1, 1) * 3, ey = tnClamp((a.py - cy) / 160, -0.4, 1) * 3, ceil = colere ? '#ff5a78' : '#e4d4ff';
  for (const sx of [-15, 15]) { tnHalo(g, cx + sx, cy - 16, 24, colere ? '255,70,100' : '200,170,255', 0.6); tnEll(g, cx + sx, cy - 16, 7, 10, ceil); tnEll(g, cx + sx + ex, cy - 15 + ey, 3, 5, '#14082a'); }
  const parle = seg.t === 'dit' && a.fade > 0.2, ouv = parle ? 2 + Math.abs(Math.sin(a.t * 14)) * 7 : 1.5;
  g.fillStyle = ceil; g.beginPath(); g.moveTo(cx - 17, cy + 14); for (let i = 0; i <= 6; i++) g.lineTo(cx - 17 + i * 5.67, cy + 14 + (i % 2 ? ouv : 0)); g.lineTo(cx + 17, cy + 14); g.closePath(); g.fill();
  // mains flottantes : elles se lèvent quand un rayon se prépare
  for (const sg of [-1, 1]) {
    const hx = cx + sg * (138 + Math.sin(t * 1.6 + sg) * 8), hy = tnLerp(cy + 40 + Math.cos(t * 2 + sg) * 8, cy - 22, a.main);
    tnHalo(g, hx, hy, 46, colere ? '255,60,100' : '150,100,255', 0.35);
    tnDisc(g, hx, hy, 16, '#5a37b8'); tnDisc(g, hx, hy, 14, '#12082a');
    for (let f = -1; f <= 1; f++) { tnDisc(g, hx + f * 9, hy - 16 - (f === 0 ? 4 : 0), 5, '#12082a'); }
    tnRect(g, hx - 3, hy - 3, 6, 6, ceil);
  }
  g.restore();
}
function voixBoite(g, a) {
  const { BX, BY, BW, BH } = VOIX;
  g.fillStyle = 'rgba(2,1,8,0.9)'; g.fillRect(BX, BY, BW, BH);
  tnHalo(g, BX + BW / 2, BY + BH / 2, 230, '110,70,200', 0.12);
  g.strokeStyle = '#7a5fd0'; g.lineWidth = 8; g.strokeRect(BX - 4, BY - 4, BW + 8, BH + 8);
  g.strokeStyle = '#e4d4ff'; g.lineWidth = 4; g.strokeRect(BX, BY, BW, BH);
  for (const [x, y] of [[BX, BY], [BX + BW, BY], [BX, BY + BH], [BX + BW, BY + BH]]) tnRect(g, x - 6, y - 6, 12, 12, '#ffd76b');
}
function voixRayons(g, a) {
  const { BX, BY, BW, BH } = VOIX;
  for (const b of a.beams) {
    const v = b.o === 'v', x0 = v ? b.c - VOIX.RAYON_L / 2 : BX, y0 = v ? BY : b.c - VOIX.RAYON_L / 2, w = v ? VOIX.RAYON_L : BW, h = v ? BH : VOIX.RAYON_L;
    if (b.t < b.warn) {   // annonce : ligne fine qui clignote de plus en plus vite, avec des « ! » aux deux bouts
      const k = b.t / b.warn, on = Math.floor(b.t * (6 + 14 * k)) % 2 === 0;
      g.fillStyle = 'rgba(255,110,150,' + (0.25 + 0.5 * k).toFixed(2) + ')';
      if (v) g.fillRect(b.c - 2, BY, 4, BH); else g.fillRect(BX, b.c - 2, BW, 4);
      if (on) { g.fillStyle = '#ff6e96'; if (v) { g.fillRect(b.c - 3, BY - 22, 6, 12); g.fillRect(b.c - 3, BY - 7, 6, 5); } else { g.fillRect(BX - 22, b.c - 3, 12, 6); g.fillRect(BX - 7, b.c - 3, 5, 6); } }
      g.fillStyle = 'rgba(255,110,150,' + (0.06 + 0.12 * k).toFixed(2) + ')'; g.fillRect(x0, y0, w, h);   // la zone qui va être frappée, de plus en plus visible
    } else if (b.t < b.warn + b.fire) {
      tnHalo(g, v ? b.c : BX + BW / 2, v ? BY + BH / 2 : b.c, 200, '255,200,230', 0.25);
      g.fillStyle = '#b13fd8'; g.fillRect(x0 - 4, y0 - (v ? 0 : 4), w + (v ? 8 : 0), h + (v ? 0 : 8));
      g.fillStyle = '#ffd1ea'; g.fillRect(x0, y0, w, h);
      g.fillStyle = '#fff'; if (v) g.fillRect(b.c - 5, y0, 10, h); else g.fillRect(x0, b.c - 5, w, 10);
    } else {
      const k = 1 - (b.t - b.warn - b.fire) / 0.25; g.globalAlpha = Math.max(0, k) * 0.7; g.fillStyle = '#ffd1ea';
      if (v) g.fillRect(b.c - 4 * k, y0, 8 * k, h); else g.fillRect(x0, b.c - 4 * k, w, 8 * k); g.globalAlpha = 1;
    }
  }
}
function voixBalles(g, a) {
  for (const b of a.bullets) {
    if (b.k === 'goutte') {
      tnHalo(g, b.x, b.y, 26, '170,90,255', 0.4);
      g.fillStyle = '#7a3fd6'; g.beginPath(); g.moveTo(b.x, b.y - 14); g.quadraticCurveTo(b.x + 11, b.y + 2, b.x, b.y + 9); g.quadraticCurveTo(b.x - 11, b.y + 2, b.x, b.y - 14); g.fill();
      g.fillStyle = '#1b0b3a'; g.beginPath(); g.moveTo(b.x, b.y - 10); g.quadraticCurveTo(b.x + 8, b.y + 2, b.x, b.y + 6); g.quadraticCurveTo(b.x - 8, b.y + 2, b.x, b.y - 10); g.fill();
      tnRect(g, b.x - 3, b.y - 2, 2, 3, '#e4d4ff');
    } else {
      tnHalo(g, b.x, b.y, 24, '255,90,160', 0.5);
      tnDisc(g, b.x, b.y, b.r + 2, '#ff5a9e'); tnDisc(g, b.x, b.y, b.r - 1, '#ffd1ea');
    }
  }
}
function voixFlamme(g, a) {
  if (a.inv > 0 && Math.floor(a.t * 14) % 2 === 0) return;
  const x = a.px, y = a.py, f = 0.9 + 0.1 * Math.sin(a.t * 18);
  tnHalo(g, x, y, 46, '255,190,90', 0.45);
  g.fillStyle = '#ff9d3a'; g.beginPath(); g.moveTo(x, y - 12 * f); g.quadraticCurveTo(x + 9, y + 1, x, y + 8); g.quadraticCurveTo(x - 9, y + 1, x, y - 12 * f); g.fill();
  g.fillStyle = '#ffe27a'; g.beginPath(); g.moveTo(x, y - 7 * f); g.quadraticCurveTo(x + 5, y + 2, x, y + 6); g.quadraticCurveTo(x - 5, y + 2, x, y - 7 * f); g.fill();
  tnRect(g, x - 1, y - 1, 2, 3, '#fff');
}
function voixDraw(a, g, tn) {
  voixFond(g, a);
  voixBoss(g, a);
  voixBoite(g, a);
  voixRayons(g, a);
  voixBalles(g, a);
  voixFlamme(g, a);
}
function voixHud(a, ctx, tn) {
  const seg = VOIX_SCRIPT[Math.min(a.i, VOIX_SCRIPT.length - 1)];
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (seg.t === 'dit' && tn.phase === 'play') {
    const x = 100, y = 172, w = 600, h = 74;
    ctx.fillStyle = 'rgba(10,5,24,0.9)'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#8a6cf0'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = '#ffd76b'; ctx.fillRect(x + 12, y - 11, 92, 22); ctx.fillStyle = '#1a1020'; ctx.font = 'bold 14px sans-serif'; ctx.fillText('LA VOIX', x + 58, y);
    ctx.font = '21px sans-serif'; ctx.textAlign = 'left';
    const n = Math.floor(a.st * 42), texte = seg.txt.slice(0, n), lignes = tnWrap(ctx, seg.txt, w - 36);
    let y2 = y + 28 - (lignes.length > 1 ? 12 : 0), reste = n;
    for (const l of lignes) { const part = l.slice(0, Math.max(0, reste)); ctx.fillStyle = '#fff6dd'; ctx.fillText(part, x + 18, y2); reste -= l.length + 1; y2 += 28; }
  } else if (seg.t === 'pat' && a.st < 2) {
    ctx.globalAlpha = Math.min(1, (2 - a.st) * 1.6) * Math.min(1, a.st * 4);
    ctx.font = 'bold 32px sans-serif'; ctx.shadowColor = '#8a5cff'; ctx.shadowBlur = 16;
    tnTexte(ctx, '— ' + seg.nom + ' —', 400, 220, '#e4d4ff');
  }
  ctx.restore();
}

TN_ACTS[2] = {
  num: 'III', nom: 'La Voix',
  sous: 'Tout au fond, quelqu\'un t\'attendait.',
  tips: ['Déplace ta petite flamme dans la boîte et esquive tout ce qui tombe, tire ou clignote. Les rayons sont toujours annoncés par une ligne rose.', '4 épreuves. Entre deux, la Voix parle : rien ne peut te toucher.'],
  init: voixInit, step: voixStep, onHit: voixOnHit, pos: a => ({ x: a.px, y: a.py }), draw: voixDraw,
  hud: a => 'Épreuve ' + Math.min(a.epreuve, VOIX_NB_EPREUVES) + ' / ' + VOIX_NB_EPREUVES, drawHud: voixHud
};
