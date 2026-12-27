/* ============================================================
   js/minijeux/amis-outils.js — Quête des Amis (Le Canapé de la bande) : outils communs aux 3 épreuves (vraies photos des potes, pièces de puzzle, grille, dessin des tuiles).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   OUTILS DE LA QUÊTE DES AMIS (v21.5). Les 3 épreuves (amis-canape.js, amis-puzzle.js) posent des PIÈCES faites de TUILES : chaque tuile montre
   la vraie photo d'un pote (assets/portraits/<id>.jpg, recadrée en carré et réduite à 96×96 lissés : v21.7, Coco ne voulait plus de pixels). Tout est
   dessiné directement sur le canevas 800×500 (pas de décor basse résolution ici : 48 px la tuile sur la grille, 36 dans le plateau de pièces). Aucun sprite à créer : si un portrait manque, la tuile prend la couleur et l'initiale du pote.
   Une pièce = { cells: [[ligne, colonne], …], w, h, pote } ; une grille = tableau de lignes, case vide = null, sinon { p: idDuPote } ou { bag: true } (bagage).
   ===================================================================== */
const AM = { W: 800, H: 500, COUSSINS: 4, CARTE_AUTO: 9, CASE: 48, CASE_T: 36 };
const AM_ACTS = [];   // remplis par amis-canape.js (épreuves 1 et 3) et amis-puzzle.js (épreuve 2)

/* ---------- les têtes des potes ---------- */
const AM_VISAGES = {};   // id -> { img, bmp (96×96 lissé ou null tant que la photo n'est pas chargée) }
function amChargerVisages() {
  for (const p of PERSONNAGES) {
    if (AM_VISAGES[p.id]) continue;
    const v = AM_VISAGES[p.id] = { img: new Image(), bmp: null };
    v.img.onload = () => {
      const w = v.img.naturalWidth, h = v.img.naturalHeight, s = Math.min(w, h * 0.8);
      const c = document.createElement('canvas'); c.width = c.height = 96;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(v.img, (w - s) / 2, h * 0.03, s, s, 0, 0, 96, 96);   // carré centré, collé en haut : les visages sont plutôt dans la moitié haute
      v.bmp = c;
    };
    v.img.src = 'assets/portraits/' + p.id + '.jpg';
  }
}
function amCouleur(id) {   // une couleur stable par pote (cadre de ses tuiles)
  let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  return 'hsl(' + ((h * 7) % 360) + ',62%,52%)';
}
function amPotes() { return PERSONNAGES.map(p => p.id); }

/* ---------- dessin d'une tuile (visage + cadre) ---------- */
function amTuile(ctx, id, x, y, s, alpha) {
  ctx.save(); if (alpha != null) ctx.globalAlpha *= alpha;
  const col = amCouleur(id);
  ctx.fillStyle = OUT; ctx.fillRect(x, y, s, s);                                  // contour sombre du hub
  ctx.fillStyle = col; ctx.fillRect(x + 2, y + 2, s - 4, s - 4);                   // cadre de la couleur du pote, éclairé en haut à gauche
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x + 2, y + 2, s - 4, 2); ctx.fillRect(x + 2, y + 4, 2, s - 6);
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x + 2, y + s - 4, s - 4, 2); ctx.fillRect(x + s - 4, y + 4, 2, s - 8);
  const v = AM_VISAGES[id], pad = s < 24 ? 3 : 4;
  if (v && v.bmp) { ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(v.bmp, x + pad, y + pad, s - pad * 2, s - pad * 2); }   // v21.7 : vraies photos, plus de pixels (demande de Coco)
  else { ctx.fillStyle = '#fff6dc'; ctx.fillRect(x + pad, y + pad, s - pad * 2, s - pad * 2); daTexte(ctx, (id[0] || '?').toUpperCase(), x + s / 2, y + s / 2, '#3a2a4a', Math.max(2, Math.floor(s / 18)), { contour: false }); }
  ctx.restore();
}
function amBagage(ctx, x, y, s) {   // une valise en cuir : à faire disparaître dans l'épreuve 1
  const u = v => Math.round(s * v / 2) * 2;
  daCadre(ctx, x + u(0.3), y, u(0.4), u(0.3), '#6b4020', 2);                              // la poignée
  ctx.fillStyle = OUT; ctx.fillRect(x + u(0.3) + 6, y + 6, Math.max(2, u(0.4) - 12), u(0.3) - 6);
  daCadre(ctx, x, y + u(0.18), s, s - u(0.18), '#b0703a', 2);
  daR(ctx, x + 2, y + u(0.18) + 2, s - 4, 4, '#d69a58'); daR(ctx, x + 2, y + s - 8, s - 4, 6, '#84502a');
  for (const k of [0.2, 0.68]) { daR(ctx, x + u(k), y + u(0.18) + 2, u(0.12), s - u(0.18) - 4, '#6b4020'); daR(ctx, x + u(k), y + u(0.54), u(0.12), u(0.14), '#e4c24a'); }
  daR(ctx, x + u(0.42), y + u(0.34), u(0.16), u(0.16), '#e86a5a'); daR(ctx, x + u(0.42), y + u(0.34), u(0.16), 2, '#ff9a8a');   // un autocollant
}
function amCaseVide(ctx, x, y, s, clair) {   // une case de bois creusée
  daR(ctx, x, y, s, s, clair ? '#8d5c38' : '#805232');
  daR(ctx, x, y, s, 4, '#5f3a22'); daR(ctx, x, y, 4, s, '#5f3a22'); daR(ctx, x + 2, y + s - 2, s - 2, 2, '#a8744a');
}
function amPlateau(ctx, x, y, w, h) {   // le plateau de jeu : un cadre en bois épais autour des cases
  daPlanche(ctx, x - 12, y - 12, w + 24, h + 24, DA_THEMES.bois, true);
  daCadre(ctx, x - 4, y - 4, w + 8, h + 8, '#4a2c18', 2);
}
function amCasier(ctx, x, y, w, h) {   // un casier à pièces : papier crème dans un cadre de bois
  daCadre(ctx, x, y, w, h, '#a8723a', 4); daCadre(ctx, x + 6, y + 6, w - 12, h - 12, '#f6e6c4', 2); daR(ctx, x + 8, y + 8, w - 16, 4, '#e0c694');
}

