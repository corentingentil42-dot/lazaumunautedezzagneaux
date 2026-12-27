/* ============================================================
   js/minijeux/famille-grenier.js — Famille, épreuve 3 « Le grenier emmêlé » : démêler des fils façon Tangle Master (déplacer les photos des potes pour qu'aucun fil ne se croise).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 3 — LE GRENIER EMMÊLÉ (démêlage, façon « Tangle Master » / « Untangle »). Au grenier, des guirlandes de photos de potes ont été mises en boule : des
   fils (laine, cheveux...) relient des photos, et beaucoup se croisent (ils virent au rouge). On DÉPLACE les photos (glisser-déposer, à la souris ou au doigt)
   pour que plus AUCUN fil n'en croise un autre. Trois grenier de suite (6, 9 puis 12 photos), chacun avec un chrono (GT.TEMPS).
   Génération (gtGenere) : des points au hasard, reliés par des fils sans croisement (graphe plan, connexe, ~1,6 fil par photo) = une solution existe toujours ;
   puis les photos sont posées en rond dans le désordre (avec au moins GT.MIN_CROISE croisements). Temps écoulé : une pelote se défait et on repart d'un nouveau grenier du même niveau.
   Logique pure (gtCroisements, gtGenere, entree, step) : testable sans navigateur.
   ===================================================================== */
const GT = { NIV: [6, 9, 12], TEMPS: [55, 80, 110], X0: 50, X1: 750, Y0: 84, Y1: 440, R: 27, MIN_CROISE: 4 };

