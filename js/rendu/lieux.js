/* ============================================================
   js/rendu/lieux.js — Dessin des zones d'enquête dans le hub (portail des Ténèbres, école, maisons des amis / de la famille) + leur pancarte.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LES ZONES D'ENQUÊTE (v20.35) — même style que les maisons des potes (rendu/maisons.js) : pixel art dessiné dans le code, mis en cache.
   - fermée : volets clos, chaînes et cadenas, couleurs éteintes ; ouverte : fenêtres allumées, couleurs vives.
   - image facultative : si le fichier assets/lieux/<id>.png existe (240 × 184 px, fond transparent, voir PROMPTS-IMAGES.md),
     il REMPLACE le dessin du code (version fermée = la même image, assombrie par le jeu + cadenas).
   Taille du sprite : 120 × 92 pixels d'art (PX = 2) = 240 × 184 pixels du monde ; le bas du sprite est posé sur le bas de l'emprise de la zone.
   ===================================================================== */
const LIEU_SPR_W = 120, LIEU_SPR_H = 92;      // en pixels d'art
const lieuCache = {}, lieuImgs = {};

// Image facultative d'une zone : 'ok' + l'image si elle est chargée, 'ko' si elle n'existe pas, 'attente' pendant le chargement.
function lieuImage(l) {
  if (!l.image) return { etat: 'ko' };
  let e = lieuImgs[l.id];
  if (!e) {
    e = lieuImgs[l.id] = { etat: 'attente', img: new Image() };
    e.img.onload = () => { e.etat = 'ok'; };
    e.img.onerror = () => { e.etat = 'ko'; };
    e.img.src = l.image;
  }
  return e;
}
// petit « boîtier » : contour sombre + remplissage
function lBox(g, x, y, w, h, col) { aR(g, x - 1, y - 1, w + 2, h + 2, OUT); aR(g, x, y, w, h, col); }
// cadenas doré + chaîne (zone fermée)
function lCadenas(g, cx, cy) {
  aR(g, cx - 5, cy - 3, 10, 9, OUT); aR(g, cx - 4, cy - 2, 8, 7, '#e0ac2c'); aR(g, cx - 4, cy - 2, 8, 1, '#ffe38a'); aP(g, cx, cy + 1, OUT); aR(g, cx, cy + 2, 1, 2, OUT);
  aR(g, cx - 3, cy - 8, 6, 6, OUT); aR(g, cx - 2, cy - 7, 4, 4, 'rgba(0,0,0,0)'); aR(g, cx - 2, cy - 7, 1, 5, '#9a9aa8'); aR(g, cx + 1, cy - 7, 1, 5, '#9a9aa8'); aR(g, cx - 2, cy - 8, 4, 1, '#c8c8d4');
}
function lChaine(g, x0, y0, x1, y1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i += 3) { const t = n ? i / n : 0; const x = Math.round(x0 + (x1 - x0) * t), y = Math.round(y0 + (y1 - y0) * t); aR(g, x - 1, y - 1, 3, 3, OUT); aP(g, x, y, i % 6 ? '#8a8a98' : '#b4b4c2'); }
}

