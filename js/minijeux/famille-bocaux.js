/* ============================================================
   js/minijeux/famille-bocaux.js — Famille, épreuve 1 « La cave : les bocaux » : tri façon Water Sort (verser les rangées de photos d'un bocal à l'autre, un seul pote par bocal).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 1 — LA CAVE : LES BOCAUX (tri, façon « Water Sort Puzzle »). Des bocaux de Mamie, chacun rempli de photos de potes empilées (FB.CAP = 4 par bocal).
   On TOUCHE un bocal (il se soulève) puis un autre : la rangée de photos du dessus (toutes celles du même pote, collées) est versée dans le second, s'il est
   vide ou si son dessus est le même pote, et dans la limite de la place. But : un seul pote par bocal, bocaux pleins. Trois « étagères » de suite (4, 6 puis
   7 potes, toujours 2 bocaux vides en plus). Chaque casse-tête est tiré au hasard puis VÉRIFIÉ résoluble (FB.resoudre : recherche en largeur, donne aussi le
   nombre minimal de versements) ; le budget de coups = FB.BUDGET[0] × minimum + FB.BUDGET[1], « Annuler » (rend le coup mais en compte un de plus) est gratuit.
   Budget dépassé : une pelote se défait et on repart d'une nouvelle étagère du même niveau. Logique pure (fbVerser, fbResoudre, entree, step) : testable sans navigateur.
   ===================================================================== */
const FB = { CAP: 4, VIDES: 2, NIVEAUX: [4, 6, 7], BUDGET: [2.2, 8], SLOT: 52, TUBE_L: 60, TOP: 170 };

function fbVerser(t, i, j) {   // verse le dessus de t[i] dans t[j] ; renvoie le nombre d'unités déplacées (0 = impossible)
  const A = t[i], B = t[j];
  if (i === j || !A.length || B.length >= FB.CAP) return 0;
  const c = A[A.length - 1];
  if (B.length && B[B.length - 1] !== c) return 0;
  let run = 0; for (let k = A.length - 1; k >= 0 && A[k] === c; k--) run++;
  const n = Math.min(run, FB.CAP - B.length);
  for (let k = 0; k < n; k++) B.push(A.pop());
  return n;
}
function fbRange(t) { return t.every(b => b.length === 0 || (b.length === FB.CAP && b.every(x => x === b[0]))); }
function fbSigne(t) { return t.map(b => b.join(',')).sort().join('|'); }
function fbResoudre(t0, cap) {   // recherche en largeur : nombre minimal de versements, ou null si trop long / impossible
  if (fbRange(t0)) return 0;
  let niveau = [t0.map(b => b.slice())]; const vus = new Set([fbSigne(t0)]); let prof = 0, noeuds = 0;
  while (niveau.length) {
    prof++; const suivant = [];
    for (const t of niveau) {
      for (let i = 0; i < t.length; i++) for (let j = 0; j < t.length; j++) {
        if (i === j || !t[i].length) continue;
        if (!t[j].length && t[i].every(x => x === t[i][0])) continue;   // inutile : vider un bocal uniforme dans un vide
        const u = t.map(b => b.slice());
        if (!fbVerser(u, i, j)) continue;
        if (fbRange(u)) return prof;
        const sg = fbSigne(u); if (vus.has(sg)) continue; vus.add(sg); suivant.push(u);
        if (++noeuds > (cap || 60000)) return null;
      }
    }
    niveau = suivant;
  }
  return null;
}
function fbGenere(rnd, nc) {
  const potes = ecMelange(amPotes(), rnd).slice(0, nc);
  for (let essai = 0; essai < 60; essai++) {
    const unites = []; for (const p of potes) for (let k = 0; k < FB.CAP; k++) unites.push(p);
    const m = ecMelange(unites, rnd), t = [];
    for (let i = 0; i < nc; i++) t.push(m.slice(i * FB.CAP, (i + 1) * FB.CAP));
    for (let i = 0; i < FB.VIDES; i++) t.push([]);
    if (fbRange(t)) continue;
    const mini = fbResoudre(t); if (mini == null) continue;
    return { tubes: t, mini };
  }
  return null;
}
function fbNouvelle(a) {
  let g = null; while (!g) g = fbGenere(a.rnd, FB.NIVEAUX[a.manche]);
  a.tubes = g.tubes; a.mini = g.mini; a.limite = Math.round(g.mini * FB.BUDGET[0] + FB.BUDGET[1]);
  a.coups = 0; a.sel = -1; a.histo = []; a.pause = 0; a.ev = null;
}
function fbGeo(a) {   // positions des bocaux : centre x de chacun
  const n = a.tubes.length, esp = Math.min(98, 740 / n), x0 = (FM.W - n * esp) / 2 + esp / 2;
  return { esp, cx: a.tubes.map((_, i) => x0 + i * esp) };
}
const FB_BTN = { x: 36, y: 408, w: 150, h: 42 };   // le bouton « Annuler »
function fbBocauxPleins(a) { return a.tubes.filter(b => b.length === FB.CAP && b.every(x => x === b[0])).length; }

