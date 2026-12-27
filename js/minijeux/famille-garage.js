/* ============================================================
   js/minijeux/famille-garage.js — Famille, épreuve 2 « Le garage de Papy » : voitures qui bloquent façon Rush Hour (glisser les voitures, libérer la sortie pour la voiture de Coco).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 2 — LE GARAGE DE PAPY (blocage, façon « Rush Hour » / « Unblock Me »). Un parking 6×6 encombré de voitures (chacune a la photo d'un pote
   comme conducteur) et la voiture dorée de Coco, qui doit sortir par la droite de la 3ᵉ ligne. Chaque voiture ne glisse que dans son axe (les horizontales
   à l'horizontale, les verticales à la verticale) et ne peut ni traverser ni sortir. On GLISSE une voiture avec le doigt (ou la souris) : au relâché elle
   se cale sur la case la plus proche. Un coup = une voiture déplacée (d'autant de cases qu'on veut). Trois garages de suite : facile, moyen, dur.
   Les casse-têtes viennent d'une BANQUE pré-calculée (GA_BANQUE, générée par outils/generer-garage.js : tous résolubles, avec leur nombre minimal de coups).
   Budget de coups = GA.BUDGET[0] × minimum + GA.BUDGET[1] ; « Annuler » rend le dernier coup mais en compte un de plus. Budget dépassé : une pelote se défait et
   on repart d'un autre garage du même niveau. Logique pure (gaLire, gaPlage, entree, step) : testable sans navigateur.
   ===================================================================== */
const GA = { CELL: 58, X0: 110, Y0: 92, BUDGET: [2, 6], NIV: ['facile', 'moyen', 'dur'], BTN: { x: 566, y: 340, w: 188, h: 46 } };

// ---- BANQUE (générée par outils/generer-garage.js ; ne pas éditer à la main) ----
//BANQUE-DEBUT
const GA_BANQUE = { "facile": [ [ "CC.JJ.LL.EK.AA.EKG.HH.FG..DDFBIIMM.B", 6 ], [ "...JJ.DD.IIF..AAKFG.BBKFGHEECC.H....", 7 ], [ "FFFJJJGG..B..AA.B.DEE.HHDK..CC.KIII.", 6 ], [ ".J..KKCJDDD.CAA.FHE.GGFHE.LLII.BB...", 7 ], [ "...IDDCCCIEE..AA.KHHJ.BKLFJ.BGLF...G", 6 ], [ ".EE.FF...CB..AACB.DDDGG..IHH...I....", 7 ], [ "B.EEJFB..KJFBAAKJ..LDDDH.LII.H.CC.GG", 9 ], [ ".IIIHH...BJ.AAGBJ.E.G.CCE..D...FFD..", 7 ], [ "BB.F.MCG.F.MCGAA.DLJJ.IDL.KKIDLHHHEE", 7 ], [ "....HH.GG.KCF.AAKCF.BBBC.IDD...IJJEE", 7 ] ], "moyen": [ [ "DDE.....EIGGAAEI.HCC...HJJJ.BF....BF", 15 ], [ "LKKJJ.L.DDE.AAG.EIMMGB.I..GBCFHHH.CF", 11 ], [ "G..MIIG..MBH..AABHDLLFBEDJKF.E.JK.CC", 11 ], [ ".DDDC..E..CJBEAACJBG..IIBGFFF..HH.KK", 11 ], [ "DDLLC.KH..C.KHAAC..I.BB.FIJJEEFGGG..", 12 ], [ ".LLL.BKKII.BAA.H.G..FH.GE.FJJ.EDDCCC", 11 ], [ "I.H..EI.HDDE.AACL.BBKCL..FKGGG.F.JJ.", 11 ], [ "KK.ICC..EIFFAAEI..DGBB..DG...JLL.HHJ", 13 ], [ "HH......GDDDAAG.KJE.B.KJEFB.II.F.CC.", 12 ], [ "B..JJ.B...I...AAIHCFFFIHCDKGGL.DKEEL", 13 ] ], "dur": [ [ ".H.CC..HDDL.AAK.LGI.K.EGIBBBE.JJFF..", 17 ], [ "G..JJ.G.BBBFAA.HKFIICHKL.ECH.L.E.DDD", 17 ], [ "FGGGH.F.DDH..AAMHEIICM.EL.CBBBLJJKK.", 17 ], [ "FF..G..EEEG.AAJ...C.J.KICBDDKI.B.HH.", 18 ], [ ".BBB...GGJD.AAFJDCL.FIDCLKKI.H.EE..H", 18 ], [ "DJ.HH.DJC..FAACK.F..CKEFGGG.E.BB.II.", 17 ] ] };
//BANQUE-FIN