/* ---- la maison (zones « Amis » et « Famille ») ---- */
function lieuMaison(g, l, ouvert) {
  const famille = l.id === 'famille';
  const toit = ouvert ? l.toit : '#5a687b', toitL = cLight(toit, 0.26), toitD = cDark(toit, 0.34);
  const mur = ouvert ? cMix('#ecd3a0', l.pierre, 0.22) : '#909ba8', murL = cLight(mur, 0.18), murD = cDark(mur, 0.14), murDD = cDark(mur, 0.26);
  aEll(g, 60, 88, 56, 4, 'rgba(0,0,0,0.24)');
  // murs
  aR(g, 9, 39, 102, 49, OUT); aR(g, 10, 39, 100, 48, mur);
  for (let y = 45, k = 0; y < 82; y += 5, k++) { aR(g, 10, y, 100, 1, murD); for (let x = 10 + ((k * 9) % 18); x < 110; x += 18) aR(g, x, y + 1, 1, 4, murD); }
  aR(g, 10, 39, 2, 48, murL); aR(g, 107, 39, 3, 48, murDD);
  aR(g, 10, 81, 100, 6, '#8b8478'); aR(g, 10, 81, 100, 1, '#aaa396');
  for (let x = 10; x < 110; x += 8) { aR(g, x, 82, 1, 3, '#6f695e'); aR(g, x + 4, 85, 1, 2, '#6f695e'); }
  // toit à deux pentes
  for (let y = 12; y <= 39; y++) { const t = (y - 12) / 27, a = Math.round(44 - 40 * t), b = Math.round(76 + 40 * t); aR(g, a - 1, y, b - a + 3, 1, OUT); }
  aR(g, 43, 11, 34, 1, OUT);
  for (let y = 12; y <= 39; y++) {
    const t = (y - 12) / 27, a = Math.round(44 - 40 * t), b = Math.round(76 + 40 * t), ph = (y - 12) % 4, band = Math.floor((y - 12) / 4);
    aR(g, a, y, b - a + 1, 1, ph === 0 ? toitL : ph === 3 ? toitD : toit);
    if (ph > 0 && ph < 3) for (let x = a + ((band & 1) ? 4 : 0); x < b; x += 8) aP(g, x, y, toitD);
    aR(g, 60, y, b - 59, 1, 'rgba(0,0,0,0.10)');
  }
  aR(g, 2, 39, 116, 1, OUT); aR(g, 3, 38, 114, 1, toitD);
  aR(g, 10, 40, 100, 2, 'rgba(0,0,0,0.24)');
  // lucarne
  aDisc(g, 60, 26, 6, OUT); aDisc(g, 60, 26, 5, ouvert ? '#ffe9a6' : '#2a3442'); aR(g, 60, 21, 1, 11, OUT); aR(g, 55, 26, 11, 1, OUT);
  if (famille) { // cheminée
    aR(g, 88, 4, 11, 20, OUT); aR(g, 89, 6, 9, 17, '#b0603c'); for (let y = 7; y < 22; y += 3) aR(g, 89, y, 9, 1, '#8a4a2e'); aR(g, 87, 4, 13, 2, OUT); aR(g, 88, 4, 11, 1, '#6a4a34');
  } else { // guirlande de fanions le long de l'avant-toit
    const cols = ['#ff7aa8', '#ffd76b', '#7bc8ff', '#d29bff', '#7fd68b'];
    for (let x = 6, i = 0; x < 114; x += 7, i++) { const sag = Math.round(2 * Math.sin((x - 6) / 108 * Math.PI)); aR(g, x, 41 + sag, 5, 1, OUT); aR(g, x, 42 + sag, 5, 3, OUT); aR(g, x + 1, 42 + sag, 3, 2, ouvert ? cols[i % 5] : '#7d8794'); aP(g, x + 2, 44 + sag, ouvert ? cols[i % 5] : '#7d8794'); }
  }
  // fenêtres
  for (const wx of [20, 82]) {
    const wy = 52, ww = 18, wh = 15;
    lBox(g, wx, wy, ww, wh, ouvert ? '#ffe9a6' : '#6b5a48');
    if (ouvert) {
      aR(g, wx, wy + 8, ww, 7, '#ffd57a'); aR(g, wx + 8, wy, 2, wh, '#7a4a26'); aR(g, wx, wy + 7, ww, 2, '#7a4a26'); aR(g, wx + 1, wy + 1, 4, 1, '#fff8d6');
      if (!famille && wx === 20) { aR(g, wx + 2, wy + 9, 5, 5, '#c46a4a'); aR(g, wx + 2, wy + 8, 5, 1, '#e08a6a'); } // un canapé vu par la fenêtre
      if (famille && wx === 82) { aR(g, wx + 11, wy + 9, 5, 4, '#7a5a3a'); aP(g, wx + 13, wy + 8, '#ff7aa8'); } // une plante
    } else {
      for (let y = wy + 1; y < wy + wh; y += 3) { aR(g, wx, y, ww, 1, '#4a3b2c'); aR(g, wx, y + 1, ww, 1, '#7d6a55'); }
    }
    aR(g, wx - 2, wy + wh + 1, ww + 4, 3, OUT); aR(g, wx - 1, wy + wh + 2, ww + 2, 1, '#7a4a26');
    if (ouvert) ['#ff7aa8', '#ffd76b', '#d29bff', '#ff7aa8', '#ffd76b'].forEach((cl, i) => aP(g, wx + 1 + i * 3, wy + wh, cl));
  }
  // porte
  const dx = 53, dy = 58, dw = 14, dh = 29;
  aR(g, dx - 2, dy - 2, dw + 4, dh + 2, OUT); aR(g, dx - 1, dy - 1, dw + 2, 2, '#5c3a1e');
  aR(g, dx, dy + 1, dw, dh - 1, ouvert ? '#8a5530' : '#6a4a2e'); aR(g, dx + 4, dy + 1, 1, dh - 1, '#6a3f1f'); aR(g, dx + 9, dy + 1, 1, dh - 1, '#6a3f1f'); aR(g, dx, dy + 1, 1, dh - 1, '#a86a3a');
  if (ouvert) { aR(g, dx + 3, dy + 4, 8, 6, '#ffe9a6'); aR(g, dx + 7, dy + 4, 1, 6, '#7a4a26'); aP(g, dx + 11, dy + 16, '#f3c24a'); }
  aR(g, dx - 4, 87, dw + 8, 2, OUT); aR(g, dx - 3, 87, dw + 6, 1, '#cfc7b4');
  if (famille) { // petite barrière, fleurs et boîte aux lettres
    for (const [a, b] of [[1, 20], [100, 119]]) { aR(g, a, 80, b - a, 2, OUT); for (let x = a; x < b; x += 4) { aR(g, x, 76, 3, 11, OUT); aR(g, x + 1, 77, 1, 9, '#f6f0e0'); } aR(g, a + 1, 81, b - a - 2, 1, '#e8dfc8'); }
    [[24, 85, '#ff7aa8'], [30, 86, '#ffd76b'], [90, 85, '#d29bff'], [96, 86, '#ff7aa8']].forEach(([x, y, c]) => { aP(g, x, y, c); aP(g, x, y + 1, '#3f9a3f'); });
    aR(g, 104, 70, 8, 6, OUT); aR(g, 105, 71, 6, 4, '#d6453d'); aR(g, 107, 76, 2, 8, OUT); aR(g, 107, 76, 1, 8, '#7a4f28');
  }
  if (!ouvert) {
    lChaine(g, 14, 50, 106, 72); lChaine(g, 106, 50, 14, 72); lCadenas(g, 60, 72);
  }
}

