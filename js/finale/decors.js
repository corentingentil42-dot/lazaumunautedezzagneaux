/* ============================================================
   js/finale/decors.js — Le Procès du Cookie Sacré : dessins (Grizonnet, les suspects, Naomi, la grand-mère), décors, le cookie, images facultatives.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   Tout est dessiné dans le code, dans la même DA que le hub (contour #1e1612, gros pixels, lumière en haut à gauche).
   IMAGES FACULTATIVES (voir PROMPTS-IMAGES.md) : si elles existent, elles remplacent le dessin.
     assets/finale/grizonnet.png           Grizonnet en pied, fond transparent
     assets/finale/grizonnet-portrait.png  son visage, carré
     assets/finale/photo.jpg               la photo de la bande (la toute dernière image du jeu)
   ===================================================================== */
const FIN_IMG = {};
function finImage(nom) {   // l'image facultative assets/finale/<nom> si elle est chargée, sinon null
  let e = FIN_IMG[nom];
  if (!e) {
    e = FIN_IMG[nom] = { ok: false, img: new Image() };
    e.img.onload = () => { e.ok = true; };
    e.img.src = 'assets/finale/' + nom;
  }
  return e.ok ? e.img : null;
}

/* ---------- les personnages dessinés (grille de 40 × 56, pieds en y = 55, centre x = 20) ---------- */
function finPinceau(g, k) {   // toutes les formes ont leur contour sombre, comme les sprites
  const r = v => Math.round(v * k);
  return {
    R(x, y, w, h, col, sansBord) {
      const X = r(x), Y = r(y), W = Math.max(1, r(x + w) - X), H = Math.max(1, r(y + h) - Y);
      if (!sansBord) { aR(g, X - 1, Y, W + 2, H, OUT); aR(g, X, Y - 1, W, H + 2, OUT); }
      aR(g, X, Y, W, H, col);
    },
    E(cx, cy, rx, ry, col, sansBord) {
      if (!sansBord) aEll(g, r(cx), r(cy), r(rx) + 1, r(ry) + 1, OUT);
      aEll(g, r(cx), r(cy), Math.max(0, r(rx)), Math.max(0, r(ry)), col);
    },
    L(x0, y0, x1, y1, ep, col) {
      const t = Math.max(1, r(ep));
      aLine(g, r(x0) - 1, r(y0) - 1, r(x1) - 1, r(y1) - 1, t + 2, OUT); aLine(g, r(x0), r(y0), r(x1), r(y1), t, col);
    }
  };
}

const FIN_LOOKS = {
  griz:    { peau: '#f0c29a', cheveux: '#3b2a20', coupe: 'courte', barbe: '#4a3426', lunettes: 'rect', haut: '#5c7050', col: '#f2efe4', cravate: '#b4472e', bas: '#8a765a', chaussures: '#4a3020', craie: true },
  gloagen: { peau: '#f2c49c', cheveux: '#7a5636', coupe: 'ondulee', barbe: '#8a6440', haut: '#4a78a8', tablier: '#f3ecd8', bas: '#5a5060', chaussures: '#3a2c24', sourire: true },
  papa:    { peau: '#e9b58c', coupe: 'chauve', barbe: '#2e241c', lunettes: 'rect', haut: '#2e2c36', bas: '#4a5a78', chaussures: '#e8e4dc', livre: true, bougon: true, costaud: true },
  naomi:   { peau: '#f4c8a4', cheveux: '#4a2e1e', coupe: 'longue', lunettes: 'grosses', haut: '#ef8fb0', bas: '#5a78a8', chaussures: '#f0ece4', sourire: true },
  mamie:   { peau: '#f0c6a6', cheveux: '#e8e4ee', coupe: 'chignon', lunettes: 'rondes', haut: '#8a6aa8', tablier: '#f6e6d0', bas: '#6a5a78', chaussures: '#4a3a34', sourire: true },
  petit:   { peau: '#f4c8a4', cheveux: '#3b2a20', coupe: 'bol', lunettes: 'rondes', haut: '#d86a50', rayures: '#f6e6d0', bas: '#4a68a0', chaussures: '#f0ece4', sourire: true },
  autre:   { peau: '#b8b4c0', cheveux: '#6a6678', coupe: 'courte', haut: '#7a768a', bas: '#5a586a', chaussures: '#4a4858' }
};