function gaLire(s) {   // chaîne de 36 caractères -> voitures [{id, h, len, r, c, pos}] (pos = case de tête le long de l'axe)
  const v = {}; for (let i = 0; i < 36; i++) { const ch = s[i]; if (ch === '.') continue; (v[ch] = v[ch] || []).push(i); }
  return Object.keys(v).sort().map(id => { const cs = v[id], h = cs.length < 2 || cs[1] === cs[0] + 1; const r = Math.floor(cs[0] / 6), c = cs[0] % 6; return { id, h, len: cs.length, r, c, pos: h ? c : r }; });
}
function gaCases(car, p) { const o = []; for (let k = 0; k < car.len; k++) o.push(car.h ? [car.r, p + k] : [p + k, car.c]); return o; }
function gaPlage(a, i) {   // [min, max] des positions atteignables par la voiture i (les autres voitures restent sur leur case entière)
  const occ = new Set(); a.cars.forEach((c, j) => { if (j !== i) for (const [r, k] of gaCases(c, Math.round(c.pos))) occ.add(r * 6 + k); });
  const car = a.cars[i], p0 = Math.round(car.pos); let lo = p0, hi = p0;
  const libre = (p) => gaCases(car, p).every(([r, c]) => !occ.has(r * 6 + c));
  while (lo - 1 >= 0 && libre(lo - 1)) lo--;
  while (hi + 1 + car.len - 1 <= 5 && libre(hi + 1)) hi++;
  return [lo, hi];
}
function gaNouveau(a) {
  const liste = GA_BANQUE[GA.NIV[a.manche]], [s, mini] = liste[Math.floor(a.rnd() * liste.length)];
  const potes = ecMelange(amPotes().filter(p => p !== 'coco'), a.rnd);
  a.cars = gaLire(s); a.mini = mini; a.limite = Math.round(mini * GA.BUDGET[0] + GA.BUDGET[1]);
  a.cars.forEach((c, k) => { c.pote = c.id === 'A' ? (amPotes().includes('coco') ? 'coco' : potes[0]) : potes[k % potes.length]; });
  a.coups = 0; a.histo = []; a.drag = null; a.pause = 0; a.sortie = false; a.ev = null;
}
function gaPos(a) { return a.cars.map(c => Math.round(c.pos)); }

function gaEntree(a, ev, fm) {
  if (a.pause > 0 || a.ev) return;
  const B = GA.BTN;
  if (ev.t === 'd') {
    if (ev.x >= B.x && ev.x <= B.x + B.w && ev.y >= B.y && ev.y <= B.y + B.h) {
      if (a.histo.length) { const p = a.histo.pop(); a.cars.forEach((c, i) => c.pos = p[i]); a.coups++; Snd.play('carte'); if (a.coups > a.limite) a.ev = 'hit'; }
      return;
    }
    const col = Math.floor((ev.x - GA.X0) / GA.CELL), row = Math.floor((ev.y - GA.Y0) / GA.CELL);
    if (col < 0 || row < 0 || col > 5 || row > 5) return;
    const i = a.cars.findIndex(c => gaCases(c, Math.round(c.pos)).some(([r, k]) => r === row && k === col));
    if (i < 0) return;
    const [lo, hi] = gaPlage(a, i), car = a.cars[i];
    a.drag = { i, p0: Math.round(car.pos), m0: car.h ? ev.x : ev.y, lo, hi, avant: gaPos(a) };
    Snd.play('carte');
  } else if (ev.t === 'm') {
    const d = a.drag; if (!d) return;
    const car = a.cars[d.i], delta = ((car.h ? ev.x : ev.y) - d.m0) / GA.CELL;
    car.pos = Math.max(d.lo, Math.min(d.hi, d.p0 + delta));
  } else if (ev.t === 'u') {
    const d = a.drag; if (!d) return; a.drag = null;
    const car = a.cars[d.i]; car.pos = Math.max(d.lo, Math.min(d.hi, Math.round(car.pos)));
    if (car.pos === d.p0) return;
    a.histo.push(d.avant); a.coups++; Snd.play('pose');
    if (a.cars.find(c => c.id === 'A').pos >= 4) { a.pause = 1.2; a.sortie = true; Snd.play('paire'); a.banner = { text: a.manche + 1 >= GA.NIV.length ? 'La voiture de Coco est sortie !' : 'Dégagé !', t: 1.2, col: '#ffe27a', x: 320, y: 60 }; }
    else if (a.coups > a.limite) a.ev = 'hit';
  }
}