/* ---- l'école (zone « École ») ---- */
function lieuEcole(g, l, ouvert) {
  const brique = ouvert ? l.pierre : '#8a8f9a', briqueL = cLight(brique, 0.16), briqueD = cDark(brique, 0.2), briqueDD = cDark(brique, 0.34);
  const toit = ouvert ? l.toit : '#4e5666', toitL = cLight(toit, 0.24), toitD = cDark(toit, 0.34);
  aEll(g, 60, 88, 57, 4, 'rgba(0,0,0,0.24)');
  const bloc = (x, y, w, h) => {
    aR(g, x - 1, y - 1, w + 2, h + 2, OUT); aR(g, x, y, w, h, brique);
    for (let yy = y + 3, k = 0; yy < y + h - 4; yy += 4, k++) { aR(g, x, yy, w, 1, briqueD); for (let xx = x + ((k * 5) % 10); xx < x + w; xx += 10) aR(g, xx, yy + 1, 1, 3, briqueD); }
    aR(g, x, y, 2, h, briqueL); aR(g, x + w - 2, y, 2, h, briqueDD);
  };
  const fenetre = (x, y, w, h) => {
    lBox(g, x, y, w, h, ouvert ? '#cfe9ff' : '#2a3442');
    if (ouvert) { aR(g, x, y + h - 4, w, 4, '#a9d1f0'); aR(g, x + Math.floor(w / 2), y, 1, h, '#f4efe1'); aR(g, x, y + Math.floor(h / 2), w, 1, '#f4efe1'); aR(g, x + 1, y + 1, 3, 1, '#ffffff'); }
    else { aR(g, x, y + 2, w, 1, '#3a4658'); aR(g, x, y + 6, w, 1, '#3a4658'); }
    aR(g, x - 1, y + h + 1, w + 2, 2, OUT); aR(g, x, y + h + 1, w, 1, '#cfc7b4');
  };
  // ailes (basses) puis corps central
  bloc(3, 52, 30, 33); bloc(87, 52, 30, 33);
  aR(g, 2, 46, 32, 7, OUT); aR(g, 3, 47, 30, 5, toit); aR(g, 3, 47, 30, 1, toitL); aR(g, 86, 46, 32, 7, OUT); aR(g, 87, 47, 30, 5, toit); aR(g, 87, 47, 30, 1, toitL);
  bloc(28, 36, 64, 49);
  // fronton triangulaire + horloge
  for (let y = 12; y <= 35; y++) { const t = (y - 12) / 23, a = Math.round(60 - 36 * t), b = Math.round(60 + 36 * t); aR(g, a - 1, y, b - a + 3, 1, OUT); }
  for (let y = 12; y <= 35; y++) { const t = (y - 12) / 23, a = Math.round(60 - 36 * t), b = Math.round(60 + 36 * t), ph = (y - 12) % 4; aR(g, a, y, b - a + 1, 1, ph === 0 ? toitL : ph === 3 ? toitD : toit); aR(g, 60, y, b - 59, 1, 'rgba(0,0,0,0.10)'); }
  aR(g, 22, 35, 76, 2, OUT); aR(g, 23, 35, 74, 1, toitD);
  aDisc(g, 60, 26, 8, OUT); aDisc(g, 60, 26, 7, ouvert ? '#fff7dc' : '#7d8794'); aR(g, 60, 21, 1, 6, OUT); aR(g, 60, 26, 4, 1, OUT);
  for (const [dx, dy] of [[0, -6], [6, 0], [0, 6], [-6, 0]]) aP(g, 60 + dx, 26 + dy, OUT);
  // mât + drapeau
  aR(g, 60, 3, 1, 10, OUT); aR(g, 61, 3, 9, 5, OUT); aR(g, 61, 4, 8, 3, ouvert ? '#3d6fd6' : '#6b7280'); aR(g, 61, 4, 3, 3, ouvert ? '#f4efe1' : '#8a8f9a'); aR(g, 66, 4, 3, 3, ouvert ? '#d6453d' : '#6b7280');
  // fenêtres : 2 étages × 3 au centre, 1 rangée × 2 sur chaque aile
  for (const wx of [34, 55, 76]) { fenetre(wx, 42, 10, 11); fenetre(wx, 62, 10, 11); }
  for (const wx of [8, 21, 91, 104]) fenetre(wx, 60, 9, 12);
  // grande porte à deux battants + marches + auvent
  aR(g, 49, 62, 22, 3, OUT); aR(g, 50, 62, 20, 2, ouvert ? '#d6453d' : '#6b7280'); aR(g, 50, 62, 20, 1, ouvert ? '#f07a6a' : '#8a8f9a');
  aR(g, 51, 66, 18, 19, OUT); aR(g, 52, 67, 8, 18, ouvert ? '#7a4a26' : '#5a4a3a'); aR(g, 60, 67, 8, 18, ouvert ? '#8a5530' : '#5a4a3a');
  aR(g, 59, 67, 2, 18, OUT); aP(g, 57, 77, '#f3c24a'); aP(g, 63, 77, '#f3c24a');
  if (ouvert) { aR(g, 54, 69, 4, 5, '#ffe9a6'); aR(g, 62, 69, 4, 5, '#ffe9a6'); }
  aR(g, 46, 85, 28, 3, OUT); aR(g, 47, 85, 26, 1, '#cfc7b4'); aR(g, 44, 88, 32, 2, OUT); aR(g, 45, 88, 30, 1, '#b8b09c');
  // petit panneau « ÉCOLE » sur le fronton
  aR(g, 44, 38, 32, 6, OUT); aR(g, 45, 39, 30, 4, ouvert ? '#f4efe1' : '#9aa0aa');
  for (let x = 47; x < 73; x += 3) aR(g, x, 40, 2, 2, ouvert ? '#7a3a2a' : '#6b7280');
  if (!ouvert) { lChaine(g, 51, 68, 69, 82); lChaine(g, 69, 68, 51, 82); lCadenas(g, 60, 76); }
}

