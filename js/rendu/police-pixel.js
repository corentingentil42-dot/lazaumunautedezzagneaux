/* ============================================================
   js/rendu/police-pixel.js — Police pixel des mini-jeux (texte net, contour sombre) : glyphes et fonctions daTexte / daCoupe.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   Glyphes tirés de la police « Jersey 10 » — Copyright 2023 The Soft Type Project Authors (https://github.com/scfried/soft-type-jersey),
   SIL Open Font License 1.1 (https://openfontlicense.org). Redessinés ici case par case : aucun fichier de police à charger, zéro flou.
   Chaque glyphe : [avance, décalage à gauche, hauteur au-dessus de la ligne de base, "rangées en hexadécimal (bit 0 = colonne de gauche)"].
   Majuscules = 10 cases de haut. « s » = taille d'une case en pixels du canevas logique (2 = comme les pixels du hub).
   ===================================================================== */
const DA_GLYPHES = {
  " ":[4,0,0,""],"!":[3,0,10,"3,3,3,3,3,3,3,0,3,3"],"\"":[6,0,10,"1b,1b,1b"],"#":[12,0,10,"330,330,7fc,198,198,cc,cc,1ff,66,66"],"$":[8,0,11,"8,3e,7f,6b,b,3f,7e,68,6b,7f,3e,8"],
  "%":[12,0,10,"204,30e,19b,ce,64,130,398,6cc,386,102"],"&":[11,0,10,"1e,3f,33,33,1e,1bf,1f3,e3,1ff,3be"],"'":[3,0,10,"3,3,3"],"(":[5,0,10,"c,6,3,3,3,3,3,3,3,3,6,c"],
  ")":[5,0,10,"3,6,c,c,c,c,c,c,c,c,6,3"],"*":[6,0,10,"4,15,4,a"],"+":[7,0,8,"c,c,3f,3f,c,c"],",":[3,0,2,"3,3,2,1"],"-":[7,0,6,"3f,3f"],".":[3,0,2,"3,3"],
  "/":[6,0,10,"18,18,18,c,c,c,6,6,6,3,3,3"],"0":[7,0,10,"1e,3f,33,33,33,33,33,33,3f,1e"],"1":[4,0,10,"7,7,6,6,6,6,6,6,6,6"],"2":[8,0,10,"3e,7f,63,70,38,1c,e,7,7f,7f"],
  "3":[8,0,10,"3e,7f,63,60,3c,3c,60,63,7f,3e"],"4":[7,0,10,"30,38,3c,36,33,33,3f,3f,30,30"],"5":[7,0,10,"3f,3f,3,3,1f,3e,30,33,3f,1e"],"6":[8,0,10,"3e,7f,63,3,3f,7f,63,63,7f,3e"],
  "7":[7,0,10,"3f,3f,30,30,38,1c,1c,c,c,c"],"8":[8,0,10,"3e,7f,63,63,3e,7f,63,63,7f,3e"],"9":[8,0,10,"3e,7f,63,63,7f,7e,60,63,7f,3e"],":":[3,0,8,"3,3,0,0,0,0,3,3"],
  ";":[3,0,8,"3,3,0,0,0,0,3,3,2,1"],"<":[9,0,9,"e0,f8,3e,f,7,f,3e,f8,e0"],"=":[7,0,7,"3f,3f,0,3f,3f"],">":[9,0,9,"7,1f,7c,f0,e0,f0,7c,1f,7"],"?":[7,0,10,"1e,3f,33,38,1c,c,c,0,c,c"],
  "@":[12,0,10,"1fc,3fe,707,6f3,6fb,6db,6fb,3b3,7,1fe,fc"],"A":[8,0,10,"8,1c,3e,77,63,63,7f,7f,63,63"],"B":[8,0,10,"3f,7f,63,63,3f,7f,63,63,7f,3f"],"C":[8,0,10,"3e,7f,67,3,3,3,3,67,7f,3e"],
  "D":[8,0,10,"3f,7f,73,63,63,63,63,73,7f,3f"],"E":[7,0,10,"3f,3f,3,3,1f,1f,3,3,3f,3f"],"F":[7,0,10,"3f,3f,3,3,1f,1f,3,3,3,3"],"G":[8,0,10,"3e,7f,67,3,7b,7b,63,67,7f,3e"],
  "H":[8,0,10,"63,63,63,63,7f,7f,63,63,63,63"],"I":[3,0,10,"3,3,3,3,3,3,3,3,3,3"],"J":[7,0,10,"30,30,30,30,30,30,30,3b,3f,1e"],"K":[7,0,10,"33,33,33,1b,f,1f,3b,33,33,33"],
  "L":[6,0,10,"3,3,3,3,3,3,3,3,1f,1f"],"M":[10,0,10,"183,1c7,1ef,1ff,1bb,193,183,183,183,183"],"N":[9,0,10,"c7,c7,cf,cf,df,db,fb,f3,f3,e3"],"O":[8,0,10,"3e,7f,77,63,63,63,63,77,7f,3e"],
  "P":[8,0,10,"3f,7f,63,63,63,7f,3f,3,3,3"],"Q":[8,0,10,"3e,7f,77,63,63,63,63,77,7f,1e,78,70"],"R":[8,0,10,"3f,7f,63,63,63,3f,7f,63,63,63"],"S":[8,0,10,"3e,7f,63,3,3f,7e,60,63,7f,3e"],
  "T":[7,0,10,"3f,3f,c,c,c,c,c,c,c,c"],"U":[8,0,10,"63,63,63,63,63,63,63,77,7f,3e"],"V":[8,0,10,"63,63,63,63,63,36,36,1c,1c,8"],"W":[11,0,10,"333,333,333,333,333,333,333,3ff,1ce,84"],
  "X":[8,0,10,"63,63,77,3e,1c,3e,77,63,63,63"],"Y":[9,0,10,"c3,c3,c3,c3,e7,7e,3c,18,18,18"],"Z":[9,0,10,"ff,ff,e0,70,38,1c,e,7,ff,ff"],"[":[5,0,10,"f,3,3,3,3,3,3,3,3,3,f"],
  "\\":[6,0,10,"3,3,3,6,6,6,c,c,c,18,18,18"],"]":[5,0,10,"f,c,c,c,c,c,c,c,c,c,f"],"^":[8,0,9,"1c,3e,77,63"],"_":[8,0,0,"7f,7f"],"`":[3,0,12,"1,3,6"],"a":[8,0,8,"3e,7f,60,7e,7f,63,7f,6e"],
  "b":[8,0,10,"3,3,3b,7f,63,63,63,63,7f,3f"],"c":[8,0,8,"3e,7f,63,3,3,63,7f,3e"],"d":[8,0,10,"60,60,7e,7f,63,63,63,63,7f,6e"],"e":[8,0,8,"3e,7f,63,7f,7f,3,7f,3e"],
  "f":[6,0,10,"1c,1e,6,1f,1f,6,6,6,6,6"],"g":[8,0,8,"7e,7f,63,63,63,7f,6e,60,7f,3e"],"h":[8,0,10,"3,3,3b,7f,63,63,63,63,63,63"],"i":[3,0,10,"3,3,0,3,3,3,3,3,3,3"],
  "j":[4,0,10,"6,6,0,6,6,6,6,6,6,6,7,3"],"k":[7,0,10,"3,3,33,33,1b,f,1b,33,33,33"],"l":[3,0,10,"3,3,3,3,3,3,3,3,3,3"],"m":[11,0,8,"19b,3ff,333,333,333,333,333,333"],
  "n":[8,0,8,"3b,7f,63,63,63,63,63,63"],"o":[8,0,8,"3e,7f,63,63,63,63,7f,3e"],"p":[8,0,8,"3b,7f,63,63,63,63,7f,3f,3,3"],"q":[8,0,8,"7e,7f,63,63,63,63,7f,6e,60,60"],
  "r":[7,0,8,"1b,3f,17,3,3,3,3,3"],"s":[7,0,8,"1e,3f,3,1f,3e,30,3f,1e"],"t":[6,0,10,"4,6,6,1f,1f,6,6,6,1e,1c"],"u":[8,0,8,"63,63,63,63,63,63,7f,6e"],"v":[8,0,8,"63,63,63,63,77,3e,1c,8"],
  "w":[11,0,8,"333,333,333,333,333,3b7,1fe,cc"],"x":[8,0,8,"63,77,3e,1c,3e,77,63,63"],"y":[7,0,8,"33,33,33,33,37,3e,1c,e,7,3"],"z":[8,0,8,"7f,7f,70,38,1c,e,7f,7f"],
  "{":[5,0,10,"c,6,6,6,6,3,3,6,6,6,6,c"],"|":[3,0,10,"3,3,3,3,3,3,3,3,3,3,3,3"],"}":[5,0,10,"3,6,6,6,6,c,c,6,6,6,6,3"],"~":[8,0,7,"4e,7f,7f,39"],
  "À":[8,0,14,"4,c,18,0,8,1c,3e,77,63,63,7f,7f,63,63"],"Á":[8,0,14,"10,18,8,0,8,1c,3e,77,63,63,7f,7f,63,63"],"Â":[8,0,14,"8,1c,36,0,8,1c,3e,77,63,63,7f,7f,63,63"],
  "Ä":[8,0,13,"36,36,0,8,1c,3e,77,63,63,7f,7f,63,63"],"Ç":[8,0,10,"3e,7f,67,3,3,3,3,67,7f,3e,8,10,18,18"],"È":[7,0,14,"4,c,18,0,3f,3f,3,3,1f,1f,3,3,3f,3f"],
  "É":[7,0,14,"10,18,8,0,3f,3f,3,3,1f,1f,3,3,3f,3f"],"Ê":[7,0,14,"8,1c,36,0,3f,3f,3,3,1f,1f,3,3,3f,3f"],"Ë":[7,0,13,"36,36,0,3f,3f,3,3,1f,1f,3,3,3f,3f"],
  "Î":[4,0,14,"6,f,9,0,6,6,6,6,6,6,6,6,6,6"],"Ï":[4,-1,13,"33,33,0,c,c,c,c,c,c,c,c,c,c"],"Ô":[8,0,14,"8,1c,36,0,3e,7f,77,63,63,63,63,77,7f,3e"],
  "Ö":[8,0,13,"36,36,0,3e,7f,77,63,63,63,63,77,7f,3e"],"Ù":[8,0,14,"4,c,18,0,63,63,63,63,63,63,63,77,7f,3e"],"Û":[8,0,14,"8,1c,36,0,63,63,63,63,63,63,63,77,7f,3e"],
  "Ü":[8,0,13,"36,36,0,63,63,63,63,63,63,63,77,7f,3e"],"Ÿ":[9,0,13,"66,66,0,c3,c3,c3,c3,e7,7e,3c,18,18,18"],"à":[8,0,12,"4,c,18,0,3e,7f,60,7e,7f,63,7f,6e"],
  "á":[8,0,12,"10,18,c,0,3e,7f,60,7e,7f,63,7f,6e"],"â":[8,0,12,"8,1c,36,0,3e,7f,60,7e,7f,63,7f,6e"],"ä":[8,0,11,"36,36,0,3e,7f,60,7e,7f,63,7f,6e"],
  "ç":[8,0,8,"3e,7f,63,3,3,63,7f,3e,8,10,18,18"],"è":[8,0,12,"4,c,18,0,3e,7f,63,7f,7f,3,7f,3e"],"é":[8,0,12,"10,18,c,0,3e,7f,63,7f,7f,3,7f,3e"],"ê":[8,0,12,"8,1c,36,0,3e,7f,63,7f,7f,3,7f,3e"],
  "ë":[8,0,11,"36,36,0,3e,7f,63,7f,7f,3,7f,3e"],"î":[4,0,12,"6,f,9,0,0,6,6,6,6,6,6,6"],"ï":[4,-1,11,"33,33,0,0,c,c,c,c,c,c,c"],"ô":[8,0,12,"8,1c,36,0,3e,7f,63,63,63,63,7f,3e"],
  "ö":[8,0,11,"36,36,0,3e,7f,63,63,63,63,7f,3e"],"ù":[8,0,12,"4,c,18,0,63,63,63,63,63,63,7f,6e"],"û":[8,0,12,"8,1c,36,0,63,63,63,63,63,63,7f,6e"],"ü":[8,0,11,"36,36,0,63,63,63,63,63,63,7f,6e"],
  "ÿ":[7,0,12,"33,33,0,0,33,33,33,33,37,3e,1c,e,7,3"],"Œ":[11,0,10,"3fe,3ff,77,63,1e3,1e3,63,77,3ff,3fe"],"œ":[12,0,8,"3fe,7ff,663,7e3,7e3,63,7ff,3fe"],
  "Æ":[13,0,10,"fc8,fdc,fe,f7,7e3,7e3,ff,ff,fe3,fe3"],"æ":[12,0,8,"3be,7ff,660,7fe,7ff,73,7ff,3ee"],"«":[11,0,8,"108,39c,1ce,e7,1ce,39c,108"],"»":[11,0,8,"42,e7,1ce,39c,1ce,e7,42"],
  "°":[7,0,12,"c,1e,33,33,1e,c"],"·":[3,0,6,"3,3"],"×":[8,0,8,"22,77,3e,1c,3e,77,22"],"÷":[7,0,9,"c,c,0,3f,3f,0,c,c"],"’":[3,0,10,"3,3,2,1"],"‘":[3,0,10,"2,1,3,3"],"“":[6,0,10,"12,9,1b,1b"],
  "”":[6,0,10,"1b,1b,12,9"],"…":[9,0,2,"db,db"],"–":[8,0,6,"7f,7f"],"—":[11,0,6,"3ff,3ff"],"•":[4,0,7,"7,7,7"],"€":[9,0,9,"7c,fe,c6,1f,6,1f,c6,fe,7c"],
  "ñ":[8,0,13,"4,2e,3a,10,0,3b,7f,63,63,63,63,63,63"],"Ñ":[9,0,15,"8,5c,74,20,0,c7,c7,cf,cf,df,db,fb,f3,f3,e3"],"ó":[8,0,12,"10,18,c,0,3e,7f,63,63,63,63,7f,3e"],
  "Ó":[8,0,14,"10,18,8,0,3e,7f,77,63,63,63,63,77,7f,3e"],"í":[3,0,12,"4,6,3,0,0,3,3,3,3,3,3,3"],"Í":[3,0,14,"4,6,2,0,3,3,3,3,3,3,3,3,3,3"],"ú":[8,0,12,"10,18,c,0,63,63,63,63,63,63,7f,6e"],
  "Ú":[8,0,14,"10,18,8,0,63,63,63,63,63,63,63,77,7f,3e"],"▶":[8,0,8,"3,f,3f,7f,3f,f,3"],"◀":[8,0,8,"60,78,7e,7f,7e,78,60"],"→":[10,0,8,"30,70,ff,1ff,ff,70,30"],
  "←":[10,0,8,"18,1c,1fe,1ff,1fe,1c,18"],"↑":[8,0,9,"8,1c,3e,7f,1c,1c,1c,1c"],"↓":[8,0,9,"1c,1c,1c,1c,7f,3e,1c,8"],"⬇":[8,0,9,"1c,1c,1c,1c,7f,3e,1c,8"],"✓":[9,0,8,"80,c0,e0,73,3f,1e,c"],
  "↶":[10,0,9,"c,e,ff,3fe,18c,180,e0,78"]
};
DA_GLYPHES["♛"] = [11, 1, 9, "111,139,1bb,1ff,1ff,0,1ff"];   // la couronne de la voiture dorée
const DA_CACHE = new Map();