function gaPeindre(g) {   // le garage de Papy : mur avec panneau à outils, sol en béton, pneus, taches d'huile
  aR(g, 0, 0, 400, 250, '#8d8c88');
  for (let y = 40; y < 232; y += 32) for (let x = 0; x < 400; x += 48) { const h = hash2(x, y, 21); aR(g, x, y, 47, 31, h < 0.5 ? '#94938e' : '#8a8985'); aR(g, x, y, 47, 1, '#a6a59f'); aR(g, x, y + 30, 47, 1, '#77766f'); aR(g, x + 46, y, 1, 31, '#77766f'); }
  for (let i = 0; i < 260; i++) aP(g, Math.floor(hash2(i, 1, 6) * 400), 40 + Math.floor(hash2(i, 2, 6) * 192), hash2(i, 3, 6) < 0.5 ? '#75746e' : '#b0afa8');
  // le mur du haut et le panneau à outils
  aR(g, 0, 0, 400, 40, '#a8553f'); for (let y = 4, k = 0; y < 40; y += 8, k++) { aR(g, 0, y, 400, 1, '#87412f'); for (let x = (k % 2) * 8; x < 400; x += 16) aR(g, x, y - 7, 1, 7, '#87412f'); }
  aR(g, 0, 40, 400, 2, OUT); aR(g, 0, 42, 400, 3, 'rgba(0,0,0,0.2)');
  // pneus empilés à droite
  for (let k = 0; k < 3; k++) { const y = 222 - k * 10; aEll(g, 370, y, 19, 8, OUT); aEll(g, 370, y, 18, 7, '#33333a'); aEll(g, 370, y - 1, 9, 3, OUT); aEll(g, 370, y - 1, 8, 2, '#5a5a62'); aR(g, 356, y - 4, 8, 1, '#55555e'); }
  // bidon d'huile et tache
  aEll(g, 300, 226, 24, 6, 'rgba(30,26,22,0.35)'); aEll(g, 312, 229, 10, 3, 'rgba(30,26,22,0.35)');
  aR(g, 9, 207, 20, 24, OUT); aR(g, 10, 208, 18, 22, '#3f74b8'); aR(g, 10, 208, 4, 22, '#6b9fdc'); aR(g, 10, 214, 18, 3, '#e8e0d0'); aR(g, 16, 204, 6, 4, OUT);
  // la bande jaune et noire au sol
  aR(g, 0, 232, 400, 18, OUT); for (let x = -18; x < 400; x += 20) for (let k = 0; k < 16; k++) aR(g, x + k, 249 - k - 0, 10, 1, '#f2c531');
}
function gaFond(ctx) { daDecor(ctx, 'garage', gaPeindre); }
function gaVoiture(ctx, car, i, drag) {   // une voiture vue de dessus, en gros pixels, avec la photo sur le toit
  const C = GA.CELL, p = car.pos, x = Math.round((GA.X0 + (car.h ? p : car.c) * C) / 2) * 2, y = Math.round((GA.Y0 + (car.h ? car.r : p) * C) / 2) * 2;
  const w = car.h ? car.len * C : C, h = car.h ? C : car.len * C;
  const cible = car.id === 'A', col = cible ? '#f2b925' : amCouleur(car.pote), sombre = cDark(col, 0.3), clair = cLight(col, 0.3);
  daR(ctx, x + 8, y + 10, w - 12, h - 10, 'rgba(0,0,0,0.3)');
  // les roues
  if (car.h) for (const wx of [x + 10, x + w - 26]) { daR(ctx, wx, y + 2, 16, 8, OUT); daR(ctx, wx, y + h - 10, 16, 8, OUT); }
  else for (const wy of [y + 10, y + h - 26]) { daR(ctx, x + 2, wy, 8, 16, OUT); daR(ctx, x + w - 10, wy, 8, 16, OUT); }
  daCadre(ctx, x + 4, y + 4, w - 8, h - 8, col, 4);
  daR(ctx, x + 8, y + 8, w - 16, 4, clair); daR(ctx, x + 8, y + 8, 4, h - 16, clair); daR(ctx, x + 8, y + h - 12, w - 16, 4, sombre); daR(ctx, x + w - 12, y + 12, 4, h - 20, sombre);
  // pare-brise, lunette arrière, phares
  const vitre = '#9fd4e8';
  if (car.h) {
    daCadre(ctx, x + w - 32, y + 12, 12, h - 24, vitre, 2); daCadre(ctx, x + 16, y + 14, 10, h - 28, vitre, 2);
    daR(ctx, x + w - 8, y + 10, 4, 8, '#fff6c0'); daR(ctx, x + w - 8, y + h - 18, 4, 8, '#fff6c0'); daR(ctx, x + 4, y + 10, 4, 8, '#ff6a5a'); daR(ctx, x + 4, y + h - 18, 4, 8, '#ff6a5a');
  } else {
    daCadre(ctx, x + 12, y + 16, w - 24, 10, vitre, 2); daCadre(ctx, x + 14, y + h - 26, w - 28, 10, vitre, 2);
    daR(ctx, x + 10, y + 4, 8, 4, '#fff6c0'); daR(ctx, x + w - 18, y + 4, 8, 4, '#fff6c0'); daR(ctx, x + 10, y + h - 8, 8, 4, '#ff6a5a'); daR(ctx, x + w - 18, y + h - 8, 8, 4, '#ff6a5a');
  }
  const T = Math.min(C - 18, 40), tx = Math.round((x + w / 2 - T / 2) / 2) * 2, ty = Math.round((y + h / 2 - T / 2) / 2) * 2;
  amTuile(ctx, car.pote, tx, ty, T);
  if (cible) daTexte(ctx, '♛', tx + T / 2, ty - 4, '#fff6c0', 2);
  if (drag) { const c = '#fff6dc'; daR(ctx, x, y, w, 2, c); daR(ctx, x, y + h - 2, w, 2, c); daR(ctx, x, y, 2, h, c); daR(ctx, x + w - 2, y, 2, h, c); }
}