/* ---- le portail (zone des Ténèbres) ---- */
function lieuPortail(g, l, ouvert) {
  const pierre = ouvert ? l.pierre : '#4a4a58', pL = cLight(pierre, 0.2), pD = cDark(pierre, 0.3);
  // brume au sol
  for (const [cx, cy, rx, ry, a] of [[60, 86, 58, 5, 0.30], [30, 84, 26, 4, 0.22], [92, 85, 24, 4, 0.22]]) aEll(g, cx, cy, rx, ry, 'rgba(70,50,110,' + a + ')');
  aEll(g, 60, 88, 46, 3, 'rgba(0,0,0,0.30)');
  // arbres morts tordus de chaque côté
  const arbre = (x, sens) => {
    aR(g, x - 2, 56, 5, 32, OUT); aR(g, x - 1, 56, 3, 32, '#3a2c3f'); aR(g, x - 1, 56, 1, 32, '#5a4663');
    aLine(g, x, 62, x + sens * 12, 44, 3, OUT); aLine(g, x, 62, x + sens * 12, 44, 1, '#3a2c3f');
    aLine(g, x, 70, x - sens * 10, 54, 3, OUT); aLine(g, x, 70, x - sens * 10, 54, 1, '#3a2c3f');
    aLine(g, x + sens * 12, 44, x + sens * 16, 36, 2, OUT); aLine(g, x + sens * 12, 44, x + sens * 7, 38, 2, OUT);
    aLine(g, x - sens * 10, 54, x - sens * 14, 48, 2, OUT);
    aR(g, x - 4, 85, 9, 3, OUT); aR(g, x - 3, 85, 7, 2, '#3a2c3f');
  };
  arbre(10, 1); arbre(110, -1);
  // piliers + sphères lumineuses
  for (const px of [26, 86]) {
    aR(g, px - 1, 36, 10, 52, OUT); aR(g, px, 36, 8, 51, pierre); aR(g, px, 36, 2, 51, pL); aR(g, px + 6, 36, 2, 51, pD);
    for (let y = 42; y < 84; y += 6) aR(g, px, y, 8, 1, pD);
    aR(g, px - 3, 33, 14, 5, OUT); aR(g, px - 2, 34, 12, 3, pL);
    aR(g, px - 2, 84, 12, 4, OUT); aR(g, px - 1, 85, 10, 2, pD);
    aDisc(g, px + 4, 28, 5, OUT); aDisc(g, px + 4, 28, 4, ouvert ? '#c9a2ff' : '#555566'); if (ouvert) { aDisc(g, px + 4, 28, 2, '#ffffff'); aEll(g, px + 4, 28, 9, 9, 'rgba(176,124,255,0.20)'); }
  }
  // arche (demi-cercle de pierre)
  for (let y = 8; y <= 40; y++) { const dy = 40 - y, rO = 33, rI = 24; const wO = Math.floor(Math.sqrt(Math.max(0, rO * rO - dy * dy))), wI = dy < rI ? Math.floor(Math.sqrt(rI * rI - dy * dy)) : -1;
    aR(g, 60 - wO - 1, y, 2 * wO + 3, 1, OUT); aR(g, 60 - wO, y, wO - wI, 1, y % 4 ? pierre : pD); aR(g, 60 + wI + 1, y, wO - wI, 1, y % 4 ? pierre : pD); if (wI < 0) aR(g, 60 - wO, y, 2 * wO + 1, 1, y % 4 ? pierre : pD); }
  aR(g, 57, 5, 7, 8, OUT); aR(g, 58, 6, 5, 6, pL); aP(g, 60, 8, ouvert ? '#c9a2ff' : '#555566');
  // l'intérieur du portail
  const ix0 = 36, ix1 = 84;
  for (let y = 16; y <= 87; y++) {
    const dy = 40 - y, wI = dy > 0 ? Math.floor(Math.sqrt(Math.max(0, 24 * 24 - dy * dy))) : 24;
    if (y > 40 || wI > 0) {
      const w = dy > 0 ? wI : 24;
      if (ouvert) {
        for (let x = 60 - w; x <= 60 + w; x++) {
          const d = Math.hypot(x - 60, (y - 56) * 0.7), v = (Math.sin(d * 0.55) + 1) / 2;
          aP(g, x, y, d < 6 ? '#f1deff' : d < 12 ? '#b57dff' : v > 0.55 ? '#7a42d6' : '#52269c');
        }
      } else { aR(g, 60 - w, y, 2 * w + 1, 1, y % 5 ? '#34343f' : '#2a2a33'); }
    }
  }
  if (ouvert) { aR(g, 36, 84, 49, 3, '#b57dff'); } else {
    // dalle scellée : chaînes croisées + cadenas
    aR(g, 36, 56, 49, 1, '#3d3d4a'); aR(g, 36, 70, 49, 1, '#3d3d4a');
    lChaine(g, 36, 40, 84, 84); lChaine(g, 84, 40, 36, 84); lCadenas(g, 60, 62);
  }
}
/* ---- l'entrée d'une zone d'exploration (v21 : la Lisière des Ombres) ---- */
function lieuLisiere(g, l, ouvert) {
  const pierre = ouvert ? l.pierre : '#4a5350', pierreL = cLight(pierre, 0.2), pierreD = cDark(pierre, 0.3);
  const lueur = ouvert ? l.lueur : '#3d4a42';
  // brume au sol
  for (const [cx, cy, rx, ry, a] of [[60, 86, 58, 5, 0.26], [28, 84, 24, 4, 0.2], [94, 85, 22, 4, 0.2]]) aEll(g, cx, cy, rx, ry, 'rgba(110,200,150,' + a + ')');
  aEll(g, 60, 88, 48, 3, 'rgba(0,0,0,0.30)');
  // grands sapins sombres de chaque côté
  const sapin = (x, h) => {
    aR(g, x - 3, 88 - 12, 6, 12, OUT); aR(g, x - 2, 88 - 12, 4, 12, '#3a2c22');
    for (let i = 0; i < 4; i++) {
      const y = 88 - 12 - i * Math.round(h / 4), w = 16 - i * 3;
      for (let k = 0; k <= w; k++) { aR(g, x - w + k - 1, y - k, 2, 1, OUT); aR(g, x + w - k, y - k, 2, 1, OUT); }
      aR(g, x - w, y - 1, 2 * w, 3, OUT); aR(g, x - w + 1, y, 2 * w - 2, 2, i % 2 ? pierreD : '#2e4436');
    }
    aR(g, x - 2, 88 - 12 - h - 3, 5, 4, OUT); aR(g, x - 1, 88 - 12 - h - 2, 3, 3, '#2e4436');
  };
  sapin(14, 52); sapin(106, 46); sapin(30, 34); sapin(92, 30);
  // l'allée centrale : un tunnel d'arbres qui s'enfonce dans le noir
  aR(g, 34, 30, 53, 58, OUT);
  aR(g, 37, 34, 47, 54, '#1c2a22');
  for (let y = 34; y < 88; y += 2) {   // profondeur : le fond s'éclaircit vers la sortie
    const t = (y - 34) / 54;
    aR(g, 37, y, 47, 1, t > 0.72 && ouvert ? cMix('#0e1712', lueur, (t - 0.72) * 1.2) : '#12201a');
  }
  if (ouvert) {
    // des yeux qui brillent au fond, et une lueur qui respire à l'entrée
    for (const [ex, ey] of [[48, 46], [58, 44]]) { aR(g, ex, ey, 3, 2, '#ffd76b'); }
    for (const [px, py] of [[36, 60], [84, 52], [60, 78]]) aP(g, px, py, 'rgba(143,224,168,0.8)');
  }
  // pierres dressées + mousse
  for (const px of [30, 88]) {
    aR(g, px - 5, 58, 11, 30, OUT); aR(g, px - 4, 59, 9, 28, pierre); aR(g, px - 4, 59, 2, 28, pierreL); aR(g, px + 3, 59, 2, 28, pierreD);
    aR(g, px - 4, 84, 9, 3, '#3f6a4a'); aP(g, px - 2, 62, '#3f6a4a'); aP(g, px + 2, 70, '#3f6a4a');
    aR(g, px - 6, 86, 13, 3, OUT);
  }
  // pancarte clouée : « gare aux Ombres »
  aR(g, 52, 24, 18, 10, OUT); aR(g, 53, 25, 16, 8, '#6a4a2e'); aR(g, 55, 28, 4, 2, '#3a2c22'); aR(g, 62, 29, 5, 2, '#3a2c22');
  if (!ouvert) { lChaine(g, 38, 66, 82, 80); lCadenas(g, 60, 72); }
}
function lieuDessin(g, l, ouvert) {
  if (l.forme === 'portail') lieuPortail(g, l, ouvert);
  else if (l.forme === 'ecole') lieuEcole(g, l, ouvert);
  else if (l.forme === 'lisiere') lieuLisiere(g, l, ouvert);
  else lieuMaison(g, l, ouvert);
}