function daGlyphe(ch) {
  if (ch === '\u00a0' || ch === '\u202f') ch = ' ';
  let g = DA_GLYPHES[ch];
  if (!g) return null;
  if (!g.rangs) g.rangs = g[3] ? g[3].split(',').map(h => parseInt(h, 16)) : [];
  return g;
}
// découpe un texte en morceaux : lettres de la police, ou émoji (dessiné avec pixEmoji)
function daSignes(t) {
  const out = [];
  for (const ch of String(t)) {
    if (ch === '\ufe0f' || ch === '\u200d' || ch === '\u2640' || ch === '\u2642') continue;   // variantes invisibles des émojis
    const g = daGlyphe(ch);
    if (g) out.push({ g });
    else if (ch.codePointAt(0) > 0x2000) out.push({ e: ch });
    else out.push({ g: daGlyphe('?') });
  }
  return out;
}
const DA_EMOJI_W = 12;   // largeur d'un émoji, en cases de police
function daLargeurCases(signes) { let w = 0; for (const s of signes) w += s.g ? s.g[0] : DA_EMOJI_W; return w; }
function daMesure(t, s) { return daLargeurCases(daSignes(t)) * (s || 2); }

// Le texte est rendu une fois en petit (1 case = 1 pixel), avec son contour, puis agrandi sans lissage.
function daRendu(t, col, contour) {
  const cle = t + '|' + col + '|' + contour;
  let r = DA_CACHE.get(cle);
  if (r) return r;
  const signes = daSignes(t), larg = daLargeurCases(signes);
  const HAUT = 15, BAS = 4, W = larg + 4, H = HAUT + BAS + 2, base = HAUT + 1;   // cases au-dessus / au-dessous de la ligne de base
  const forme = artCanvas(W, H), g = forme.g;
  let x = 2;
  const emojis = [];
  g.fillStyle = col;
  for (const s of signes) {
    if (!s.g) { emojis.push({ e: s.e, x }); x += DA_EMOJI_W; continue; }
    const [adv, dx, top] = s.g, rangs = s.g.rangs;
    for (let j = 0; j < rangs.length; j++) for (let i = 0, b = rangs[j]; b; i++, b >>>= 1) if (b & 1) g.fillRect(x + dx + i, base - top + j, 1, 1);
    x += adv;
  }
  const sortie = artCanvas(W, H), o = sortie.g;
  if (contour) {
    const sil = artCanvas(W, H), sg = sil.g;
    sg.drawImage(forme.c, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = contour; sg.fillRect(0, 0, W, H);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (ox || oy) o.drawImage(sil.c, ox, oy);
    o.drawImage(sil.c, 0, 2);   // une ombre d'un cran vers le bas, comme les pancartes du hub
  }
  o.drawImage(forme.c, 0, 0);
  for (const em of emojis) { const im = pixEmoji(em.e, DA_EMOJI_W - 3, 1); o.drawImage(im, em.x, base - 10); }
  r = { c: sortie.c, larg, base };
  if (DA_CACHE.size > 500) DA_CACHE.clear();
  DA_CACHE.set(cle, r);
  return r;
}
/* Écrit « t » : (x, y) = point d'ancrage, y au MILIEU des majuscules. o : { align: 'center' | 'left' | 'right', contour: couleur | false }.
   Renvoie la largeur en pixels. */
function daTexte(ctx, t, x, y, col, s, o) {
  if (t === '' || t == null) return 0;
  s = s || 2; o = o || {};
  const contour = o.contour === false ? '' : (o.contour || OUT);
  const r = daRendu(String(t), col || '#fff6dd', contour), w = r.larg * s;
  const align = o.align || 'center';
  const gx = Math.round(align === 'center' ? x - w / 2 : (align === 'right' ? x - w : x));
  const lisse = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  ctx.drawImage(r.c, gx - 2 * s, Math.round(y + 5 * s) - r.base * s, r.c.width * s, r.c.height * s);
  ctx.imageSmoothingEnabled = lisse;
  return w;
}
function daCoupe(t, largeur, s) {   // découpe en lignes qui tiennent dans « largeur » pixels
  const lignes = []; let cur = '';
  for (const m of String(t).split(' ')) {
    const essai = cur ? cur + ' ' + m : m;
    if (cur && daMesure(essai, s) > largeur) { lignes.push(cur); cur = m; } else cur = essai;
  }
  if (cur) lignes.push(cur);
  return lignes;
}