function fbEntree(a, ev, fm) {
  if (ev.t !== 'd' || a.pause > 0 || a.ev) return;
  if (ev.x >= FB_BTN.x && ev.x <= FB_BTN.x + FB_BTN.w && ev.y >= FB_BTN.y && ev.y <= FB_BTN.y + FB_BTN.h) {   // annuler le dernier versement (coûte un coup de plus)
    if (a.histo.length) { a.tubes = a.histo.pop(); a.sel = -1; a.coups++; Snd.play('carte'); if (a.coups > a.limite) a.ev = 'hit'; }
    return;
  }
  const g = fbGeo(a); let i = -1;
  for (let k = 0; k < a.tubes.length; k++) if (Math.abs(ev.x - g.cx[k]) <= g.esp / 2 && ev.y >= 110 && ev.y <= 400) i = k;
  if (i < 0) { a.sel = -1; return; }
  if (a.sel < 0) { if (a.tubes[i].length) { a.sel = i; Snd.play('carte'); } return; }
  if (a.sel === i) { a.sel = -1; return; }
  const avant = a.tubes.map(b => b.slice()), de = a.sel;
  const n = fbVerser(a.tubes, de, i);
  if (!n) { if (a.tubes[i].length) { a.sel = i; Snd.play('carte'); } else a.sel = -1; return; }   // impossible : on change simplement de bocal sélectionné
  a.histo.push(avant); a.sel = -1; a.coups++; Snd.play('pose');
  const p = { x: g.cx[i], y: FB.TOP + 40 };
  tnBurst(fm, p.x, p.y, 8, '#ffe0a0', 120, 0.5, 2);
  if (fbRange(a.tubes)) {
    a.pause = 1.1; Snd.play('paire');
    a.banner = { text: a.manche + 1 >= FB.NIVEAUX.length ? 'Tout est rangé !' : 'Étagère rangée !', t: 1.2, col: '#ffe27a', x: FM.W / 2, y: 90 };
    tnBurst(fm, FM.W / 2, 230, 30, '#ffe27a', 260, 1, 2);
  } else if (a.coups > a.limite) a.ev = 'hit';
}