// pose : '' | 'pointe' | 'ecrit' | 'crie' | 'triste' | 'sonne' | 'lunettes' | 'content'
function finDessinePerso(g, k, qui, pose) {
  const o = FIN_LOOKS[qui] || FIN_LOOKS.autre, p = finPinceau(g, k);
  const baisse = pose === 'triste' ? 3 : 0, cx = 20, cy = 17 + baisse;
  // cheveux longs : derrière le corps
  if (o.coupe === 'longue') { p.E(cx, cy + 6, 14, 17, o.cheveux); p.E(cx + 12, cy + 14, 4, 9, o.cheveux); }
  // jambes et chaussures
  p.R(13, 42, 6, 10, o.bas); p.R(21, 42, 6, 10, o.bas);
  p.R(11, 51, 8, 4, o.chaussures); p.R(21, 51, 8, 4, o.chaussures);
  // buste
  const lg = o.costaud ? 24 : 20, x0 = cx - lg / 2;
  p.R(x0, 29 + baisse / 2, lg, 15 - baisse / 2, o.haut);
  p.R(x0, 29 + baisse / 2, 2, 14, cLight(o.haut, 0.25), true); p.R(x0 + lg - 3, 30 + baisse / 2, 3, 13, cDark(o.haut, 0.22), true);
  if (o.rayures) { p.R(x0, 34, lg, 2, o.rayures, true); p.R(x0, 39, lg, 2, o.rayures, true); }
  if (o.col) { p.R(16, 29, 8, 6, o.col, true); p.R(18.5, 30, 3, 11, o.cravate, true); p.R(19, 41, 2, 2, o.cravate, true); }
  if (o.tablier) { p.R(13, 34, 14, 14, o.tablier); p.R(15, 30, 2, 5, o.tablier, true); p.R(23, 30, 2, 5, o.tablier, true); p.R(16, 40, 8, 4, cDark(o.tablier, 0.12), true); if (qui === 'gloagen') { p.R(15, 36, 3, 2, '#ffffff', true); p.R(22, 45, 4, 2, '#ffffff', true); } }
  // bras
  const gauche = x0 - 4, droite = x0 + lg;
  const main = (x, y) => p.E(x, y, 2.4, 2.4, o.peau);
  if (pose === 'pointe') {
    p.R(gauche, 30, 4, 12, o.haut); main(gauche + 2, 43);
    p.L(droite, 33, droite + 8, 24, 4, o.haut); main(droite + 10, 23);
  } else if (pose === 'ecrit') {
    p.L(gauche + 3, 32, gauche - 4, 22, 4, o.haut); main(gauche - 4, 20);
    p.L(droite + 1, 32, droite + 7, 18, 4, o.haut); main(droite + 8, 16);
    p.R(droite + 7, 11, 3, 6, '#ffffff');
  } else if (pose === 'crie' || pose === 'content') {
    p.L(gauche + 3, 32, gauche - 5, 23, 4, o.haut); main(gauche - 5, 22);
    p.L(droite + 1, 32, droite + 6, 23, 4, o.haut); main(droite + 7, 22);
  } else {
    p.R(gauche, 30, 4, 12, o.haut); main(gauche + 2, 43);
    p.R(droite, 30, 4, 12, o.haut); main(droite + 2, 43);
    if (o.craie) p.R(droite + 1, 45, 3, 5, '#ffffff');
  }
  if (o.livre) { p.R(21, 34, 13, 11, '#c0392b'); p.R(23, 36, 9, 2, '#ffd76b', true); p.R(26, 39, 3, 4, '#ffd76b', true); p.E(22, 41, 2.4, 2.4, o.peau); }
  // oreilles et tête
  p.E(cx - 12, cy + 2, 2.2, 3, o.peau); p.E(cx + 12, cy + 2, 2.2, 3, o.peau);
  p.E(cx, cy, 12, 12.5, o.peau);
  p.E(cx - 5, cy - 4, 3, 3, cLight(o.peau, 0.18), true);
  // cheveux (devant)
  const h = o.cheveux;
  if (o.coupe === 'chauve') { p.E(cx - 5, cy - 8, 3, 1.6, '#ffffff', true); }
  else if (o.coupe === 'courte') {
    p.E(cx, cy - 8.5, 11.5, 5, h); p.R(cx - 12, cy - 9, 4, 9, h, true); p.R(cx + 8, cy - 9, 4, 9, h, true);
    p.E(cx - 4, cy - 10, 6, 2.6, h, true); p.L(cx - 2, cy - 12, cx + 4, cy - 9, 1, cLight(h, 0.2));
  } else if (o.coupe === 'ondulee') {
    p.E(cx, cy - 9, 12, 5.5, h); for (const dx of [-9, -3, 3, 9]) p.E(cx + dx, cy - 10 + Math.abs(dx) / 5, 3.6, 3.2, h);
    p.R(cx - 12, cy - 8, 3, 8, '#b0a89c', true); p.R(cx + 9, cy - 8, 3, 8, '#b0a89c', true);
  } else if (o.coupe === 'longue') {
    p.E(cx, cy - 8, 12.5, 6, h); p.R(cx - 13, cy - 8, 4, 16, h, true); p.R(cx + 9, cy - 8, 4, 16, h, true); p.E(cx - 3, cy - 8, 8, 3.4, h, true);
  } else if (o.coupe === 'chignon') {
    p.E(cx, cy - 14, 6, 5, h); p.E(cx, cy - 8, 12.5, 6, h); p.R(cx - 12.5, cy - 8, 4, 8, h, true); p.R(cx + 8.5, cy - 8, 4, 8, h, true); p.L(cx - 3, cy - 16, cx + 2, cy - 13, 1, '#ffffff');
  } else if (o.coupe === 'bol') {
    p.E(cx, cy - 7, 13, 7, h); p.R(cx - 13, cy - 7, 26, 4, h, true); p.R(cx - 13, cy - 6, 4, 9, h, true); p.R(cx + 9, cy - 6, 4, 9, h, true);
  }
  // barbe
  if (o.barbe) {
    const b = o.barbe, gros = qui === 'gloagen';
    p.E(cx, cy + 8.5, gros ? 10 : 8.5, gros ? 6 : 4.6, b);
    p.R(cx - 11, cy + 2, 3, 7, b, true); p.R(cx + 8, cy + 2, 3, 7, b, true);
    p.R(cx - 5, cy + 5, 10, 2, b, true);
  }
  // yeux
  const yy = cy + 1;
  if (pose === 'sonne') {
    for (const ex of [cx - 5, cx + 5]) { p.L(ex - 2, yy - 2, ex + 2, yy + 2, 1, '#2a1c14'); p.L(ex + 2, yy - 2, ex - 2, yy + 2, 1, '#2a1c14'); }
  } else if (pose === 'triste') {
    p.R(cx - 7, yy, 4, 1.4, '#2a1c14', true); p.R(cx + 3, yy, 4, 1.4, '#2a1c14', true);
    p.R(cx - 6, yy + 3, 2, 4, '#8fd0ff', true);
  } else {
    p.R(cx - 6, yy - 1.5, 2.4, 3.6, '#2a1c14', true); p.R(cx + 3.6, yy - 1.5, 2.4, 3.6, '#2a1c14', true);
    p.R(cx - 6, yy - 1.5, 1, 1, '#ffffff', true); p.R(cx + 3.6, yy - 1.5, 1, 1, '#ffffff', true);
  }
  if (o.bougon || pose === 'crie') { p.L(cx - 8, yy - 5, cx - 3, yy - 3.5, 1.4, '#2a1c14'); p.L(cx + 8, yy - 5, cx + 3, yy - 3.5, 1.4, '#2a1c14'); }
  // lunettes
  if (o.lunettes) {
    const brille = pose === 'lunettes', cadre = o.lunettes === 'grosses' ? '#2a1a22' : '#22222c';
    const lw = o.lunettes === 'grosses' ? 9 : 7.6, lh = o.lunettes === 'grosses' ? 8 : 6.4;
    for (const s of [-1, 1]) {
      const x = cx + s * 5.2 - lw / 2, y = yy - lh / 2;
      p.R(x, y, lw, 1.2, cadre, true); p.R(x, y + lh - 1.2, lw, 1.2, cadre, true);
      p.R(x, y, 1.2, lh, cadre, true); p.R(x + lw - 1.2, y, 1.2, lh, cadre, true);
      if (brille) { p.R(x + 1, y + 1, lw - 2, lh - 2, '#eaf8ff', true); p.L(x + 1, y + lh - 2, x + lw - 3, y + 1, 1.6, '#8fd0ff'); }
    }
    p.R(cx - 1.4, yy - 1, 2.8, 1.2, cadre, true);
  }
  // bouche
  const by = cy + 7.5;
  if (pose === 'crie') { p.E(cx, by + 0.5, 3.4, 2.6, '#7a2a24'); }
  else if (pose === 'sonne') { p.R(cx - 3, by, 6, 2, '#7a2a24', true); p.R(cx, by + 1, 3, 3, '#ff8aa0'); }
  else if (pose === 'triste' || o.bougon) { p.R(cx - 2.5, by, 5, 1.4, '#7a2a24', true); p.R(cx - 3.5, by + 1, 1.4, 1.4, '#7a2a24', true); p.R(cx + 2.1, by + 1, 1.4, 1.4, '#7a2a24', true); }
  else if (o.sourire || pose === 'content' || pose === 'lunettes') { p.R(cx - 3.5, by, 7, 2.4, '#ffffff'); p.R(cx - 4.5, by - 1, 1.4, 1.4, '#7a2a24', true); p.R(cx + 3.1, by - 1, 1.4, 1.4, '#7a2a24', true); }
  else { p.R(cx - 2.5, by, 5, 1.4, '#7a2a24', true); }
}