/* ---------- les pièces ---------- */
// poids : plus il est grand, plus la forme sort souvent (les très grosses sont rares)
const AM_FORMES = [
  { w: 3, c: [[0, 0]] },
  { w: 3, c: [[0, 0], [0, 1]] }, { w: 3, c: [[0, 0], [1, 0]] },
  { w: 3, c: [[0, 0], [0, 1], [0, 2]] }, { w: 3, c: [[0, 0], [1, 0], [2, 0]] },
  { w: 3, c: [[0, 0], [0, 1], [1, 0]] }, { w: 3, c: [[0, 0], [0, 1], [1, 1]] }, { w: 3, c: [[0, 1], [1, 0], [1, 1]] }, { w: 3, c: [[0, 0], [1, 0], [1, 1]] },
  { w: 4, c: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  { w: 2, c: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { w: 2, c: [[0, 0], [1, 0], [2, 0], [2, 1]] }, { w: 2, c: [[0, 1], [1, 1], [2, 1], [2, 0]] }, { w: 2, c: [[0, 0], [0, 1], [0, 2], [1, 1]] },
  { w: 2, c: [[0, 0], [0, 1], [1, 1], [1, 2]] }, { w: 2, c: [[0, 1], [0, 2], [1, 0], [1, 1]] },
  { w: 2, c: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]] },
  { w: 1, c: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]] },
  { w: 1, c: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] },
  { w: 1, c: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] }
];
function amPiece(forme, pote) {
  let h = 0, w = 0; for (const [r, c] of forme.c) { h = Math.max(h, r + 1); w = Math.max(w, c + 1); }
  return { cells: forme.c.map(x => x.slice()), w, h, pote };
}
function amFormeAuHasard(rnd, filtre) {
  const liste = AM_FORMES.filter(f => !filtre || filtre(amPiece(f, 'x')));
  let tot = 0; for (const f of liste) tot += f.w;
  let r = rnd() * tot; for (const f of liste) { r -= f.w; if (r <= 0) return f; }
  return liste[liste.length - 1];
}

/* ---------- la grille ---------- */
function amGrilleVide(n) { return Array.from({ length: n }, () => Array(n).fill(null)); }
function amPeutPoser(grille, piece, r0, c0) {
  const n = grille.length;
  for (const [r, c] of piece.cells) { const rr = r0 + r, cc = c0 + c; if (rr < 0 || cc < 0 || rr >= n || cc >= n || grille[rr][cc]) return false; }
  return true;
}
function amTientQuelquePart(grille, piece) {
  const n = grille.length;
  for (let r = 0; r <= n - piece.h; r++) for (let c = 0; c <= n - piece.w; c++) if (amPeutPoser(grille, piece, r, c)) return true;
  return false;
}
function amPoser(grille, piece, r0, c0) { for (const [r, c] of piece.cells) grille[r0 + r][c0 + c] = { p: piece.pote }; }
function amLignesPleines(grille) {   // { lignes: [...], colonnes: [...] }
  const n = grille.length, lignes = [], colonnes = [];
  for (let r = 0; r < n; r++) if (grille[r].every(x => x)) lignes.push(r);
  for (let c = 0; c < n; c++) { let ok = true; for (let r = 0; r < n; r++) if (!grille[r][c]) { ok = false; break; } if (ok) colonnes.push(c); }
  return { lignes, colonnes };
}
function amEffacer(grille, pl) {   // vide les lignes et colonnes pleines ; renvoie les cases effacées [{r, c, x}]
  const n = grille.length, vues = {}, out = [];
  const prendre = (r, c) => { const k = r * n + c; if (vues[k]) return; vues[k] = 1; out.push({ r, c, x: grille[r][c] }); };
  for (const r of pl.lignes) for (let c = 0; c < n; c++) prendre(r, c);
  for (const c of pl.colonnes) for (let r = 0; r < n; r++) prendre(r, c);
  for (const o of out) grille[o.r][o.c] = null;
  return out;
}