function fbPeindreCave(g) {   // la cave de Mamie : grosses pierres, étagère, tonneaux, lampe
  aR(g, 0, 0, 400, 250, '#2b2420');
  for (let y = 0, k = 0; y < 218; y += 18, k++) for (let x = -((k % 2) * 20); x < 400; ) {
    const w = 26 + Math.floor(hash2(x + 60, y, 9) * 5) * 4, h = hash2(x + 7, y, 4);
    aR(g, x + 1, y + 1, w - 2, 16, h < 0.33 ? '#6e6258' : h < 0.66 ? '#766a5e' : '#665b52');
    aR(g, x + 1, y + 1, w - 2, 2, '#8a7d6f'); aR(g, x + 1, y + 1, 2, 16, '#83766a'); aR(g, x + 1, y + 15, w - 2, 2, '#544a43'); aR(g, x + w - 3, y + 3, 2, 14, '#564c45');
    if (h > 0.82) { aR(g, x + 6, y + 8, 6, 1, '#4a413a'); aR(g, x + 11, y + 9, 3, 1, '#4a413a'); }
    x += w;
  }
  // la lampe pendue et sa lumière en paliers
  g.globalAlpha = 0.07; aDisc(g, 200, 46, 92, '#ffd98a'); aDisc(g, 200, 46, 62, '#ffd98a'); aDisc(g, 200, 46, 36, '#ffd98a'); g.globalAlpha = 1;
  aR(g, 200, 20, 1, 18, OUT); aR(g, 193, 38, 15, 7, OUT); aR(g, 194, 39, 13, 5, '#a8723a'); aDisc(g, 200, 47, 4, OUT); aDisc(g, 200, 47, 3, '#fff0a8');
  // toile d'araignée
  for (let i = 0; i < 28; i++) { aP(g, i, 20 + Math.floor((i - 28) * (i - 28) / 40), '#b8aca0'); aP(g, Math.floor(i * i / 60), 20 + 28 - i, '#b8aca0'); }
  for (let i = 0; i < 20; i++) aP(g, i, 40 - i, '#8a7f74');
  // le sol en terre battue
  aR(g, 0, 217, 400, 33, '#5a4030'); aR(g, 0, 217, 400, 1, OUT); aR(g, 0, 218, 400, 2, '#765640');
  for (let i = 0; i < 120; i++) aR(g, Math.floor(hash2(i, 1, 5) * 400), 222 + Math.floor(hash2(i, 2, 5) * 26), 2, 1, hash2(i, 3, 5) < 0.5 ? '#46301f' : '#7a5a42');
  // l'étagère et ses pieds
  for (const x of [32, 362]) { aR(g, x - 1, 202, 9, 30, OUT); aR(g, x, 203, 7, 28, '#6b4428'); aR(g, x, 203, 2, 28, '#8a5c38'); }
  aR(g, 0, 195, 400, 9, OUT); aR(g, 0, 196, 400, 7, '#a8723a'); aR(g, 0, 196, 400, 2, '#d39b55'); aR(g, 0, 201, 400, 2, '#7a4f28');
  // deux tonneaux dans les coins
  for (const x of [6, 372]) {
    aR(g, x - 1, 216, 24, 32, OUT); aR(g, x, 217, 22, 30, '#8a5a30'); aR(g, x + 3, 217, 4, 30, '#a8723a'); aR(g, x + 16, 217, 4, 30, '#6b4428');
    aR(g, x - 1, 222, 24, 3, '#4a4a52'); aR(g, x - 1, 238, 24, 3, '#4a4a52'); aEll(g, x + 11, 217, 11, 2, '#6b4428');
  }
}
function fbFondCave(ctx) { daDecor(ctx, 'cave', fbPeindreCave); }
function fbBocal(ctx, x0, haut, bas, sel, plein) {   // un bocal à confiture : verre, reflet, couvercle en tissu à carreaux
  const L = FB.TUBE_L;
  daR(ctx, x0 - 4, haut + 6, L + 8, bas - haut - 6, OUT); daR(ctx, x0, bas - 2, L, 6, OUT);                 // contour
  daR(ctx, x0 - 2, haut + 8, L + 4, bas - haut - 10, plein ? '#ffe9a0' : (sel ? '#e8f6ff' : '#9fc4d2'));     // bord du verre
  daR(ctx, x0 + 2, haut + 10, L - 4, bas - haut - 14, plein ? '#8a6a30' : '#3e5560');                        // intérieur
}
function fbCouvercle(ctx, x0, y, plein) {
  const L = FB.TUBE_L;
  daCadre(ctx, x0 - 6, y - 12, L + 12, 18, '#f3efe2', 2);
  for (let x = 0; x < L + 8; x += 8) { daR(ctx, x0 - 4 + x, y - 10, 4, 7, plein ? '#e0a82c' : '#d24a4a'); daR(ctx, x0 + x, y - 3, 4, 7, plein ? '#e0a82c' : '#d24a4a'); }
  daR(ctx, x0 - 4, y + 2, L + 8, 2, '#8a5a30');   // la ficelle
}