// Dessine un personnage « à dessiner » : (x, pieds) = entre ses pieds, h = hauteur voulue en unités d'écran.
function finPerso(ctx, qui, x, pieds, h, pose, retourne) {
  pose = pose || '';
  const img = qui === 'griz' ? finImage('grizonnet.png') : null;
  const lisse = ctx.imageSmoothingEnabled;
  if (img) {
    const w = h * img.naturalWidth / img.naturalHeight;
    ctx.save(); ctx.translate(Math.round(x), Math.round(pieds)); if (retourne) ctx.scale(-1, 1);
    if (pose === 'sonne') ctx.rotate(0.14); else if (pose === 'triste') ctx.scale(1, 0.88);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(img, -w / 2, -h, w, h); ctx.restore(); ctx.imageSmoothingEnabled = lisse;
    return;
  }
  const hA = Math.max(20, Math.round(h / 2)), k = hA / 56;
  const marge = Math.round(12 * k), c = daPixeliser('fin:' + qui + ':' + pose + ':' + hA, Math.round(40 * k) + 2 * marge, hA + 2, g => {
    g.translate(marge, 1); finDessinePerso(g, k, qui, pose);
  }, false);
  ctx.save(); ctx.translate(Math.round(x / 2) * 2, Math.round(pieds / 2) * 2); if (retourne) ctx.scale(-1, 1);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(c, -c.width, -c.height * 2 + 2, c.width * 2, c.height * 2);
  ctx.restore(); ctx.imageSmoothingEnabled = lisse;
}
// N'importe quel acteur : un pote (son sprite du hub) ou un personnage dessiné.
function finActeur(ctx, id, x, pieds, h, dir, frame, bouge, pose) {
  if (FIN_LOOKS[id] && id !== 'naomi') { finPerso(ctx, id, x, pieds, h, pose); return; }
  if (daPerso(ctx, id, x, pieds, h, dir || 'down', frame || 0, !!bouge)) return;
  finPerso(ctx, FIN_LOOKS[id] ? id : 'autre', x, pieds, h, pose);
}
// Le portrait d'une réplique (carré de côté s)
function finPortrait(ctx, qui, x, y, s) {
  if (PERSONNAGES.some(p => p.id === qui)) { amTuile(ctx, qui, x, y, s); return; }
  daCadre(ctx, x, y, s, s, '#3a2a4a', 2); daR(ctx, x + 4, y + 4, s - 8, s - 8, qui === 'mamie' || qui === 'petit' ? '#c9a878' : '#5a4a7a');
  const img = qui === 'griz' ? (finImage('grizonnet-portrait.png') || null) : null;
  if (img) { const l = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = true; ctx.drawImage(img, x + 4, y + 4, s - 8, s - 8); ctx.imageSmoothingEnabled = l; return; }
  if (qui === 'suspect') qui = 'autre';
  ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, s - 8, s - 8); ctx.clip();
  finPerso(ctx, qui, x + s / 2, y + s * 1.84, s * 1.9, '');
  ctx.restore();
}

