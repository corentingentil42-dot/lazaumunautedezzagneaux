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

function fbFondCave(ctx) {   // la cave de Mamie : murs de pierre, étagère en bois
  const W = FM.W, H = FM.H;
  ctx.fillStyle = '#3b3430'; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H - 40; y += 36) for (let x = ((y / 36) % 2) * 40 - 40; x < W; x += 80) { ctx.fillStyle = tnHash(x, y) > 0.5 ? '#463e38' : '#3f3833'; ctx.fillRect(x + 2, y + 2, 76, 32); }
  ctx.fillStyle = '#2a211a'; ctx.fillRect(0, H - 40, W, 40);
  ctx.fillStyle = '#6a4326'; ctx.fillRect(0, 392, W, 14); ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, 392, W, 4);   // l'étagère
  ctx.fillStyle = '#3a2412'; ctx.fillRect(60, 406, 14, 54); ctx.fillRect(W - 74, 406, 14, 54);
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
      const cx = g.cx[i], haut = FB.CAP * FB.SLOT + 12, bas = FB.TOP + haut, lift = a.sel === i ? -26 : 0, x0 = cx - FB.TUBE_L / 2;
      const plein = b.length === FB.CAP && b.every(x => x === b[0]);
      ctx.fillStyle = plein ? 'rgba(255,226,122,0.22)' : 'rgba(200,225,235,0.12)'; ctx.fillRect(x0, FB.TOP + lift, FB.TUBE_L, haut);
      b.forEach((id, k) => amTuile(ctx, id, x0 + 4, bas + lift - (k + 1) * FB.SLOT - 2, FB.SLOT - 2));
      ctx.strokeStyle = a.sel === i ? '#fff6dc' : (plein ? '#ffd84a' : 'rgba(220,240,250,0.55)'); ctx.lineWidth = a.sel === i ? 4 : 3;
      ctx.beginPath(); ctx.moveTo(x0, FB.TOP + lift); ctx.lineTo(x0, bas + lift - 8); ctx.quadraticCurveTo(x0, bas + lift, x0 + 10, bas + lift);
      ctx.lineTo(x0 + FB.TUBE_L - 10, bas + lift); ctx.quadraticCurveTo(x0 + FB.TUBE_L, bas + lift, x0 + FB.TUBE_L, bas + lift - 8); ctx.lineTo(x0 + FB.TUBE_L, FB.TOP + lift); ctx.stroke();
      ctx.fillStyle = plein ? '#ffd84a' : '#9aa7ae'; ctx.fillRect(x0 - 3, FB.TOP - 7 + lift, FB.TUBE_L + 6, 7);   // le couvercle
      if (plein) { ctx.fillStyle = '#1b1320'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✓', cx, FB.TOP - 20 + lift); }
    });
    // le bouton « Annuler » et le compteur de coups
    ctx.fillStyle = a.histo.length ? '#f3d6ff' : 'rgba(243,214,255,0.3)'; ctx.fillRect(FB_BTN.x, FB_BTN.y, FB_BTN.w, FB_BTN.h);
    ctx.strokeStyle = '#1b0f22'; ctx.lineWidth = 3; ctx.strokeRect(FB_BTN.x, FB_BTN.y, FB_BTN.w, FB_BTN.h);
    ctx.fillStyle = '#1b0f22'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↶ Annuler', FB_BTN.x + FB_BTN.w / 2, FB_BTN.y + FB_BTN.h / 2);
    if (a.coups === 0 && fm.t < 12 && a.sel < 0) { ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(fm.time * 4); ctx.font = 'bold 20px sans-serif'; tnTexte(ctx, 'Touche un bocal, puis celui où verser', FM.W / 2, 100, '#fff6dd', '#1b0f22'); ctx.restore(); }
  },
  drawHud(a, ctx) {
    ctx.save(); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px sans-serif';
    tnTexte(ctx, 'Coups : ' + a.coups + ' / ' + a.limite, FM.W - 52, 470, a.coups > a.limite * 0.8 ? '#ffb3bf' : '#fff6dd', '#1b0f22'); ctx.restore();
  },
  hud(a) { return 'Étagère ' + (a.manche + 1) + ' / ' + FB.NIVEAUX.length + ' · ' + fbBocauxPleins(a) + ' / ' + FB.NIVEAUX[a.manche]; }
});