FM_ACTS.push({
  num: 1, nom: 'La cave : les bocaux', sous: 'Un seul pote par bocal',
  echec: { titre: 'LES BOCAUX SONT TOUS MÉLANGÉS…', msg: 'Trop de versements, Mamie ne s\'y retrouve plus.' },
  tips: ['Touche un bocal puis un autre : les photos du dessus sont versées dedans, si c\'est vide ou si c\'est le même pote au-dessus.',
         'Range tout : un seul pote par bocal, bocaux pleins. Trois étagères de plus en plus garnies. Trop de versements et une pelote se défait. Le bouton « Annuler » aide.'],
  init(a, rnd) { a.rnd = rnd; a.manche = 0; a.banner = null; fbNouvelle(a); },
  entree: fbEntree,
  step(a, dt, fm) {
    if (a.pause > 0) {
      a.pause -= dt;
      if (a.pause <= 0) { if (a.manche + 1 >= FB.NIVEAUX.length) return 'win'; a.manche++; fbNouvelle(a); }
      return null;
    }
    if (a.ev) { const e = a.ev; a.ev = null; return e; }
    return null;
  },
  onHit(a, fm) { fbNouvelle(a); a.banner = { text: 'Trop de coups ! Nouvelle étagère.', t: 1.6, col: '#ffb3bf', x: FM.W / 2, y: 90 }; },
  pos(a) { return { x: FM.W / 2, y: 260 }; },
  draw(a, ctx, fm) {
    fbFondCave(ctx);
    const g = fbGeo(a);
    a.tubes.forEach((b, i) => {
      const cx = g.cx[i], haut = FB.CAP * FB.SLOT + 12, bas = FB.TOP + haut, lift = a.sel === i ? -26 : 0, x0 = Math.round((cx - FB.TUBE_L / 2) / 2) * 2;
      const plein = b.length === FB.CAP && b.every(x => x === b[0]);
      if (a.sel === i) daR(ctx, x0 + 6, FB.TOP + haut - 4, FB.TUBE_L - 12, 6, 'rgba(0,0,0,0.3)');
      fbBocal(ctx, x0, FB.TOP + lift, bas + lift, a.sel === i, plein);
      b.forEach((id, k) => amTuile(ctx, id, x0 + 4, bas + lift - (k + 1) * FB.SLOT - 2, FB.SLOT - 2));
      daR(ctx, x0 + 4, FB.TOP + 14 + lift, 4, haut - 30, 'rgba(255,255,255,0.3)'); daR(ctx, x0 + 4, bas + lift - 12, 4, 4, 'rgba(255,255,255,0.3)');   // le reflet du verre
      fbCouvercle(ctx, x0, FB.TOP + lift, plein);
      if (plein) daTexte(ctx, '✓', cx, FB.TOP - 28 + lift, '#8ee07a', 3);
    });
    // le bouton « Annuler »
    daBouton(ctx, FB_BTN, '↶ Annuler', a.histo.length > 0);
    if (a.coups === 0 && fm.t < 12 && a.sel < 0) daEtiquette(ctx, 'Touche un bocal, puis celui où verser', FM.W / 2, 90, '#fff6dd', 2, 'bois', 0.75 + 0.25 * Math.sin(fm.time * 4));
  },
  drawHud(a, ctx) {
    daEtiquette(ctx, 'Coups : ' + a.coups + ' / ' + a.limite, FM.W - 150, 430, a.coups > a.limite * 0.8 ? '#ffb3bf' : '#fff6dd', 2, 'bois');
  },
  hud(a) { return 'Étagère ' + (a.manche + 1) + ' / ' + FB.NIVEAUX.length + ' · ' + fbBocauxPleins(a) + ' / ' + FB.NIVEAUX[a.manche]; }
});