/* ---------- le cookie et sa boîte ---------- */
function finCookie(ctx, x, y, r) {
  daDisque(ctx, x, y, r + 2, OUT); daDisque(ctx, x, y, r, '#c98a44'); daDisque(ctx, x - r * 0.2, y - r * 0.25, r * 0.6, '#dda65a');
  for (const [dx, dy] of [[-0.45, -0.2], [0.3, -0.45], [0.1, 0.15], [-0.2, 0.5], [0.5, 0.3]]) daDisque(ctx, x + dx * r, y + dy * r, Math.max(2, r * 0.16), '#4a2a18');
}
function finBoite(ctx, x, y, ouverte) {   // (x, y) = milieu du bas
  if (ouverte) { daCadre(ctx, x - 40, y - 66, 80, 18, '#e8b93a', 2); daR(ctx, x - 36, y - 62, 72, 4, '#ffe38a'); finCookie(ctx, x, y - 36, 16); }
  daCadre(ctx, x - 42, y - 34, 84, 34, '#e8b93a', 2);
  daR(ctx, x - 38, y - 30, 76, 4, '#ffe38a'); daR(ctx, x - 8, y - 34, 16, 34, '#b4472e'); daR(ctx, x - 6, y - 32, 4, 30, '#d86a50'); daR(ctx, x - 38, y - 8, 76, 4, '#b8861c');
}
// Le Grand Feu : des bûches et des pierres, et les flammes s'il est allumé
function finFeu(ctx, x, y, t, allume, force) {
  daOvale(ctx, x, y + 4, 52, 14, 'rgba(0,0,0,0.3)');
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, px = x + Math.cos(a) * 40, py = y + Math.sin(a) * 10; daDisque(ctx, px, py, 8, OUT); daDisque(ctx, px, py, 6, i % 2 ? '#9a9a9f' : '#808086'); }
  daTrait(ctx, x - 26, y + 6, x + 24, y - 12, 10, OUT); daTrait(ctx, x - 24, y + 5, x + 22, y - 12, 6, '#6b4226');
  daTrait(ctx, x - 24, y - 12, x + 26, y + 6, 10, OUT); daTrait(ctx, x - 22, y - 12, x + 24, y + 5, 6, '#7d4f2c');
  if (!allume) return;
  const f = force == null ? 1 : force;
  daOvale(ctx, x, y - 26, 110 * f, 78 * f, 'rgba(255,160,60,0.10)'); daOvale(ctx, x, y - 26, 70 * f, 52 * f, 'rgba(255,170,60,0.14)');
  [[-18, 46, 14], [-9, 66, 16], [0, 86, 18], [9, 62, 16], [18, 42, 12]].forEach(([ox, hh, ww], i) => {
    const h = (hh + Math.sin(t * 7 + i * 1.9) * 9) * f;
    for (let r = 0; r < h; r += 4) {
      const k = r / h, w = Math.max(2, Math.round(ww * (1 - Math.pow(k, 1.4)) / 2) * 2), sx = x + ox + Math.round(Math.sin(t * 4 + i + k * 3) * 3 * k) * 2;
      daR(ctx, sx - w, y - r, w * 2, 4, '#d9531e');
      if (w > 4) daR(ctx, sx - w + 4, y - r, (w - 4) * 2, 4, '#ff9e2c');
      if (w > 8 && k < 0.75) daR(ctx, sx - w + 8, y - r, (w - 8) * 2, 4, '#ffd76b');
      if (w > 12 && k < 0.45) daR(ctx, sx - w + 12, y - r, (w - 12) * 2, 4, '#fff3b0');
    }
  });
  for (let i = 0; i < 14; i++) { const k = (t * 0.6 + i * 0.173) % 1; daR(ctx, Math.round((x + Math.sin(t * 2 + i * 2.3) * (10 + k * 40)) / 2) * 2, Math.round((y - 30 - k * 150 * f) / 2) * 2, 4, 4, k < 0.6 ? '#ffe28f' : '#ff963c'); }
}

