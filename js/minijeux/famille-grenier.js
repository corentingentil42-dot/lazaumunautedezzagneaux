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

function gtFond(ctx) {   // le grenier : planches, poutres, lucarne
  const W = FM.W, H = FM.H;
  ctx.fillStyle = '#5a3f28'; ctx.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 50) { ctx.fillStyle = (x / 50) % 2 ? '#614329' : '#553b25'; ctx.fillRect(x, 0, 50, H - 40); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x, 0, 2, H - 40); }
  ctx.fillStyle = '#3a2615'; ctx.fillRect(0, 0, W, 10); ctx.fillRect(0, H - 40, W, 40);
  ctx.save(); ctx.strokeStyle = '#3a2615'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(0, 90); ctx.lineTo(W / 2, 20); ctx.lineTo(W, 90); ctx.stroke(); ctx.restore();   // les poutres du toit
  ctx.fillStyle = 'rgba(255,236,170,0.07)'; ctx.beginPath(); ctx.moveTo(560, 0); ctx.lineTo(680, 0); ctx.lineTo(420, 420); ctx.lineTo(300, 420); ctx.closePath(); ctx.fill();   // un rayon de soleil poussiéreux
  for (let i = 0; i < 30; i++) { ctx.fillStyle = 'rgba(255,240,200,0.12)'; ctx.fillRect(tnHash(i, 9) * W, tnHash(i, 10) * (H - 60) + 20, 3, 3); }
}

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
    a.edges.forEach(([i, j], k) => {   // les fils : crème quand ils sont libres, rouges quand ils se croisent
      const p = a.pts[i], q = a.pts[j];
      ctx.strokeStyle = '#1b1320'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      ctx.strokeStyle = cr.fil[k] ? '#ff5a6e' : '#f6e3b4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    });
    a.pts.forEach((p, i) => {   // les photos (rondes), cerclées de vert quand plus aucun de leurs fils n'est croisé
      const R = GT.R + (a.drag === i ? 4 : 0);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(p.x + 3, p.y + 5, R, 0, 6.2832); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.2832); ctx.clip(); amTuile(ctx, a.potes[i], p.x - R, p.y - R, R * 2); ctx.restore();
      ctx.strokeStyle = cr.noeud[i] ? '#ff9aa8' : '#7ee89a'; ctx.lineWidth = a.drag === i ? 5 : 4; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, 6.2832); ctx.stroke();
    });
    if (a.manche === 0 && fm.t < 12 && a.drag < 0) { ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(fm.time * 4); ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; tnTexte(ctx, tc ? 'Glisse les photos pour démêler les fils' : 'Fais glisser les photos pour démêler les fils', FM.W / 2, 468, '#fff6dd', '#1b0f22'); ctx.restore(); }
  },
  drawHud(a, ctx) {
    const f = Math.max(0, a.temps / a.tmax);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 38, FM.W, 8);
    ctx.fillStyle = f > 0.5 ? '#6fe38a' : (f > 0.2 ? '#ffd84a' : '#ff6b6b'); ctx.fillRect(0, 38, FM.W * f, 8);
    ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px sans-serif';
    tnTexte(ctx, 'Grenier ' + (a.manche + 1) + ' sur ' + GT.NIV.length, 16, 66, '#ffe9a0', '#1b0f22'); ctx.restore();
  },
  hud(a) { return a.cr.n + ' croisement' + (a.cr.n > 1 ? 's' : '') + ' · ' + Math.max(0, Math.ceil(a.temps)) + ' s'; }
});