// Le sprite (canevas 240 × 184) d'une zone, ouverte ou fermée. Image du fichier si elle existe, sinon dessin du code. Mis en cache.
function lieuSprite(l, ouvert) {
  const im = lieuImage(l);
  const avecImage = im.etat === 'ok';
  const key = l.id + (ouvert ? ':1' : ':0') + (avecImage ? ':img' : '');
  if (lieuCache[key]) return lieuCache[key];
  let spr;
  if (avecImage) {
    spr = document.createElement('canvas'); spr.width = LIEU_SPR_W * PX; spr.height = LIEU_SPR_H * PX;
    const g = spr.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(im.img, 0, 0, spr.width, spr.height);
    if (!ouvert) {   // fermée : image assombrie et désaturée + cadenas
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(52,60,78,0.62)'; g.fillRect(0, 0, spr.width, spr.height); g.globalCompositeOperation = 'source-over';
      const { c, g: ga } = artCanvas(LIEU_SPR_W, LIEU_SPR_H); lCadenas(ga, 60, 70); g.drawImage(artUp(c), 0, 0);
    }
  } else {
    const { c, g } = artCanvas(LIEU_SPR_W, LIEU_SPR_H);
    lieuDessin(g, l, ouvert);
    spr = artUp(c);
  }
  // on ne garde en cache que les versions définitives (l'image peut encore être en train de charger)
  if (im.etat !== 'attente') lieuCache[key] = spr;
  return spr;
}
function drawLieu(l) {
  const ouvert = lieuOuvert(l), spr = lieuSprite(l, ouvert);
  const sx = Math.round(l.x + l.w / 2 - spr.width / 2), sy = Math.round(l.y + l.h - spr.height);
  ctx.drawImage(spr, sx, sy);
  const t = Date.now() / 1000;
  if (ouvert && l.forme === 'portail') {   // lueur qui pulse + étincelles qui montent du portail
    const cx = sx + 120, cy = sy + 112;
    ctx.fillStyle = `rgba(176,124,255,${0.10 + 0.07 * Math.sin(t * 2.2)})`; ctx.fillRect(cx - 54, cy - 20, 108, 40);
    for (let i = 0; i < 6; i++) { const k = (t * 0.4 + i / 6) % 1; ctx.fillStyle = `rgba(230,205,255,${0.8 * (1 - k)})`; ctx.fillRect(Math.round(cx - 30 + i * 12 + Math.sin(t * 2 + i) * 4), Math.round(cy + 24 - k * 80), 3, 3); }
  } else if (ouvert && l.forme === 'lisiere') {   // la brume verte respire doucement à l'entrée de la zone
    const cx = sx + 120, cy = sy + 130;
    ctx.fillStyle = `rgba(143,224,168,${0.06 + 0.05 * Math.sin(t * 1.8)})`; ctx.fillRect(cx - 70, cy - 26, 140, 44);
  } else if (ouvert && l.id === 'famille') {   // fumée de cheminée
    const cx = sx + 188, cy = sy + 6;
    for (let i = 0; i < 3; i++) { const k = ((t * 0.35 + i / 3) % 1); ctx.fillStyle = `rgba(240,240,240,${0.55 * (1 - k)})`; const sz = k < 0.35 ? 4 : 6; ctx.fillRect(Math.round(cx + Math.sin(k * 7 + i) * 3 + k * 10), Math.round(cy - k * 34), sz, sz); }
  }
  // indice : petit « ! » doré au-dessus d'une zone ouverte où il reste un indice à trouver
  if (ouvert && lieuIndicesRestants(l) > 0) {
    const bob = Math.round(Math.sin(t * 2.5) * 2), bx = Math.round(l.x + l.w / 2 - 7), by = sy - 16 + bob;
    ctx.fillStyle = OUT; ctx.fillRect(bx - 1, by - 1, 16, 18); ctx.fillRect(bx + 5, by + 16, 4, 3);
    ctx.fillStyle = '#ffd76b'; ctx.fillRect(bx, by, 14, 16); ctx.fillStyle = '#fff0a8'; ctx.fillRect(bx + 1, by + 1, 12, 2);
    ctx.fillStyle = OUT; ctx.fillRect(bx + 6, by + 3, 3, 7); ctx.fillRect(bx + 6, by + 12, 3, 2);
  }
  // E : halo discret quand on est devant l'entrée
  if (nearbyTarget && nearbyTarget.type === 'lieu' && nearbyTarget.ref === l) {
    const tw = (Math.sin(Date.now() / 160) + 1) / 2;
    ctx.fillStyle = `rgba(255,240,170,${0.35 + tw * 0.5})`;
    ctx.fillRect(l.entree.x - 22, l.entree.y - 10, 3, 3); ctx.fillRect(l.entree.x + 20, l.entree.y - 6, 3, 3); ctx.fillRect(l.entree.x - 1, l.entree.y - 18, 3, 3);
  }
}
// Pancarte de la zone, au-dessus du bâtiment (même style que celle des maisons des potes)
const lieuLabelW = {};
function drawLieuLabel(l) {
  const ouvert = lieuOuvert(l), top = l.y + l.h - LIEU_SPR_H * PX;
  const cx = Math.round(l.x + l.w / 2), em = pixEmoji(ouvert ? l.emoji : '🔒', 14, 3);
  ctx.drawImage(em, Math.round(cx - em.width / 2), Math.round(top - 14 - em.height / 2));
  ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", sans-serif';
  const tw = lieuLabelW[l.nom] || (lieuLabelW[l.nom] = Math.ceil(ctx.measureText(l.nom).width));
  const pw = tw + 18, ph = 18, px = Math.round(cx - pw / 2), py = Math.round(top - 50 - ph / 2);
  ctx.fillStyle = OUT; ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);
  ctx.fillStyle = ouvert ? l.pierre : '#5b6472'; ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = cLight(ouvert ? l.pierre : '#5b6472', 0.25); ctx.fillRect(px, py, pw, 2);
  ctx.fillStyle = cDark(ouvert ? l.pierre : '#5b6472', 0.3); ctx.fillRect(px, py + ph - 2, pw, 2);
  ctx.fillStyle = OUT; ctx.fillRect(px + 2, py + 2, 2, 2); ctx.fillRect(px + pw - 4, py + 2, 2, 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = OUT;
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText(l.nom, cx + ox, py + ph / 2 + 1 + oy);
  ctx.fillStyle = '#fff3d2'; ctx.fillText(l.nom, cx, py + ph / 2 + 1);
}