/* ---------- les décors (peints en 400 × 250 ; 1 pixel d'art = 2 unités) ---------- */
function finSapin(g, x, y, h, col) {
  aR(g, x - 2, y - 6, 4, 8, '#2a1c14');
  for (let i = 0; i < 3; i++) { const base = y - 6 - i * h * 0.24, l = h * (0.36 - i * 0.08); for (let r = 0; r < h * 0.34; r++) aR(g, Math.round(x - l * (1 - r / (h * 0.34))), Math.round(base - r), Math.round(2 * l * (1 - r / (h * 0.34))) + 1, 1, col); }
}
function finPeindrePlace(g, nuit) {
  const ciel = nuit ? ['#0f1230', '#161a3e', '#1f2450', '#2b3062'] : ['#6a5a9a', '#a86a8a', '#e08a6a', '#f4b66a'];
  ciel.forEach((c, i) => aR(g, 0, i * 22, 400, 22, c));
  for (let i = 1; i < 4; i++) for (let x = (i % 2) * 2; x < 400; x += 4) aR(g, x, i * 22 - 1, 2, 2, ciel[i]);
  if (nuit) {
    for (let i = 0; i < 70; i++) aR(g, Math.floor(hash2(i, 1, 41) * 400), Math.floor(hash2(i, 2, 41) * 70), 1, 1, hash2(i, 3, 41) > 0.7 ? '#fff6dd' : '#9aa8d8');
    aDisc(g, 344, 26, 13, '#f4f0d8'); aDisc(g, 340, 23, 3, '#d8d2b8'); aDisc(g, 349, 31, 2, '#d8d2b8');
  } else { aDisc(g, 60, 74, 16, '#ffd98a'); }
  const foret = nuit ? '#10202c' : '#3f5a3a';
  for (let i = 0; i < 34; i++) finSapin(g, i * 12.4 + hash2(i, 5, 9) * 6, 96, 26 + hash2(i, 6, 9) * 16, i % 2 ? foret : cDark(foret, 0.2));
  const herbe = nuit ? '#24423a' : '#69a84e';
  aR(g, 0, 94, 400, 156, herbe);
  for (let i = 0; i < 500; i++) { const x = Math.floor(hash2(i, 7, 3) * 400), y = 96 + Math.floor(hash2(i, 8, 3) * 150); aR(g, x, y, 2, 1, cLight(herbe, 0.12)); aR(g, x, y + 1, 1, 1, cDark(herbe, 0.15)); }
  // la place pavée
  const pave = nuit ? '#6e6a78' : '#d8c59a', joint = nuit ? '#54505e' : '#b49d72';
  aEll(g, 200, 168, 196, 66, OUT); aEll(g, 200, 168, 194, 64, joint);
  for (let y = 106, k = 0; y < 232; y += 6, k++) {
    const dy = (y + 3 - 168) / 62, w = Math.abs(dy) < 1 ? Math.floor(192 * Math.sqrt(1 - dy * dy)) : 0;
    for (let x = 200 - w + (k % 2) * 6; x + 10 < 200 + w; x += 12) { aR(g, x, y, 11, 5, pave); aR(g, x, y, 11, 1, cLight(pave, 0.16)); }
  }
  // les lampadaires et les bancs
  for (const x of [20, 380]) { aR(g, x - 2, 80, 4, 66, OUT); aR(g, x - 6, 68, 12, 14, OUT); aR(g, x - 5, 69, 10, 12, '#ffd76b'); aR(g, x - 3, 71, 3, 6, '#fff3b0'); }
  if (nuit) { aEll(g, 20, 76, 26, 20, 'rgba(255,215,107,0.10)'); aEll(g, 380, 76, 26, 20, 'rgba(255,215,107,0.10)'); }
}
function finPeindreMamie(g) {   // la cuisine de la grand-mère, en sépia
  aR(g, 0, 0, 400, 250, '#cda672');
  for (let x = 0; x < 400; x += 24) aR(g, x, 0, 10, 160, '#c29a66');
  for (let y = 12; y < 160; y += 24) for (let x = 14; x < 400; x += 48) aDisc(g, x + (y % 48 ? 0 : 24), y, 2, '#a87c4e');
  // fenêtre
  aR(g, 34, 24, 76, 66, OUT); aR(g, 36, 26, 72, 62, '#f2e0b4'); aR(g, 71, 26, 3, 62, '#8a5c34'); aR(g, 36, 55, 72, 3, '#8a5c34'); aR(g, 30, 90, 84, 5, '#8a5c34');
  for (const x of [36, 92]) { aR(g, x, 26, 16, 62, '#b8704a'); aR(g, x + 4, 26, 3, 62, '#a05c3a'); }
  // le four
  aR(g, 292, 96, 84, 72, OUT); aR(g, 294, 98, 80, 68, '#7a5a42'); aR(g, 304, 116, 60, 36, OUT); aR(g, 306, 118, 56, 32, '#3a2418'); aR(g, 310, 134, 48, 14, '#e89a3a'); aR(g, 314, 138, 40, 8, '#ffd07a');
  for (const x of [304, 320, 336, 352]) aDisc(g, x + 3, 106, 3, '#d8b888');
  // étagère et pots
  aR(g, 170, 52, 96, 5, OUT); aR(g, 171, 53, 94, 3, '#8a5c34');
  for (let i = 0; i < 5; i++) { const x = 176 + i * 18; aR(g, x, 34, 13, 18, OUT); aR(g, x + 1, 37, 11, 14, i % 2 ? '#e8d2a4' : '#b8845a'); aR(g, x + 2, 34, 9, 3, '#8a5c34'); }
  // parquet
  aR(g, 0, 160, 400, 90, '#8a5c38'); aR(g, 0, 160, 400, 2, OUT);
  for (let y = 172, k = 0; y < 250; y += 12, k++) { aR(g, 0, y, 400, 1, '#6e4628'); for (let x = (k * 37) % 60; x < 400; x += 60) aR(g, x, y - 11, 1, 11, '#6e4628'); }
}
function finPeindreLocal(g) {   // le local à provisions, à 22h13
  aR(g, 0, 0, 400, 250, '#2b2f48');
  for (let y = 0, k = 0; y < 160; y += 10, k++) { aR(g, 0, y, 400, 1, '#22263c'); for (let x = (k % 2) * 10; x < 400; x += 20) aR(g, x, y, 1, 10, '#22263c'); }
  for (const [x0, w] of [[14, 110], [286, 100]]) for (let e = 0; e < 3; e++) {
    const y = 56 + e * 34; aR(g, x0, y, w, 4, OUT); aR(g, x0 + 1, y + 1, w - 2, 2, '#6a4a36');
    for (let i = 0; x0 + 4 + i * 20 < x0 + w - 14; i++) { const h = 12 + Math.floor(hash2(i, e, x0) * 12), c = ['#7a5a6a', '#4a6a7a', '#8a7a4a', '#5a7a5a'][(i + e) % 4]; aR(g, x0 + 4 + i * 20, y - h, 15, h, OUT); aR(g, x0 + 5 + i * 20, y - h + 1, 13, h - 1, c); aR(g, x0 + 7 + i * 20, y - h + 4, 9, 4, '#c8c0b0'); }
  }
  // la porte entrouverte et sa lumière
  aR(g, 152, 30, 54, 132, OUT); aR(g, 154, 32, 50, 130, '#e8c878'); aR(g, 154, 32, 30, 130, '#4a3a34'); aR(g, 160, 42, 18, 40, '#3c2e2a'); aDisc(g, 178, 100, 3, '#d8b050');
  aR(g, 0, 160, 400, 90, '#3a3448'); aR(g, 0, 160, 400, 2, OUT);
  for (let y = 176; y < 250; y += 18) aR(g, 0, y, 400, 1, '#2e2a3c');
  for (let i = 0; i < 40; i++) { const t = i / 40; aR(g, Math.round(184 - t * 50), 162 + i * 2, Math.round(20 + t * 90), 2, 'rgba(232,200,120,0.10)'); }
  // la table
  aR(g, 232, 148, 90, 7, OUT); aR(g, 233, 149, 88, 5, '#8a5c38'); aR(g, 238, 155, 6, 40, OUT); aR(g, 239, 155, 4, 39, '#6a4428'); aR(g, 310, 155, 6, 40, OUT); aR(g, 311, 155, 4, 39, '#6a4428');
}
function finPeindreCuisine(g) {   // la cuisine d'aujourd'hui
  aR(g, 0, 0, 400, 250, '#f0e2c4');
  for (let y = 60; y < 150; y += 16) for (let x = 0; x < 400; x += 16) { aR(g, x, y, 16, 16, ((x + y) / 16) % 2 ? '#a8d4d0' : '#f6f0e0'); aR(g, x, y, 16, 1, '#c8c0ae'); aR(g, x, y, 1, 16, '#c8c0ae'); }
  aR(g, 140, 14, 120, 44, OUT); aR(g, 142, 16, 116, 40, '#9fdcf4'); aR(g, 142, 40, 116, 16, '#8ac878'); aR(g, 198, 16, 4, 40, '#f6f0e0'); aDisc(g, 232, 28, 7, '#ffe07a');
  aR(g, 0, 150, 400, 10, OUT); aR(g, 0, 151, 400, 8, '#c58f52'); aR(g, 0, 151, 400, 2, '#e0b070');
  aR(g, 0, 160, 400, 90, '#9a6a44'); for (let x = 20; x < 400; x += 76) { aR(g, x, 168, 60, 70, OUT); aR(g, x + 2, 170, 56, 66, '#b4804e'); aR(g, x + 24, 176, 12, 3, '#e8d8b0'); }
}
const FIN_DECORS = {
  soir: g => finPeindrePlace(g, false), nuit: g => finPeindrePlace(g, true),
  mamie: finPeindreMamie, local: finPeindreLocal, cuisine: finPeindreCuisine
};
function finDecor(ctx, cle) { daDecor(ctx, 'fin-' + cle, FIN_DECORS[cle]); }

