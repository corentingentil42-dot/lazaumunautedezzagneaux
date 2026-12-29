/* ============================================================
   js/minijeux/da-pixel.js — Habillage commun des quêtes d'indices (même DA que le hub) : panneaux en bois, barre du haut, écran d'intro, icônes, pinceaux pixel, netteté du canevas.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   v21.14 — UNE SEULE DIRECTION ARTISTIQUE : les quêtes d'indices reprennent les codes du hub (contour #1e1612, bois des pancartes,
   tons chauds, lumière en haut à gauche, gros pixels). Tout se dessine en coordonnées LOGIQUES 800×500 (1 « pixel d'art » = 2 unités),
   sur un canevas de 1600×1000 (×2) pour que rien ne soit flou sur les écrans des téléphones.
   Le texte passe par la police pixel (rendu/police-pixel.js).
   ===================================================================== */
const DA_W = 800, DA_H = 500, DA_K = 2;

/* ---------- le canevas net ---------- */
function daCanvas(canvas) {   // à l'init du jeu : double définition (mgPointerPos et mgFitCanvas lisent la taille logique dans data-largeur/hauteur)
  canvas.width = DA_W * DA_K; canvas.height = DA_H * DA_K;
  canvas.dataset.largeur = DA_W; canvas.dataset.hauteur = DA_H;
}
function daImage(ctx) { ctx.setTransform(DA_K, 0, 0, DA_K, 0, 0); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; }   // au début de chaque image

/* ---------- thèmes (un par quête) ---------- */
const DA_THEMES = {
  bois:    { fond: '#d39b55', clair: '#f3c985', sombre: '#a8723a', corps: '#f6e6c4', corpsOmbre: '#e0c694', texte: '#4a2c17', titre: '#fff6dd', accent: '#b4472e', doux: '#7a4f28', contourCorps: false },
  ardoise: { fond: '#d39b55', clair: '#f3c985', sombre: '#a8723a', corps: '#2b5445', corpsOmbre: '#23473b', texte: '#fff6dd', titre: '#fff6dd', accent: '#ffe38a', doux: '#bfe3cf', contourCorps: true },
  gym:     { fond: '#4a86b8', clair: '#7fb8e6', sombre: '#2f5e88', corps: '#f6efdc', corpsOmbre: '#ddd3b8', texte: '#23384f', titre: '#fff6dd', accent: '#b4472e', doux: '#3f6488', contourCorps: false },
  foire:   { fond: '#c8462e', clair: '#e8705a', sombre: '#8e2f20', corps: '#fff1de', corpsOmbre: '#f0d8b8', texte: '#5a2418', titre: '#fff6dd', accent: '#c8462e', doux: '#8a4a3a', contourCorps: false },
  pierre:  { fond: '#5a4a86', clair: '#8a76c0', sombre: '#3b2f5e', corps: '#2a2147', corpsOmbre: '#1f1838', texte: '#f1e8ff', titre: '#fff6dd', accent: '#ffd76b', doux: '#c9b8f5', contourCorps: true }
};

