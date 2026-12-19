/* ============================================================
   js/camp/portail.js — Le Portail des Ombres (v21.0) : l'entrée des combats, dessinée en code à l'ouest du hub, à côté des Ténèbres d'indice (qui reste le bâtiment de l'enquête).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   Le portail est posé à l'ouest, dans les arbres, LOIN du bâtiment « Ténèbres »
   de l'enquête (qui garde ses indices). Fermé (avant le Grand Feu) : dalle
   scellée, chaînes, couleurs mortes. Ouvert : vortex violet qui tourne, comme
   les portails de Dofus (idée de Coco). Le dessin suit le style des zones
   d'enquête (js/rendu/lieux.js) : pixel art 120×80 px d'art, mis à l'échelle ×2.
   ===================================================================== */

const PORTAIL_SPR_W = 120, PORTAIL_SPR_H = 80;   // en pixels d'art (× PX = 240×160 px du monde)
const portailCache = {};
let portailFrameT = 0;   // pour animer le vortex (le cache est régénéré à intervalle)

// Le sprite du portail (canevas 240×160), ouvert ou scellé. Mis en cache, réanimé toutes les ~0,4 s.
function portailSprite(ouvert) {
  const t = ouvert ? Math.floor(Date.now() / 400) : 0;   // 4 images de boucle pour le vortex
  const key = (ouvert ? '1-' : '0-') + t;
  if (portailCache[key]) return portailCache[key];
  const { c, g } = artCanvas(PORTAIL_SPR_W, PORTAIL_SPR_H);
  const pierre = ouvert ? '#4b3f6e' : '#3c3c48', pL = cLight(pierre, 0.22), pD = cDark(pierre, 0.32);
  // ombre au sol + brume violette
  aEll(g, 60, 76, 50, 4, 'rgba(0,0,0,0.28)');
  if (ouvert) for (const [cx, cy, rx, ry, a] of [[60, 74, 44, 4, 0.30], [26, 72, 20, 3, 0.2], [94, 72, 20, 3, 0.2]]) aEll(g, cx, cy, rx, ry, 'rgba(112,70,180,' + a + ')');
  // pierres dressées de chaque côté (menhirs tordus)
  const menhir = (x, h) => {
    aR(g, x - 7, 76 - h, 14, h + 1, OUT); aR(g, x - 6, 76 - h, 12, h, pierre);
    aR(g, x - 6, 76 - h, 3, h, pL); aR(g, x + 3, 76 - h, 3, h, pD);
    aP(g, x - 4, 76 - h + 2, pL); aP(g, x + 4, 74, pD);
  };
  menhir(14, 46); menhir(106, 46);
  // l'arche
  for (let y = 12; y <= 44; y++) {
    const dy = 44 - y, rO = 34, rI = 25;
    const wO = Math.floor(Math.sqrt(Math.max(0, rO * rO - dy * dy)));
    const wI = dy < rI ? Math.floor(Math.sqrt(rI * rI - dy * dy)) : -1;
    aR(g, 60 - wO - 1, y, 2 * wO + 3, 1, OUT);
    aR(g, 60 - wO, y, wO - wI, 1, y % 4 ? pierre : pD);
    aR(g, 60 + wI + 1, y, wO - wI, 1, y % 4 ? pierre : pD);
    if (wI < 0) aR(g, 60 - wO, y, 2 * wO + 1, 1, y % 4 ? pierre : pD);
  }
  aR(g, 55, 8, 11, 6, OUT); aR(g, 56, 9, 9, 4, pL); aP(g, 60, 11, ouvert ? '#c9a2ff' : '#555566');
  // l'intérieur : vortex qui tourne (ouvert) ou dalle scellée (fermé)
  const ix0 = 60 - 25, ix1 = 60 + 25;
  for (let y = 18; y <= 75; y++) {
    const dy = 44 - y;
    const wI = dy > 0 ? Math.floor(Math.sqrt(Math.max(0, 25 * 25 - dy * dy))) : 25;
    if (y > 44 || wI > 0) {
      const w = dy > 0 ? wI : 25;
      if (ouvert) {
        for (let x = 60 - w; x <= 60 + w; x++) {
          const dx = x - 60, dyv = y - 52;
          const ang = Math.atan2(dyv, dx) + t * 1.35;
          const d = Math.hypot(dx, dyv * 0.8);
          const v = (Math.sin(ang * 2.2 + d * 0.5) + 1) / 2;
          aP(g, x, y, d < 4 ? '#f3e6ff' : d < 9 ? '#c9a2ff' : v > 0.6 ? '#7a42d6' : v > 0.3 ? '#5b2fae' : '#3c1f7d');
        }
      } else {
        aR(g, 60 - w, y, 2 * w + 1, 1, y % 5 ? '#34343f' : '#2a2a33');
      }
    }
  }
  if (ouvert) {
    // lueur au pied du portail
    aEll(g, 60, 74, 26, 3, 'rgba(176,124,255,0.35)');
  } else {
    // scellé : chaînes croisées + cadenas
    aR(g, 60 - 25, 50, 51, 1, '#3d3d4a'); aR(g, 60 - 25, 64, 51, 1, '#3d3d4a');
    lChaine(g, 35, 26, 85, 74); lChaine(g, 85, 26, 35, 74);
    lCadenas(g, 60, 56);
  }
  const spr = artUp(c);
  if (ouvert) portailCache[key] = spr;   // on ne cache que l'ouvert (il change avec t, on évince les vieilles images)
  else portailCache['0-0'] = spr;
  // évite que le cache ne gonfle à l'infini : on garde la dernière image animée
  if (ouvert) { for (const k of Object.keys(portailCache)) if (k !== key && k[0] === '1') delete portailCache[k]; }
  return spr;
}