/* ---------- les trois arènes du combat ---------- */
function finPeindreTableau(g) {
  aR(g, 0, 0, 400, 250, '#8a5c38');
  aR(g, 6, 26, 388, 186, OUT); aR(g, 8, 28, 384, 182, '#234a3c');
  for (let i = 0; i < 1400; i++) aR(g, 9 + Math.floor(hash2(i, 1, 51) * 380), 29 + Math.floor(hash2(i, 2, 51) * 178), 2, 1, '#2b5647');
  aR(g, 8, 204, 384, 6, '#a8723a'); for (const x of [40, 52, 300]) aR(g, x, 202, 9, 3, '#f6f0e0');
  aR(g, 0, 214, 400, 36, '#6e4628'); aR(g, 0, 214, 400, 2, OUT);
}
function finPeindreCosmos(g) {
  aR(g, 0, 0, 400, 250, '#14112e');
  for (let i = 0; i < 90; i++) aR(g, Math.floor(hash2(i, 3, 61) * 400), Math.floor(hash2(i, 4, 61) * 230), 1, 1, hash2(i, 5, 61) > 0.6 ? '#fff6dd' : '#8a86c8');
  for (let k = 0; k < 5; k++) { let x = hash2(k, 1, 63) * 400, y = 30 + k * 38; for (let i = 0; i < 40; i++) { aR(g, Math.round(x), Math.round(y), 5, 2, 'rgba(255,255,255,0.16)'); x = (x + 11) % 400; y += Math.sin(i * 0.6 + k) * 3; } }
  aR(g, 0, 236, 400, 14, '#05040e');
}
function finPeindreExpert(g) {
  aR(g, 0, 0, 400, 250, '#3a1230');
  for (let r = 200, k = 0; r > 10; r -= 14, k++) aEll(g, 300, 100, r, Math.round(r * 0.62), k % 2 ? '#4c1a3c' : '#5e1e40');
  for (let i = 0; i < 60; i++) aR(g, Math.floor(hash2(i, 6, 71) * 400), Math.floor(hash2(i, 7, 71) * 200), 2, 2, '#ff9ab0');
  aR(g, 0, 214, 400, 36, '#3a2436'); aR(g, 0, 214, 400, 2, OUT); for (let x = 0; x < 400; x += 40) aR(g, x, 216, 1, 34, '#2a1a28');
}
const FIN_FORMULES = [['67', 90, 100], ['6,7', 210, 150], ['x = 6 + 7', 150, 76], ['67 > 6,7', 430, 104], ['6 × 7 = ?', 620, 160], ['f(67) = 6', 330, 190], ['CQFD', 700, 80], ['r = 6,7', 520, 70], ['6 → 7', 90, 270], ['lim 6,7', 380, 300], ['7 - 6 = 1', 640, 290], ['pour tout 7...', 220, 340]];
function finArene(ctx, phase, t) {
  if (phase === 0) daDecor(ctx, 'fin-tableau', finPeindreTableau);
  else if (phase === 1) daDecor(ctx, 'fin-cosmos', finPeindreCosmos);
  else daDecor(ctx, 'fin-expert', finPeindreExpert);
  ctx.save(); ctx.globalAlpha = phase === 0 ? 0.45 : 0.22;
  FIN_FORMULES.forEach((f, i) => daTexte(ctx, f[0], f[1], f[2] + (phase ? Math.round(Math.sin(t * 0.8 + i) * 5) * 2 : 0), '#f6f0e0', i % 3 === 0 ? 3 : 2, { contour: false }));
  ctx.restore();
}
