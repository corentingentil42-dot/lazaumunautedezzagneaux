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
const GA = { CELL: 58, X0: 110, Y0: 92, BUDGET: [2, 6], NIV: ['facile', 'moyen', 'dur'], BTN: { x: 520, y: 340, w: 210, h: 46 } };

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

function gaFond(ctx) {   // le garage : sol de béton, bandes jaunes, établi
  const W = FM.W, H = FM.H;
  ctx.fillStyle = '#4b4f57'; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H - 40; y += 50) for (let x = 0; x < W; x += 100) { ctx.fillStyle = ((x / 100 + y / 50) % 2) ? '#50545d' : '#484c54'; ctx.fillRect(x, y, 100, 50); }
  ctx.fillStyle = '#34373d'; ctx.fillRect(0, H - 40, W, 40);
  ctx.fillStyle = '#e8c23a'; for (let x = 0; x < W; x += 40) { ctx.save(); ctx.beginPath(); ctx.moveTo(x, H - 40); ctx.lineTo(x + 20, H - 40); ctx.lineTo(x + 10, H - 30); ctx.lineTo(x - 10, H - 30); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = 'rgba(20,20,26,0.25)'; ctx.beginPath(); ctx.ellipse(700, 440, 60, 14, 0, 0, 6.2832); ctx.fill();   // une tache d'huile
}
function gaVoiture(ctx, car, i, drag) {
  const C = GA.CELL, p = car.pos, x = GA.X0 + (car.h ? p : car.c) * C, y = GA.Y0 + (car.h ? car.r : p) * C, w = car.h ? car.len * C : C, h = car.h ? C : car.len * C;
  const cible = car.id === 'A', col = cible ? '#e8b829' : amCouleur(car.pote);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 6, y + 8, w - 8, h - 8);
  ctx.fillStyle = '#1b1320'; ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  ctx.fillStyle = col; ctx.fillRect(x + 6, y + 6, w - 12, h - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(x + 6, y + 6, w - 12, 8);
  ctx.fillStyle = '#1b1320';   // les roues
  if (car.h) { for (const wx of [x + 10, x + w - 22]) { ctx.fillRect(wx, y + 2, 12, 5); ctx.fillRect(wx, y + h - 7, 12, 5); } }
  else { for (const wy of [y + 10, y + h - 22]) { ctx.fillRect(x + 2, wy, 5, 12); ctx.fillRect(x + w - 7, wy, 5, 12); } }
  const T = C - 18, tx = x + w / 2 - T / 2, ty = y + h / 2 - T / 2;
  amTuile(ctx, car.pote, tx, ty, T);
  if (cible) { ctx.strokeStyle = '#fff6c0'; ctx.lineWidth = 2; ctx.strokeRect(x + 7, y + 7, w - 14, h - 14); }
  if (drag) { ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, w - 4, h - 4); }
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
    ctx.fillStyle = '#1e2026'; ctx.fillRect(x0 - 10, y0 - 10, 6 * C + 20, 6 * C + 20);
    ctx.fillStyle = '#2d3038'; ctx.fillRect(x0, y0, 6 * C, 6 * C);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
    for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(x0 + k * C, y0); ctx.lineTo(x0 + k * C, y0 + 6 * C); ctx.moveTo(x0, y0 + k * C); ctx.lineTo(x0 + 6 * C, y0 + k * C); ctx.stroke(); }
    ctx.fillStyle = '#4b4f57'; ctx.fillRect(x0 + 6 * C - 2, y0 + 2 * C, 16, C);   // la porte du garage, ouverte
    ctx.fillStyle = '#ffe27a'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('SORTIE ▶', x0 + 6 * C + 18, y0 + 2.5 * C);
    a.cars.forEach((c, i) => { if (!(a.sortie && c.id === 'A')) gaVoiture(ctx, c, i, a.drag && a.drag.i === i); });
    if (a.sortie) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x0 + 6 * C + 160, FM.H); ctx.clip(); gaVoiture(ctx, a.cars.find(c => c.id === 'A'), 0, false); ctx.restore(); }
    // le panneau de droite
    const B = GA.BTN;
    ctx.textAlign = 'left'; ctx.font = 'bold 24px sans-serif';
    tnTexte(ctx, 'Coups : ' + a.coups + ' / ' + a.limite, B.x, 120, a.coups > a.limite * 0.8 ? '#ffb3bf' : '#fff6dd', '#1b0f22');
    ctx.font = '18px sans-serif'; tnTexte(ctx, 'Minimum possible : ' + a.mini, B.x, 152, '#c8d2dc', '#1b0f22');
    ctx.fillStyle = a.histo.length ? '#f3d6ff' : 'rgba(243,214,255,0.3)'; ctx.fillRect(B.x, B.y, B.w, B.h);
    ctx.strokeStyle = '#1b0f22'; ctx.lineWidth = 3; ctx.strokeRect(B.x, B.y, B.w, B.h);
    ctx.fillStyle = '#1b0f22'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('↶ Annuler (+1 coup)', B.x + B.w / 2, B.y + B.h / 2);
    if (a.coups === 0 && fm.t < 12) { ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(fm.time * 4); ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'left'; tnTexte(ctx, 'Glisse une voiture pour dégager la dorée', B.x - 10, 410, '#fff6dd', '#1b0f22'); ctx.restore(); }
  },
  hud(a) { return 'Garage ' + (a.manche + 1) + ' / ' + GA.NIV.length; }
});