function gtOrient(p, q, r) { return (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); }
function gtInter(p1, p2, p3, p4) {   // intersection STRICTE de deux segments
  const d1 = gtOrient(p3, p4, p1), d2 = gtOrient(p3, p4, p2), d3 = gtOrient(p1, p2, p3), d4 = gtOrient(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function gtCroisements(pts, edges) {   // { n: nombre de croisements, fil: [bool] par fil, noeud: [bool] par photo (touchée par un fil croisé) }
  const fil = edges.map(() => false), noeud = pts.map(() => false); let n = 0;
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const [a, b] = edges[i], [c, d] = edges[j];
    if (a === c || a === d || b === c || b === d) continue;
    if (gtInter(pts[a], pts[b], pts[c], pts[d])) { n++; fil[i] = fil[j] = true; noeud[a] = noeud[b] = noeud[c] = noeud[d] = true; }
  }
  return { n, fil, noeud };
}
function gtDistSeg(p, a, b) {   // distance d'un point à un segment
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy; let t = l2 ? ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function gtGenere(rnd, n) {
  const W = GT.X1 - GT.X0, H = GT.Y1 - GT.Y0, dmin = Math.sqrt(W * H / n) * 0.62;
  for (let essai = 0; essai < 300; essai++) {
    const sol = [];
    for (let k = 0; k < 600 && sol.length < n; k++) {
      const p = { x: GT.X0 + rnd() * W, y: GT.Y0 + rnd() * H };
      if (sol.every(q => Math.hypot(p.x - q.x, p.y - q.y) >= dmin)) sol.push(p);
    }
    if (sol.length < n) continue;
    const paires = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) paires.push([i, j, Math.hypot(sol[i].x - sol[j].x, sol[i].y - sol[j].y)]);
    paires.sort((u, v) => u[2] - v[2]);
    const edges = [], cible = Math.round(n * 1.6);
    for (const [i, j, d] of paires) {
      if (edges.length >= cible || d > dmin * 3.2) break;
      if (sol.some((p, k) => k !== i && k !== j && gtDistSeg(p, sol[i], sol[j]) < GT.R + 4)) continue;   // un fil ne frôle pas une autre photo
      if (edges.some(([a, b]) => a !== i && a !== j && b !== i && b !== j && gtInter(sol[a], sol[b], sol[i], sol[j]))) continue;
      edges.push([i, j]);
    }
    // connexe ?
    const comp = Array.from({ length: n }, (_, i) => i), trouve = (x) => comp[x] === x ? x : (comp[x] = trouve(comp[x]));
    for (const [a, b] of edges) comp[trouve(a)] = trouve(b);
    if (new Set(sol.map((_, i) => trouve(i))).size > 1 || edges.length < n + 1) continue;
    // le désordre : les photos en rond, dans un ordre aléatoire
    for (let m = 0; m < 40; m++) {
      const ordre = ecMelange([...Array(n).keys()], rnd), pts = [];
      ordre.forEach((idx, k) => { const ang = k / n * 6.2832 + 0.3; pts[idx] = { x: 400 + Math.cos(ang) * 270, y: 262 + Math.sin(ang) * 160 }; });
      if (gtCroisements(pts, edges).n >= Math.max(GT.MIN_CROISE, Math.round(edges.length * 0.35))) return { pts, edges, sol };
    }
  }
  return null;
}
function gtNouveau(a) {
  let g = null; while (!g) g = gtGenere(a.rnd, GT.NIV[a.manche]);
  a.pts = g.pts; a.edges = g.edges; a.sol = g.sol; a.potes = ecMelange(amPotes(), a.rnd).slice(0, a.pts.length);
  a.temps = GT.TEMPS[a.manche]; a.tmax = a.temps; a.drag = -1; a.pause = 0; a.cr = gtCroisements(a.pts, a.edges);
}

function gtEntree(a, ev, fm) {
  if (a.pause > 0) return;
  if (ev.t === 'd') {
    let best = -1, bd = 44;
    a.pts.forEach((p, i) => { const d = Math.hypot(ev.x - p.x, ev.y - p.y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0) { a.drag = best; Snd.play('carte'); }
  } else if (ev.t === 'm') {
    if (a.drag < 0) return;
    const p = a.pts[a.drag]; p.x = Math.max(GT.X0, Math.min(GT.X1, ev.x)); p.y = Math.max(GT.Y0, Math.min(GT.Y1, ev.y));
    a.cr = gtCroisements(a.pts, a.edges);
  } else if (ev.t === 'u') {
    if (a.drag < 0) return;
    const p = a.pts[a.drag]; p.x = Math.max(GT.X0, Math.min(GT.X1, ev.x)); p.y = Math.max(GT.Y0, Math.min(GT.Y1, ev.y)); a.drag = -1;
    a.cr = gtCroisements(a.pts, a.edges); Snd.play('pose');
    if (a.cr.n === 0) {
      a.pause = 1.2; Snd.play('paire');
      a.banner = { text: a.manche + 1 >= GT.NIV.length ? 'Plus un seul nœud !' : 'Démêlé !', t: 1.2, col: '#ffe27a', x: FM.W / 2, y: 90 };
      tnBurst(fm, FM.W / 2, 260, 30, '#ffe27a', 260, 1, 2);
    }
  }
}

function gtPeindre(g) {   // le grenier : planches, poutres du toit, lucarne, cartons et malle
  for (let x = 0; x < 400; x += 24) { aR(g, x, 0, 24, 214, (x / 24) % 2 ? '#8a5c38' : '#835634'); aR(g, x, 0, 1, 214, '#5f3c22'); aR(g, x + 1, 0, 1, 214, '#9a6a42'); }
  for (let i = 0; i < 60; i++) aR(g, Math.floor(hash2(i, 1, 8) * 396), 30 + Math.floor(hash2(i, 2, 8) * 180), 1, 3 + Math.floor(hash2(i, 3, 8) * 6), '#6b4428');
  // la lucarne ronde et son rayon de soleil
  aDisc(g, 200, 42, 19, OUT); aDisc(g, 200, 42, 17, '#c58f52'); aDisc(g, 200, 42, 13, OUT); aDisc(g, 200, 42, 12, '#9fd4f0'); aDisc(g, 205, 37, 3, '#fff0a8'); aR(g, 200, 29, 1, 26, '#7a4f28'); aR(g, 187, 42, 26, 1, '#7a4f28');
  g.globalAlpha = 0.07; for (let y = 56; y < 214; y += 2) { const d = (y - 56) * 0.5; aR(g, Math.round(188 - d), y, Math.round(24 + d * 0.5), 2, '#fff0b8'); } g.globalAlpha = 1;
  // les poutres
  const poutre = (x0, y0, x1, y1) => { aLine(g, x0, y0 - 1, x1, y1 - 1, 9, OUT); aLine(g, x0, y0, x1, y1, 7, '#5f3c22'); aLine(g, x0, y0, x1, y1, 2, '#8a5c38'); };
  poutre(0, 60, 176, 18); poutre(222, 18, 394, 60);
  aR(g, 0, 16, 400, 7, OUT); aR(g, 0, 17, 400, 5, '#5f3c22');
  // le plancher
  aR(g, 0, 214, 400, 36, '#a8723a'); aR(g, 0, 214, 400, 2, OUT); aR(g, 0, 216, 400, 1, '#d39b55');
  for (let y = 224; y < 250; y += 9) aR(g, 0, y, 400, 1, '#7a4f28');
  // cartons et malle dans les coins
  const carton = (x, y, w, h) => { aR(g, x - 1, y - 1, w + 2, h + 2, OUT); aR(g, x, y, w, h, '#c99a5e'); aR(g, x, y, w, 3, '#dfb678'); aR(g, x + w / 2 - 2, y, 4, h, '#a87c46'); };
  carton(4, 214, 30, 26); carton(12, 196, 22, 16); carton(366, 222, 28, 22);
  aR(g, 330, 226, 30, 18, OUT); aR(g, 331, 227, 28, 16, '#7a3d34'); aR(g, 331, 227, 28, 5, '#9a5246'); aR(g, 331, 232, 28, 1, OUT); aR(g, 343, 230, 4, 5, '#e4c24a');
}
function gtFond(ctx) { daDecor(ctx, 'grenier', gtPeindre); }

FM_ACTS.push({
  num: 3, nom: 'Le grenier emmêlé', sous: 'Plus aucun fil ne doit se croiser',
  echec: { titre: 'LES FILS SONT TOUJOURS EN BOULE…', msg: 'Le temps est écoulé et le grenier est toujours emmêlé.' },
  tips: ['Au grenier, des guirlandes de photos sont en boule ! Glisse les photos pour que plus aucun fil ne croise un autre (les fils croisés sont rouges).',
         'Trois greniers de plus en plus emmêlés, chacun avec un chrono. Temps écoulé : une pelote se défait et le grenier est remélangé.'],
  init(a, rnd) { a.rnd = rnd; a.manche = 0; a.banner = null; gtNouveau(a); },
  entree: gtEntree,
  step(a, dt, fm) {
    if (a.pause > 0) {
      a.pause -= dt;
      if (a.pause <= 0) { if (a.manche + 1 >= GT.NIV.length) return 'win'; a.manche++; gtNouveau(a); }
      return null;
    }
    a.temps -= dt;
    if (a.temps <= 0) return 'hit';
    return null;
  },
  onHit(a, fm) { gtNouveau(a); a.banner = { text: 'Trop lent ! Tout est remélangé.', t: 1.6, col: '#ffb3bf', x: FM.W / 2, y: 90 }; },
  pos(a) { return { x: FM.W / 2, y: 262 }; },
  draw(a, ctx, fm) {
    gtFond(ctx);
    const cr = a.cr, tc = tnTactile();
    a.edges.forEach(([i, j], k) => {   // les fils de laine : crème quand ils sont libres, rouges quand ils se croisent
      const p = a.pts[i], q = a.pts[j];
      daTrait(ctx, p.x, p.y, q.x, q.y, 10, OUT);
      daTrait(ctx, p.x, p.y, q.x, q.y, 6, cr.fil[k] ? '#ff5a6e' : '#f6e3b4');
    });
    a.pts.forEach((p, i) => {   // les photos accrochées avec une pince à linge, cerclées de vert quand plus aucun de leurs fils n'est croisé
      const R = GT.R + (a.drag === i ? 4 : 0), x = Math.round((p.x - R) / 2) * 2, y = Math.round((p.y - R) / 2) * 2, d = R * 2;
      daR(ctx, x + 6, y + 8, d, d, 'rgba(0,0,0,0.3)');
      daCadre(ctx, x - 4, y - 4, d + 8, d + 8, cr.noeud[i] ? '#ff7a8a' : '#6fd06a', 2);
      amTuile(ctx, a.potes[i], x, y, d);
      daCadre(ctx, x + R - 6, y - 12, 12, 18, '#d39b55', 2); daR(ctx, x + R - 4, y - 4, 8, 2, '#7a4f28');
    });
    if (a.manche === 0 && fm.t < 12 && a.drag < 0) daEtiquette(ctx, tc ? 'Glisse les photos pour démêler les fils' : 'Fais glisser les photos pour démêler les fils', FM.W / 2, 474, '#fff6dd', 2, 'bois', 0.75 + 0.25 * Math.sin(fm.time * 4));
  },
  drawHud(a, ctx) {
    const f = Math.max(0, a.temps / a.tmax);
    daJauge(ctx, 488, 46, 300, 8, f, daColJauge(f));
    daEtiquette(ctx, 'Grenier ' + (a.manche + 1) + ' sur ' + GT.NIV.length, 118, 64, '#ffe9a0', 2, 'bois');
  },
  hud(a) { return a.cr.n + ' croisement' + (a.cr.n > 1 ? 's' : '') + ' · ' + Math.max(0, Math.ceil(a.temps)) + ' s'; }
});
