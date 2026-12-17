/* ============================================================
   js/rendu/creatures.js — Le dessin pixel art des créatures (v21), entièrement dans le code (aucun fichier d'image requis).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   Chaque créature décrit son look dans creatures.js (forme, couleurs, extra) ; quand Coco générera
   les vraies images (PROMPTS-IMAGES.md), un PNG assets/creatures/<id>.png REMPLACERA le dessin.
   ============================================================ */

/* =====================================================================
   Le sprite fait 48 × 48 pixels d'art (x2 à l'écran = 96 × 96). Mis en cache par id.
   Un PNG optionnel assets/creatures/<id>.png remplace le dessin (comme pour les zones).
   ===================================================================== */
const CREATURE_SPR_SIZE = 48;
const creatureSpriteCache = {}, creatureImgs = {};
function creatureImage(c) {
  const chemin = 'assets/creatures/' + c.id + '.png';
  let e = creatureImgs[c.id];
  if (!e) {
    e = creatureImgs[c.id] = { etat: 'attente', img: new Image() };
    e.img.onload = () => { e.etat = 'ok'; delete creatureSpriteCache[c.id]; };
    e.img.onerror = () => { e.etat = 'ko'; };
    e.img.src = chemin;
  }
  return e;
}
function creatureDessin(g, c) {
  const L = c.look || {}, T = L.taille || 1, cx = 24, cy = 30;
  const corps = L.corps || '#4b3f6e', ombre = L.ombre || '#2c2347', yx = L.yeux || '#ffffff';
  const corpsL = cLight(corps, 0.22), corpsD = cDark(corps, 0.28);
  const rayon = Math.round(12 * T), sommet = cy - rayon;
  aEll(g, cx, cy + rayon + 2, Math.round(rayon * 1.15), 3, 'rgba(0,0,0,0.25)');
  const blob = (r, col, dy) => {   // rond + base écrasée, contour sombre
    aDisc(g, cx, cy + (dy || 0), r + 1, OUT); aDisc(g, cx, cy + (dy || 0), r, col);
  };
  const fantome = (r, col) => {    // tête ronde + queue ondulée
    aDisc(g, cx, cy - 4, r + 1, OUT);
    aR(g, cx - r - 1, cy - 4, 2 * r + 3, 12, OUT);
    for (let i = -2; i <= 2; i++) aDisc(g, cx + i * Math.round(r / 2.2), cy + 10, 3, OUT);
    aDisc(g, cx, cy - 4, r, col); aR(g, cx - r, cy - 4, 2 * r + 1, 11, col);
    for (let i = -2; i <= 2; i++) aDisc(g, cx + i * Math.round(r / 2.2), cy + 9, 2, col);
    aR(g, cx - r + 1, cy - 3, 3, 9, cLight(col, 0.15)); aR(g, cx + r - 3, cy - 3, 2, 9, cDark(col, 0.2));
  };
  const pointu = (r, col) => {     // corps en goutte (pointe en haut)
    for (let y = -r; y <= r; y++) {
      const t = (y + r) / (2 * r), w = Math.max(2, Math.round(r * Math.sin(Math.PI * (0.25 + 0.75 * t))));
      aR(g, cx - w - 1, cy + y, 2 * w + 3, 1, OUT); aR(g, cx - w, cy + y, 2 * w + 1, 1, t < 0.3 ? corpsD : col);
    }
  };
  if (L.forme === 'fantome') fantome(rayon, corps);
  else if (L.forme === 'pointu') pointu(rayon, corps);
  else blob(rayon, corps);
  aR(g, cx - 2, sommet - 1, 4, 1, corpsL);   // reflet du dessus
  /* ---- les extras (accessoires / particularités) ---- */
  if (L.extra === 'cornes') { aLine(g, cx - rayon + 3, sommet + 2, cx - rayon - 1, sommet - 5, 2, OUT); aLine(g, cx + rayon - 3, sommet + 2, cx + rayon + 1, sommet - 5, 2, OUT); }
  if (L.extra === 'oreilles') { aLine(g, cx - rayon + 2, sommet + 3, cx - rayon - 2, sommet - 6, 3, OUT); aLine(g, cx + rayon - 2, sommet + 3, cx + rayon + 2, sommet - 6, 3, OUT); aLine(g, cx - rayon + 2, sommet + 3, cx - rayon - 1, sommet - 4, 1, corps); aLine(g, cx + rayon - 2, sommet + 3, cx + rayon + 1, sommet - 4, 1, corps); }
  if (L.extra === 'flamme') { for (let i = 0; i < 5; i++) aP(g, cx + Math.round(Math.sin(i * 2.1) * 2), sommet - 2 - i, i < 2 ? '#ffd76b' : '#ff8a3c'); aP(g, cx, sommet - 7, OUT); }
  if (L.extra === 'feuilles') { aR(g, cx - 1, sommet - 5, 2, 5, OUT); aR(g, cx + 1, sommet - 7, 5, 3, '#3f9a3f'); aR(g, cx - 6, sommet - 6, 5, 3, '#3f9a3f'); }
  if (L.extra === 'ailes') { aEll(g, cx - rayon - 3, cy - 2, 5, 8, OUT); aEll(g, cx + rayon + 3, cy - 2, 5, 8, OUT); aEll(g, cx - rayon - 3, cy - 2, 3, 6, corpsL); aEll(g, cx + rayon + 3, cy - 2, 3, 6, corpsL); }
  if (L.extra === 'carapace') { for (let y = -6; y <= 2; y += 3) aR(g, cx - rayon + 2, cy + y, 2 * rayon - 4, 1, corpsD); aR(g, cx - 1, cy - 8, 2, 12, corpsD); }
  if (L.extra === 'lune') { aDisc(g, cx + rayon + 6, sommet + 2, 4, OUT); aDisc(g, cx + rayon + 6, sommet + 2, 3, '#ffe9a6'); aDisc(g, cx + rayon + 8, sommet + 1, 2, '#6f7bb5'); }
  if (L.extra === 'confettis') { ['#ffd76b', '#7bc8ff', '#7be07b', '#d29bff'].forEach((col, i) => { aP(g, cx - rayon - 4 + i * 3, sommet - 1 - (i % 2) * 3, col); aP(g, cx + rayon - 2 - i * 3, cy + rayon + 1 + (i % 2) * 2, col); }); }
  if (L.extra === 'pointe') { for (let i = 0; i < 6; i++) aP(g, cx + 1 + (i % 2), sommet - 2 - i, OUT); }
  if (L.extra === 'moches') { aDisc(g, cx - rayon + 2, cy - 2, 3, OUT); aDisc(g, cx - rayon + 2, cy - 2, 2, corps); aDisc(g, cx + rayon - 2, cy + 1, 3, OUT); aDisc(g, cx + rayon - 2, cy + 1, 2, corps); }
  if (L.extra === 'masque') { aR(g, cx - 4, sommet - 8, 9, 8, OUT); aR(g, cx - 3, sommet - 7, 7, 6, '#f4efe1'); aR(g, cx - 2, sommet - 5, 2, 1, OUT); aR(g, cx + 1, sommet - 5, 2, 1, OUT); aR(g, cx - 1, sommet - 3, 3, 1, OUT); }
  if (L.extra === 'casquette') { aR(g, cx - rayon, sommet - 4, 2 * rayon + 1, 5, OUT); aR(g, cx - rayon + 1, sommet - 3, 2 * rayon - 1, 3, '#2f5aa8'); aR(g, cx, sommet + 2, rayon + 2, 2, OUT); aR(g, cx + 1, sommet + 2, rayon + 1, 1, '#2f5aa8'); }
  if (L.extra === 'moustache') { aR(g, cx - 9, cy + 2, 7, 3, OUT); aR(g, cx + 3, cy + 2, 7, 3, OUT); aR(g, cx - 9, cy + 2, 7, 1, '#5a4632'); aR(g, cx + 3, cy + 2, 7, 1, '#5a4632'); }
  /* ---- la figure ---- */
  const eY = cy - (L.forme === 'pointu' ? 2 : 4), ecart = Math.max(3, Math.round(rayon * 0.45));
  aDisc(g, cx - ecart, eY, 3, OUT); aDisc(g, cx + ecart, eY, 3, OUT);
  aDisc(g, cx - ecart, eY, 2, yx); aDisc(g, cx + ecart, eY, 2, yx);
  aP(g, cx - ecart + 1, eY, OUT); aP(g, cx + ecart + 1, eY, OUT);
  if (c.boss) { aR(g, cx - 2, eY + 5, 5, 2, OUT); aR(g, cx - 1, eY + 4, 1, 1, '#ff5c5c'); }   // sourire maléfique
  else aR(g, cx - 2, eY + 5, 4, 1, corpsD);
}
// Le sprite (canevas prêt à dessiner) d'une créature : le PNG s'il existe, sinon le dessin du code.
function creatureSprite(c) {
  const im = creatureImage(c);
  if (im.etat === 'ok') return im.img;
  if (creatureSpriteCache[c.id]) return creatureSpriteCache[c.id];
  const { c: cv, g } = artCanvas(CREATURE_SPR_SIZE, CREATURE_SPR_SIZE);
  creatureDessin(g, c);
  const spr = artUp(cv);
  if (im.etat !== 'attente') creatureSpriteCache[c.id] = spr;
  return spr;
}