FM_ACTS.push({
  num: 2, nom: 'Le garage de Papy', sous: 'Libère la voiture de Coco',
  echec: { titre: 'PAPY NE RETROUVE PLUS SES CLÉS…', msg: 'Trop de manœuvres, le garage est bouché pour de bon.' },
  tips: ['Le garage de Papy est bouché ! Glisse les voitures (dans leur sens seulement) pour libérer la voiture dorée de Coco : elle doit sortir par la droite.',
         'Trois garages de plus en plus embouteillés. Chaque voiture déplacée = un coup, trop de coups et une pelote se défait. « Annuler » aide (mais coûte un coup).'],
  init(a, rnd) { a.rnd = rnd; a.manche = 0; a.banner = null; gaNouveau(a); },
  entree: gaEntree,
  step(a, dt, fm) {
    if (a.pause > 0) {
      a.pause -= dt;
      const t = a.cars.find(c => c.id === 'A'); if (a.sortie) t.pos = Math.min(7, t.pos + dt * 5);   // la voiture de Coco quitte le garage
      if (a.pause <= 0) { if (a.manche + 1 >= GA.NIV.length) return 'win'; a.manche++; gaNouveau(a); }
      return null;
    }
    if (a.ev) { const e = a.ev; a.ev = null; return e; }
    return null;
  },
  onHit(a, fm) { gaNouveau(a); a.banner = { text: 'Trop de manœuvres ! Un autre garage.', t: 1.6, col: '#ffb3bf', x: 320, y: 60 }; },
  pos(a) { return { x: GA.X0 + 3 * GA.CELL, y: GA.Y0 + 3 * GA.CELL }; },
  draw(a, ctx, fm) {
    gaFond(ctx);
    const C = GA.CELL, x0 = GA.X0, y0 = GA.Y0;
    // le sol du garage : un parking creusé dans le béton, des places tracées à la peinture, la porte à droite
    daCadre(ctx, x0 - 12, y0 - 12, 6 * C + 24, 6 * C + 24, '#77766f', 4);
    daR(ctx, x0 - 8, y0 - 8, 6 * C + 16, 4, '#a6a59f');
    daCadre(ctx, x0 - 4, y0 - 4, 6 * C + 8, 6 * C + 8, '#4a4a50', 2);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { daR(ctx, x0 + c * C, y0 + r * C, C, C, (r + c) % 2 ? '#515157' : '#57575d'); daR(ctx, x0 + c * C, y0 + r * C, C, 2, '#66666c'); }
    for (let k = 1; k < 6; k++) for (let t = 4; t < 6 * C; t += 16) { daR(ctx, x0 + k * C - 1, y0 + t, 2, 8, 'rgba(255,235,170,0.22)'); daR(ctx, x0 + t, y0 + k * C - 1, 8, 2, 'rgba(255,235,170,0.22)'); }
    daR(ctx, x0 + 6 * C - 2, y0 + 2 * C, 18, C, '#57575d');   // la porte du garage, ouverte
    daEtiquette(ctx, 'SORTIE', x0 + 6 * C + 48, y0 + 2 * C - 20, '#ffe27a', 2, 'bois');
    daTexte(ctx, '▶', x0 + 6 * C + 34, y0 + 2.5 * C, '#ffe27a', 4);
    a.cars.forEach((c, i) => { if (!(a.sortie && c.id === 'A')) gaVoiture(ctx, c, i, a.drag && a.drag.i === i); });
    if (a.sortie) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x0 + 6 * C + 160, FM.H); ctx.clip(); gaVoiture(ctx, a.cars.find(c => c.id === 'A'), 0, false); ctx.restore(); }
    // le panneau de droite
    const B = GA.BTN, px = B.x - 14, mx = B.x + B.w / 2;
    daFeuille(ctx, px, 72, B.w + 28, 372, DA_THEMES.bois);
    daTexte(ctx, 'Coups', mx, 108, '#7a4f28', 2, { contour: false });
    daTexte(ctx, a.coups + ' / ' + a.limite, mx, 140, a.coups > a.limite * 0.8 ? '#c0392b' : '#4a2c17', 4, { contour: false });
    daTexte(ctx, 'Minimum : ' + a.mini, mx, 174, '#7a4f28', 2, { contour: false });
    for (let xx = px + 24; xx < px + B.w + 4; xx += 12) daR(ctx, xx, 192, 6, 2, '#e0c694');
    daTexte(ctx, 'La dorée ♛', mx, 216, '#4a2c17', 2, { contour: false });
    daTexte(ctx, 'sort à droite.', mx, 240, '#4a2c17', 2, { contour: false });
    if (a.coups === 0 && fm.t < 12) { daTexte(ctx, 'Glisse une', mx, 280, '#c0392b', 2, { contour: false }); daTexte(ctx, 'voiture !', mx, 304, '#c0392b', 2, { contour: false }); }
    daBouton(ctx, B, '↶ Annuler (+1)', a.histo.length > 0);
  },
  hud(a) { return 'Garage ' + (a.manche + 1) + ' / ' + GA.NIV.length; }
});