// Dessin dans le monde (appelé par scene.js). ouvert = après le Grand Feu.
function drawPortailOmbres() {
  const ouvert = campDispo();
  const spr = portailSprite(ouvert);
  const sx = Math.round(PORTAIL_OMBRES.x + PORTAIL_OMBRES.w / 2 - spr.width / 2);
  const sy = Math.round(PORTAIL_OMBRES.y + PORTAIL_OMBRES.h - spr.height);
  ctx.drawImage(spr, sx, sy);
  const t = Date.now() / 1000;
  if (ouvert) {
    // halo pulsant + étincelles qui montent
    const cx = sx + spr.width / 2, cy = sy + 104;
    ctx.fillStyle = 'rgba(176,124,255,' + (0.08 + 0.06 * Math.sin(t * 2.6)) + ')';
    ctx.fillRect(cx - 50, cy - 30, 100, 60);
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.5 + i / 5) % 1;
      ctx.fillStyle = 'rgba(226,200,255,' + (0.75 * (1 - k)) + ')';
      ctx.fillRect(Math.round(cx - 24 + i * 12 + Math.sin(t * 2 + i) * 3), Math.round(cy + 16 - k * 70), 3, 3);
    }
  }
  // halo « appuie sur E » devant l'entrée
  if (nearbyTarget && nearbyTarget.type === 'portail') {
    const tw = (Math.sin(Date.now() / 160) + 1) / 2;
    ctx.fillStyle = 'rgba(255,240,170,' + (0.35 + tw * 0.5) + ')';
    ctx.fillRect(PORTAIL_OMBRES.entree.x - 22, PORTAIL_OMBRES.entree.y - 10, 3, 3);
    ctx.fillRect(PORTAIL_OMBRES.entree.x + 20, PORTAIL_OMBRES.entree.y - 6, 3, 3);
    ctx.fillRect(PORTAIL_OMBRES.entree.x - 1, PORTAIL_OMBRES.entree.y - 18, 3, 3);
  }
}
// Pancarte du portail, même style que celles des zones (rendu/lieux.js).
const portailLabelW = {};
function drawPortailLabel() {
  const ouvert = campDispo();
  const nom = ouvert ? 'Portail des Ombres' : 'Portail scellé';
  const top = PORTAIL_OMBRES.y + PORTAIL_OMBRES.h - PORTAIL_SPR_H * PX;
  const cx = Math.round(PORTAIL_OMBRES.x + PORTAIL_OMBRES.w / 2);
  const em = pixEmoji(ouvert ? '🌀' : '🔒', 14, 3);
  ctx.drawImage(em, Math.round(cx - em.width / 2), Math.round(top - 14 - em.height / 2));
  ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", sans-serif';
  const tw = portailLabelW[nom] || (portailLabelW[nom] = Math.ceil(ctx.measureText(nom).width));
  const pw = tw + 18, ph = 18, px = Math.round(cx - pw / 2), py = Math.round(top - 50 - ph / 2);
  ctx.fillStyle = OUT; ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4);
  ctx.fillStyle = ouvert ? '#4b3f6e' : '#5b6472'; ctx.fillRect(px, py, pw, ph);
  ctx.fillStyle = cLight(ouvert ? '#4b3f6e' : '#5b6472', 0.25); ctx.fillRect(px, py, pw, 2);
  ctx.fillStyle = cDark(ouvert ? '#4b3f6e' : '#5b6472', 0.3); ctx.fillRect(px, py + ph - 2, pw, 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = OUT;
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) ctx.fillText(nom, cx + ox, py + ph / 2 + 1 + oy);
  ctx.fillStyle = '#fff3d2'; ctx.fillText(nom, cx, py + ph / 2 + 1);
}