/* ---------- formes de base ---------- */
function daR(ctx, x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); }
function daCadre(ctx, x, y, w, h, fond, e, bord) {   // rectangle aux coins crantés avec contour sombre (e = épaisseur du contour)
  e = e || 4;
  ctx.fillStyle = bord || OUT;
  ctx.fillRect(x + e, y, w - 2 * e, h); ctx.fillRect(x, y + e, w, h - 2 * e); ctx.fillRect(x + e / 2, y + e / 2, w - e, h - e);
  if (fond) { ctx.fillStyle = fond; ctx.fillRect(x + e, y + e, w - 2 * e, h - 2 * e); }
}
function daPlanche(ctx, x, y, w, h, th, clous) {   // une planche de bois (ou de pierre) comme les pancartes du hub
  daCadre(ctx, x, y, w, h, th.fond, 4);
  daR(ctx, x + 4, y + 4, w - 8, 4, th.clair); daR(ctx, x + 4, y + 8, 4, h - 16, th.clair);
  daR(ctx, x + 4, y + h - 8, w - 8, 4, th.sombre); daR(ctx, x + w - 8, y + 8, 4, h - 16, th.sombre);
  for (let i = 0; i < w * h / 1400; i++) {   // le grain
    const gx = x + 12 + Math.floor(hash2(i, 3, 7) * Math.max(1, w - 36) / 2) * 2, gy = y + 10 + Math.floor(hash2(i, 4, 7) * Math.max(1, h - 22) / 2) * 2;
    daR(ctx, gx, gy, 4 + Math.floor(hash2(i, 5, 7) * 6) * 2, 2, th.sombre);
  }
  if (clous) for (const [cx, cy] of [[x + 10, y + 10], [x + w - 16, y + 10], [x + 10, y + h - 16], [x + w - 16, y + h - 16]]) { daR(ctx, cx, cy, 6, 6, OUT); daR(ctx, cx + 2, cy + 2, 2, 2, '#e8e0d0'); }
}
function daFeuille(ctx, x, y, w, h, th) {   // le corps d'un panneau : cadre en bois + intérieur (papier, ardoise, pierre)
  daCadre(ctx, x, y, w, h, th.fond, 4);
  daR(ctx, x + 4, y + 4, w - 8, 4, th.clair); daR(ctx, x + 4, y + h - 8, w - 8, 4, th.sombre);
  daCadre(ctx, x + 10, y + 10, w - 20, h - 20, th.corps, 2);
  daR(ctx, x + 12, y + 12, w - 24, 4, th.corpsOmbre); daR(ctx, x + 12, y + 16, 4, h - 28, th.corpsOmbre);
  for (let i = 0; i < 60; i++) daR(ctx, x + 20 + Math.floor(hash2(i, 1, 11) * (w - 44) / 2) * 2, y + 20 + Math.floor(hash2(i, 2, 11) * (h - 44) / 2) * 2, 2, 2, th.corpsOmbre);
}
function daVoile(ctx, a, rgb) { ctx.fillStyle = 'rgba(' + (rgb || '24,14,8') + ',' + Math.max(0, Math.min(1, a)).toFixed(3) + ')'; ctx.fillRect(0, 0, DA_W, DA_H); }
// lumière « en paliers » : des disques en gros pixels superposés (jamais de dégradé flou)
function daDisque(ctx, x, y, r, col, pas) {
  pas = pas || 2;
  ctx.fillStyle = col;
  for (let yy = -r; yy < r; yy += pas) {
    const w = Math.round(Math.sqrt(Math.max(0, r * r - (yy + pas / 2) * (yy + pas / 2))) / pas) * pas;
    if (w > 0) ctx.fillRect(Math.round(x / pas) * pas - w, Math.round(y / pas) * pas + Math.floor(yy / pas) * pas, w * 2, pas);
  }
}
function daOvale(ctx, x, y, rx, ry, col, pas) {
  pas = pas || 2;
  ctx.fillStyle = col;
  for (let yy = -ry; yy < ry; yy += pas) {
    const k = 1 - ((yy + pas / 2) * (yy + pas / 2)) / (ry * ry), w = Math.round(rx * Math.sqrt(Math.max(0, k)) / pas) * pas;
    if (w > 0) ctx.fillRect(Math.round(x / pas) * pas - w, Math.round(y / pas) * pas + Math.floor(yy / pas) * pas, w * 2, pas);
  }
}
function daTrait(ctx, x0, y0, x1, y1, ep, col) {   // une ligne épaisse en carrés (nette, pas d'anticrénelage)
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2));
  ctx.fillStyle = col;
  for (let i = 0; i <= n; i++) { const t = i / n; ctx.fillRect(Math.round((x0 + (x1 - x0) * t - ep / 2) / 2) * 2, Math.round((y0 + (y1 - y0) * t - ep / 2) / 2) * 2, ep, ep); }
}

/* ---------- petits dessins mis en cache ---------- */
const DA_SPR = {};
/* Un dessin « vectoriel » (arcs, courbes…) redessiné en pixel art : bords nets (pas de demi-transparence) + contour sombre d'un pixel.
   w × h en pixels d'art ; renvoie un canevas de (w+2)×(h+2) à agrandir ×2. */
function daPixeliser(cle, w, h, dessin, contour) {
  let c = DA_SPR[cle];
  if (c) return c;
  const t = document.createElement('canvas'); t.width = w + 2; t.height = h + 2;
  const g = t.getContext('2d', { willReadFrequently: true });
  g.translate(1, 1); dessin(g);
  const im = g.getImageData(0, 0, t.width, t.height), d = im.data;
  for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
  if (contour !== false) {
    const col = cHex(contour || OUT), W = t.width, H = t.height, plein = new Uint8Array(W * H);
    for (let i = 0; i < W * H; i++) plein[i] = d[i * 4 + 3] ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (plein[i]) continue;
      if ((x > 0 && plein[i - 1]) || (x < W - 1 && plein[i + 1]) || (y > 0 && plein[i - W]) || (y < H - 1 && plein[i + W])) { d[i * 4] = col[0]; d[i * 4 + 1] = col[1]; d[i * 4 + 2] = col[2]; d[i * 4 + 3] = 255; }
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(im, 0, 0);
  DA_SPR[cle] = t;
  return t;
}
function daPose(ctx, c, x, y, e, alpha) {   // dessine un sprite centré en (x, y), agrandi e fois (2 = pixels du hub)
  e = e || 2;
  const lisse = ctx.imageSmoothingEnabled, a = ctx.globalAlpha; ctx.imageSmoothingEnabled = false;
  if (alpha != null) ctx.globalAlpha = a * alpha;
  ctx.drawImage(c, Math.round((x - c.width * e / 2) / 2) * 2, Math.round((y - c.height * e / 2) / 2) * 2, c.width * e, c.height * e);
  ctx.imageSmoothingEnabled = lisse; ctx.globalAlpha = a;
}
// un décor fixe peint une fois en 400×250 (1 pixel d'art = 2 unités), puis agrandi sans lissage
function daDecor(ctx, cle, peindre) {
  let c = DA_SPR['decor:' + cle];
  if (!c) { const a = artCanvas(400, 250); peindre(a.g); c = DA_SPR['decor:' + cle] = a.c; }
  const lisse = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(c, 0, 0, DA_W, DA_H);
  ctx.imageSmoothingEnabled = lisse;
}

// un personnage du jeu (le vrai sprite du hub) en pixels nets : (x, pieds) = le point entre ses pieds, h = hauteur voulue
function daPerso(g, id, x, pieds, h, dir, frame, bouge) {
  const e = SPRITES[id];
  if (!e || !e.img.complete || !e.img.naturalWidth) return false;
  const rang = SPRITE_ROW_INDEX[dir] ?? 0, col = bouge ? frame % e.cols : 0, cell = mgSpriteCell(e, rang, col);
  const hA = Math.round(h / 2), wA = Math.round(hA * cell.w / cell.h);
  const c = daPixeliser('perso:' + id + ':' + rang + ':' + col + ':' + hA, wA, hA, t => {
    t.imageSmoothingEnabled = true; t.imageSmoothingQuality = 'high'; t.drawImage(e.img, cell.x, cell.y, cell.w, cell.h, 0, 0, wA, hA);
  }, false);
  daPose(g, c, x, pieds - hA, 2);
  return true;
}

/* ---------- icônes des vies (même technique que les pancartes du hub) ---------- */
const DA_ICONES = {
  lanterne: ['....KKKK....', '...K....K...', '...K....K...', '..KKKKKKKK..', '.KmmmmmmmmK.', '.KKKKKKKKKK.', '..KyyyyyyK..', '..KyyooyyK..', '..KyooooyK..', '..KyorroyK..', '..KyorroyK..', '..KyyooyyK..', '.KKKKKKKKKK.', '.KmmmmmmmmK.', '.KKKKKKKKKK.'],
  crayon: ['..........KK', '.........KppK', '........KppppK', '.......KsspppK', '......KjjssK', '.....KjjjjK.', '....KjjjjoK.', '...KjjjjoK..', '..KjjjjoK...', '.KbbjjoK....', 'KbbbboK.....', 'KkbbbK......', 'KkkKK.......', 'KKK.........'],
  coussin: ['.KK......KK.', 'KhhKKKKKKhhK', 'KhhhhhhhhhhK', '.KhhhhhhhhK.', '.KhhhKKhhhK.', '.KbbbKKbbbK.', '.KbbbbbbbbK.', 'KbbbbbbbbbbK', 'KbdKKKKKKdbK', '.KK......KK.'],
  gourde: ['....KKKK....', '....KccK....', '....KKKK....', '...KwhhbK...', '..KhhbbbbK..', '..KhbbbbbK..', '..KwwwwwwK..', '..KwwwwwwK..', '..KhbbbbdK..', '..KhbbbbdK..', '..KbbbbddK..', '..KbbbdddK..', '...KKKKKK...'],
  barbe: ['...KKKKK....', '..KhhhbbK...', '.KhhbbbbbKK.', 'KhhbbbbbbbbK', 'KhbbbbbbbbbK', 'KbbbbbbbbbdK', '.KbbbbbbbddK', '..KKbbbdddK.', '....KKKKKK..', '.....KsK....', '.....KsK....', '.....KsK....', '.....KKK....'],
  pelote: ['....KKKK....', '..KKhhbbKK..', '.KhhbbbbhbK.', '.KhbbhhhbbK.', 'KbbhhbbbhhbK', 'KbhbbhhbbbbK', 'KhbbhbbhbbdK', 'KbbhbbbbhddK', '.KbbbbhhddK.', '.KdbbhddddK.', '..KKddddKK..', '....KKKK....']
};
const DA_PAL = {
  lanterne: { plein: { K: OUT, m: '#c58f52', y: '#fff0a8', o: '#ffb13a', r: '#ff6a2a' }, vide: { K: OUT, m: '#6a6276', y: '#2e2a3c', o: '#2e2a3c', r: '#2e2a3c' } },
  crayon:   { plein: { K: OUT, p: '#ff8fa8', s: '#d7dbe2', j: '#ffd23f', o: '#d9951a', b: '#f1d3a0', k: '#3a3a44' }, vide: { K: OUT, p: '#6a6a72', s: '#7c7c86', j: '#55555e', o: '#44444c', b: '#66666e', k: '#2e2e36' } },
  coussin:  { plein: { K: OUT, h: '#ff9dbd', b: '#e86a92', d: '#b8466c' }, vide: { K: OUT, h: '#8a828c', b: '#6a646e', d: '#4e4852' } },
  pelote:   { plein: { K: OUT, h: '#ff9aa8', b: '#e0556b', d: '#a8344a' }, vide: { K: OUT, h: '#8a828c', b: '#6a646e', d: '#4e4852' } },
  barbe:    { plein: { K: OUT, h: '#ffd6e8', b: '#ff8fc0', d: '#e0609a', s: '#f1d3a0' }, vide: { K: OUT, h: '#8a828c', b: '#6a646e', d: '#4e4852', s: '#66666e' } },
  gourde:   { plein: { K: OUT, c: '#ff6b5a', w: '#f6efdc', h: '#9fe0ff', b: '#4fb4ee', d: '#2f7fb8' }, vide: { K: OUT, c: '#6a6a72', w: '#8a8a92', h: '#7c7c86', b: '#62626c', d: '#4a4a54' } }
};
function daIcone(ctx, nom, x, y, plein, alpha) {   // icône centrée en (x, y), pixels ×2
  const cle = 'icone:' + nom + (plein ? '1' : '0');
  let c = DA_SPR[cle];
  if (!c) {
    const rangs = DA_ICONES[nom], w = Math.max(...rangs.map(r => r.length));
    c = DA_SPR[cle] = pxSprite(rangs.map(r => r.padEnd(w, '.')), DA_PAL[nom][plein ? 'plein' : 'vide'], 1);
  }
  daPose(ctx, c, x, y, 2, alpha);
}

/* ---------- barre du haut : vies, nom de l'épreuve, progression ---------- */
const DA_BARRE_H = 40;
function daBarre(ctx, o) {   // o : { theme, icone, vies, max, num (« ÉPREUVE 1 »), nom, droite }
  const th = DA_THEMES[o.theme];
  daR(ctx, 0, 0, DA_W, DA_BARRE_H, th.fond); daR(ctx, 0, 0, DA_W, 4, th.clair); daR(ctx, 0, DA_BARRE_H - 6, DA_W, 4, th.sombre); daR(ctx, 0, DA_BARRE_H - 2, DA_W, 4, OUT);
  for (let x = 160; x < DA_W; x += 160) { daR(ctx, x, 4, 2, DA_BARRE_H - 10, th.sombre); }
  for (let i = 0; i < o.max; i++) daIcone(ctx, o.icone, 26 + i * 34, 20, i < o.vies);
  // à droite (marge : sur téléphone le bouton « Quitter » mord un peu sur le canevas)
  const droite = o.droite || '', ld = daMesure(droite, 2), gauche = 26 + o.max * 34, fin = DA_W - 52 - ld;
  daTexte(ctx, droite, DA_W - 52, 19, '#ffe38a', 2, { align: 'right' });
  let titre = o.num + ' · ' + o.nom;
  if (daMesure(titre, 2) > fin - gauche - 44) titre = o.nom;
  const lt = daMesure(titre, 2), cx = Math.max(gauche + 22 + lt / 2, Math.min(DA_W / 2, fin - 22 - lt / 2));
  daTexte(ctx, titre, cx, 19, th.titre, 2);
}
function daJauge(ctx, x, y, w, h, f, col) {
  daCadre(ctx, x - 4, y - 4, w + 8, h + 8, '#3a2a20', 2);
  if (f > 0) { const l = Math.max(2, Math.round(w * Math.min(1, f) / 2) * 2); daR(ctx, x, y, l, h, col); daR(ctx, x, y, l, 2, 'rgba(255,255,255,0.45)'); daR(ctx, x, y + h - 2, l, 2, 'rgba(0,0,0,0.22)'); }
}
function daColJauge(f) { return f > 0.5 ? '#6fd06a' : (f > 0.2 ? '#ffd23f' : '#ff6b5a'); }

/* ---------- panneaux de texte ---------- */
function daEtiquette(ctx, texte, x, y, col, s, theme, alpha) {   // un petit panneau en bois centré avec une ligne de texte (bannières, consignes)
  s = s || 2;
  const th = DA_THEMES[theme || 'bois'], w = daMesure(texte, s) + 12 * s + 8, h = 16 * s + 6;
  const a = ctx.globalAlpha; if (alpha != null) ctx.globalAlpha = a * alpha;
  daPlanche(ctx, Math.round((x - w / 2) / 2) * 2, Math.round((y - h / 2) / 2) * 2, Math.round(w / 2) * 2, h, th);
  daTexte(ctx, texte, x, y, col || th.titre, s);
  ctx.globalAlpha = a;
}
function daBouton(ctx, r, texte, actif, theme) {
  const th = DA_THEMES[theme || 'bois'];
  const a = ctx.globalAlpha; if (!actif) ctx.globalAlpha = a * 0.55;
  daPlanche(ctx, r.x, r.y, r.w, r.h, th);
  daTexte(ctx, texte, r.x + r.w / 2, r.y + r.h / 2 - 1, th.titre, 2);
  ctx.globalAlpha = a;
}
function daGrandTitre(ctx, texte, y, theme, col, a) {   // « ÉPREUVE 1 RÉUSSIE », « … » : grand panneau en bois
  const th = DA_THEMES[theme];
  let s = 4; if (daMesure(texte, s) > 700) s = 3; if (daMesure(texte, s) > 700) s = 2;
  const w = Math.round((daMesure(texte, s) + 56) / 2) * 2, h = 16 * s + 32;
  ctx.save(); ctx.globalAlpha = a == null ? 1 : a;
  daPlanche(ctx, (DA_W - w) / 2, y - h / 2, w, h, th, true);
  daTexte(ctx, texte, DA_W / 2, y - 1, col || th.titre, s);
  ctx.restore();
}

/* ---------- l'écran d'intro d'une épreuve (commun aux quatre quêtes) ---------- */
function daCarte(ctx, o) {
  // o : { theme, quete, n (nombre d'épreuves), i (0..n-1), etape (« ÉPREUVE 1 / 3 »), nom, sous, tips, icone, tetes (ids) ou null, t, prompt }
  const th = DA_THEMES[o.theme], a = Math.min(1, o.t / 0.45), dy = Math.round((1 - a) * 10) * 2;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, dy);
  const PX0 = 34, PY = 40, PW = 732, PH = 412;
  daFeuille(ctx, PX0, PY, PW, PH, th);
  // l'enseigne du haut (comme les enseignes des maisons du hub)
  const lq = daMesure(o.quete, 3) + 44;
  daPlanche(ctx, Math.round((DA_W - lq) / 4) * 2, 10, Math.round(lq / 2) * 2, 54, th, true);
  daTexte(ctx, o.quete, DA_W / 2, 36, th.titre, 3);
  // où on en est
  for (let k = 0; k < o.n; k++) daIcone(ctx, o.icone, DA_W / 2 + (k - (o.n - 1) / 2) * 40, 86, k <= o.i);
  const c = th.contourCorps ? OUT : false;
  daTexte(ctx, o.etape, DA_W / 2, 112, th.accent, 2, { contour: c });
  daTexte(ctx, o.nom, DA_W / 2, 147, th.contourCorps ? '#fff6dd' : th.texte, daMesure(o.nom, 4) > 690 ? 3 : 4, { contour: c });
  daTexte(ctx, o.sous, DA_W / 2, 184, th.doux, 2, { contour: c });
  for (let x = 200; x < 600; x += 12) daR(ctx, x, 201, 6, 2, th.corpsOmbre);
  const blocs = o.tips.map(tip => daCoupe(tip, 690, 2)), hautTexte = blocs.reduce((n, b) => n + b.length * 24 + 8, -8);
  let y = 219 + Math.round(Math.max(0, (o.tetes ? 172 : 216) - hautTexte) / 4) * 2;   // les astuces sont centrées dans la place libre
  for (const b of blocs) { for (const l of b) { daTexte(ctx, l, DA_W / 2, y, th.texte, 2, { contour: c }); y += 24; } y += 8; }
  if (o.tetes && y < 404) {   // la rangée de têtes en bas : la bande (seulement s'il reste de la place)
    const ids = o.tetes.slice(0, 15), pas = Math.min(46, Math.floor(690 / ids.length));
    for (let i = 0; i < ids.length; i++) amTuile(ctx, ids[i], Math.round(DA_W / 2 - ids.length * pas / 2 + i * pas + (pas - 34) / 2), 406, 34);
  }
  ctx.restore();
  if (o.t > 0.6) {
    const lp = daMesure(o.prompt, 2) + 48, clign = Math.floor(o.t * 2) % 2 === 0;
    daPlanche(ctx, Math.round((DA_W - lp) / 4) * 2, 456, Math.round(lp / 2) * 2, 36, th);
    daTexte(ctx, o.prompt, DA_W / 2, 473, clign ? '#ffe38a' : '#fff6dd', 2);
  }
}
