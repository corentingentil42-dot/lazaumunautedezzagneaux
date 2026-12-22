/* ============================================================
   js/minijeux/amis-canape.js — Amis, épreuves 1 « Tous sur le canapé » et 3 « Le grand rangement » : puzzle de blocs façon Block Blast (glisser des pièces à têtes de potes sur une grille 8×8, lignes pleines effacées).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVES 1 ET 3 — LE CANAPÉ (puzzle de blocs). Une grille 8×8 (le canapé) et trois pièces à glisser-déposer, chacune faite de tuiles à la tête
   d'un pote. Une ligne ou une colonne entièrement remplie DISPARAÎT (plusieurs d'un coup = combo). Quand les trois pièces sont posées, trois
   nouvelles arrivent. Si plus AUCUNE des pièces restantes ne rentre nulle part : un coussin se dégonfle, un coup de balai libère quelques
   cases (AMC.LIBERE) et trois nouvelles pièces arrivent.
     Épreuve 1 « Tous sur le canapé » (mode 'libre') : effacer AMC.BUT lignes/colonnes en tout.
     Épreuve 3 « Le grand rangement » (mode 'rangement') : la grille est encombrée de potes et de BAGAGES (valises) ; on gagne quand il n'y a plus
       un seul bagage. Les bagages ne partent qu'avec une ligne ou une colonne pleine (le coup de balai, lui, ne les touche pas).
   Pièces : tirage pondéré (AM_FORMES, amis-outils.js), au moins 2 des 3 rentrent toujours quelque part au moment du tirage (tout le monde n'est
   pas un champion de Block Blast). La pièce tenue se pose AMC.OFFSET px au-dessus du doigt pour qu'on la voie ; elle s'accroche à la case la plus
   proche, avec un fantôme (cases gagnantes surlignées en or). Robots de test (logique seule, voir à la fin du fichier AMC_TEST) : un « glouton » qui
   choisit le placement qui efface le plus et laisse la grille la plus propre, avec une part d'erreurs réglable.
   ===================================================================== */
const AMC = {
  N: 8, GX: 30, GY: 62, TX: 440, TY: 56, TW: 340, TH: 128, TG: 6, OFFSET: 56,
  BUT: 8,          // épreuve 1 : lignes/colonnes à effacer
  LIBERE: 12       // cases libérées par le coup de balai après un blocage
};

function amcBagages(a) { let n = 0; for (const l of a.grille) for (const x of l) if (x && x.bag) n++; return n; }
function amcCentre(r, c) { return { x: AMC.GX + (c + 0.5) * AM.CASE, y: AMC.GY + (r + 0.5) * AM.CASE }; }
function amcSlotRect(i) { return { x: AMC.TX, y: AMC.TY + i * (AMC.TH + AMC.TG), w: AMC.TW, h: AMC.TH }; }

// --- tirage de trois pièces (au moins 2 rentrent) ---
function amcTirage(a, rnd) {
  const potes = ecMelange(amPotes(), rnd);
  let meilleur = null;
  for (let essai = 0; essai < 16; essai++) {
    const t = [0, 1, 2].map(i => amPiece(amFormeAuHasard(rnd), potes[i % potes.length]));
    const nb = t.filter(p => amTientQuelquePart(a.grille, p)).length;
    if (!meilleur || nb > meilleur.nb) meilleur = { t, nb };
    if (nb >= 2) break;
  }
  if (meilleur.nb === 0) { for (let i = 0; i < 3; i++) if (!amTientQuelquePart(a.grille, meilleur.t[i])) { meilleur.t[0] = amPiece(AM_FORMES[0], potes[0]); break; } }   // grille presque pleine : un petit carré au moins
  a.tray = meilleur.t;
}

// --- la grille de départ ---
function amcGrilleRangement(a, rnd) {
  const N = AMC.N, g = a.grille = amGrilleVide(N);
  const lignes = ecMelange([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 2), cols = ecMelange([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 2);
  const potes = amPotes();
  const bag = (r, c) => { if (!g[r][c]) g[r][c] = { bag: true }; };
  for (const r of lignes) for (const c of ecMelange([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 2)) bag(r, c);
  for (const c of cols) for (const r of ecMelange([0, 1, 2, 3, 4, 5, 6, 7], rnd).slice(0, 2)) bag(r, c);
  let n = 0;   // des potes éparpillés (jamais une ligne ou une colonne complète au départ)
  for (let essai = 0; essai < 200 && n < 12; essai++) {
    const r = Math.floor(rnd() * N), c = Math.floor(rnd() * N);
    if (g[r][c]) continue;
    g[r][c] = { p: potes[Math.floor(rnd() * potes.length)] };
    const pl = amLignesPleines(g);
    if (pl.lignes.length || pl.colonnes.length) { g[r][c] = null; continue; }
    n++;
  }
}

function amcNouveau(a, rnd, mode) {
  a.mode = mode; a.rnd = rnd; a.cleared = 0; a.poses = 0; a.tenue = null; a.fl = []; a.banner = null; a.coups = 0;
  if (mode === 'rangement') amcGrilleRangement(a, rnd); else a.grille = amGrilleVide(AMC.N);
  amcTirage(a, rnd);
}

// --- poser une pièce (logique pure) : renvoie le nombre de lignes/colonnes effacées ---
function amcPoser(a, am, slot, r0, c0) {
  const piece = a.tray[slot];
  amPoser(a.grille, piece, r0, c0);
  a.tray[slot] = null; a.poses++;
  for (const [r, c] of piece.cells) { const p = amcCentre(r0 + r, c0 + c); tnBurst(am, p.x, p.y, 1, '#fff6dc', 60, 0.3, 1); }
  Snd.play('pose');
  const pl = amLignesPleines(a.grille), n = pl.lignes.length + pl.colonnes.length;
  if (n) {
    const effacees = amEffacer(a.grille, pl);
    for (const r of pl.lignes) a.fl.push({ k: 'r', i: r, t0: am.time });
    for (const c of pl.colonnes) a.fl.push({ k: 'c', i: c, t0: am.time });
    for (const e of effacees) {
      const p = amcCentre(e.r, e.c), col = e.x && e.x.bag ? '#c58f52' : (e.x ? amCouleur(e.x.p) : '#fff');
      tnBurst(am, p.x, p.y, 5, col, 200, 0.7, 2);
    }
    a.cleared += n;
    Snd.play('ligne');
    a.banner = { text: n >= 3 ? 'SUPER COMBO ×' + n + ' !' : (n === 2 ? 'Combo ×2 !' : 'Ligne !'), t: 1.1, col: n >= 2 ? '#ffe27a' : '#fff6dc', x: AMC.GX + 192, y: AMC.GY + 192 };
  }
  if (a.tray.every(p => !p)) amcTirage(a, a.rnd);
  return n;
}
// --- coup de balai après un blocage : libère des cases (jamais les bagages) et redonne trois pièces ---
function amcBalai(a, am) {
  const N = AMC.N, cases = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (a.grille[r][c] && !a.grille[r][c].bag) cases.push([r, c]);
  for (const [r, c] of ecMelange(cases, a.rnd).slice(0, AMC.LIBERE)) {
    const p = amcCentre(r, c); tnBurst(am, p.x, p.y, 4, amCouleur(a.grille[r][c].p), 150, 0.6, 2); a.grille[r][c] = null;
  }
  amcTirage(a, a.rnd);
  a.tenue = null;
  a.banner = { text: 'Plus de place ! Coup de balai…', t: 1.8, col: '#ffb3cd', x: AMC.GX + 192, y: AMC.GY + 192 };
}
// --- la case d'accroche pour une position de doigt ---
function amcCible(a, x, y) {
  const piece = a.tray[a.tenue.slot];
  const tlx = x - piece.w * AM.CASE / 2, tly = y - AMC.OFFSET - piece.h * AM.CASE / 2;
  const c0 = Math.round((tlx - AMC.GX) / AM.CASE), r0 = Math.round((tly - AMC.GY) / AM.CASE);
  return { r0, c0, ok: amPeutPoser(a.grille, piece, r0, c0) };
}

function amcEntree(a, ev, am) {
  if (ev.t === 'd') {
    if (a.tenue) return;
    for (let i = 0; i < 3; i++) {
      const s = amcSlotRect(i);
      if (a.tray[i] && ev.x >= s.x && ev.x <= s.x + s.w && ev.y >= s.y && ev.y <= s.y + s.h) { a.tenue = { slot: i, x: ev.x, y: ev.y }; Snd.play('carte'); return; }
    }
  } else if (ev.t === 'm') {
    if (a.tenue) { a.tenue.x = ev.x; a.tenue.y = ev.y; }
  } else if (ev.t === 'u') {
    if (!a.tenue) return;
    a.tenue.x = ev.x; a.tenue.y = ev.y;
    const cib = amcCible(a, ev.x, ev.y), slot = a.tenue.slot;
    a.tenue = null;
    if (cib.ok) amcPoser(a, am, slot, cib.r0, cib.c0);
  }
}

function amcDessin(a, ctx, am) {
  const N = AMC.N, S = AM.CASE;
  amFond(ctx);
  // le plateau (le canapé)
  ctx.fillStyle = '#2a1830'; ctx.fillRect(AMC.GX - 8, AMC.GY - 8, N * S + 16, N * S + 16);
  ctx.fillStyle = '#7a4b6e'; ctx.fillRect(AMC.GX - 6, AMC.GY - 6, N * S + 12, 3);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const x = AMC.GX + c * S, y = AMC.GY + r * S;
    amCaseVide(ctx, x, y, S - 2, (r + c) % 2 ? 'rgba(255,214,235,0.10)' : 'rgba(255,214,235,0.17)');
    const cell = a.grille[r][c];
    if (cell) { if (cell.bag) amBagage(ctx, x + 1, y + 1, S - 2); else amTuile(ctx, cell.p, x + 1, y + 1, S - 2); }
  }
  // éclats blancs sur les lignes qui viennent de partir
  a.fl = a.fl.filter(f => am.time - f.t0 < 0.45);
  for (const f of a.fl) {
    ctx.fillStyle = 'rgba(255,255,255,' + (0.8 * (1 - (am.time - f.t0) / 0.45)).toFixed(3) + ')';
    if (f.k === 'r') ctx.fillRect(AMC.GX, AMC.GY + f.i * S, N * S, S); else ctx.fillRect(AMC.GX + f.i * S, AMC.GY, S, N * S);
  }
  // le fantôme de la pièce tenue
  let cib = null;
  if (a.tenue) {
    const piece = a.tray[a.tenue.slot]; cib = amcCible(a, a.tenue.x, a.tenue.y);
    if (cib.ok) {
      const g2 = a.grille.map(l => l.slice());
      for (const [r, c] of piece.cells) g2[cib.r0 + r][cib.c0 + c] = { p: piece.pote };
      const pl = amLignesPleines(g2);
      ctx.fillStyle = 'rgba(255,226,122,0.38)';
      for (const r of pl.lignes) ctx.fillRect(AMC.GX, AMC.GY + r * S, N * S, S);
      for (const c of pl.colonnes) ctx.fillRect(AMC.GX + c * S, AMC.GY, S, N * S);
      for (const [r, c] of piece.cells) amTuile(ctx, piece.pote, AMC.GX + (cib.c0 + c) * S + 1, AMC.GY + (cib.r0 + r) * S + 1, S - 2, 0.55);
    }
  }
  // le plateau de pièces
  for (let i = 0; i < 3; i++) {
    const s = amcSlotRect(i);
    ctx.fillStyle = 'rgba(255,214,235,0.10)'; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeStyle = 'rgba(255,214,235,0.28)'; ctx.lineWidth = 2; ctx.strokeRect(s.x + 1, s.y + 1, s.w - 2, s.h - 2);
    const p = a.tray[i]; if (!p) continue;
    const T = AM.CASE_T, ox = s.x + (s.w - p.w * T) / 2, oy = s.y + (s.h - p.h * T) / 2, tenu = a.tenue && a.tenue.slot === i;
    for (const [r, c] of p.cells) amTuile(ctx, p.pote, ox + c * T, oy + r * T, T - 1, tenu ? 0.25 : 1);
  }
  // la pièce en main, au-dessus du doigt
  if (a.tenue) {
    const p = a.tray[a.tenue.slot], x0 = a.tenue.x - p.w * S / 2, y0 = a.tenue.y - AMC.OFFSET - p.h * S / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (const [r, c] of p.cells) ctx.fillRect(x0 + c * S + 5, y0 + r * S + 9, S - 2, S - 2);
    for (const [r, c] of p.cells) amTuile(ctx, p.pote, x0 + c * S + 1, y0 + r * S + 1, S - 2);
    ctx.fillStyle = 'rgba(255,246,220,0.85)'; ctx.beginPath(); ctx.arc(a.tenue.x, a.tenue.y, 4, 0, 6.2832); ctx.fill();   // le point où est le doigt
  }
  // une aide au tout début
  if (a.poses === 0 && !a.tenue && am.t < 12) {
    ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(am.time * 4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px sans-serif';
    tnTexte(ctx, a.mode === 'libre' ? '← Glisse une pièce sur le canapé' : '← Fais partir les bagages : remplis des lignes', AMC.GX + 192, 475, '#fff6dd', '#1b0f22'); ctx.restore();
  }
}

function amcFabrique(opts) {
  return {
    num: opts.num, nom: opts.nom, sous: opts.sous, tips: opts.tips,
    init(a, rnd) { amcNouveau(a, rnd, opts.mode); },
    entree: amcEntree,
    step(a, dt, am) {
      if (a.mode === 'libre' && a.cleared >= AMC.BUT) return 'win';
      if (a.mode === 'rangement' && amcBagages(a) === 0) return 'win';
      if (!a.tenue && a.tray.some(p => p) && !a.tray.some(p => p && amTientQuelquePart(a.grille, p))) return 'hit';
      return null;
    },
    onHit(a, am) { amcBalai(a, am); },
    pos(a) { return { x: AMC.GX + 192, y: AMC.GY + 192 }; },
    draw: amcDessin,
    hud(a) { return a.mode === 'libre' ? 'Lignes ' + Math.min(a.cleared, AMC.BUT) + ' / ' + AMC.BUT : 'Bagages : ' + amcBagages(a); }
  };
}

AM_ACTS.push(amcFabrique({
  num: 1, nom: 'Tous sur le canapé', sous: 'Glisse les potes, remplis des lignes', mode: 'libre',
  tips: ['Glisse les pièces sur le canapé : chaque pièce est faite de têtes de potes. Une ligne ou une colonne pleine disparaît !',
         'Efface ' + AMC.BUT + ' lignes ou colonnes. Si plus aucune pièce ne rentre, un coussin se dégonfle et un coup de balai libère de la place.']
}));
// l'épreuve 2 (la photo de groupe) est dans amis-puzzle.js, chargé juste après : l'ordre du tableau AM_ACTS compte, donc c'est LUI qui range l'épreuve 3 (AMC_EP3, ci-dessous) à la suite
const AMC_EP3 = {
  num: 3, nom: 'Le grand rangement', sous: 'Fais partir tous les bagages', mode: 'rangement',
  tips: ['Le canapé est encombré de valises ! Elles ne partent que si tu remplis une ligne ou une colonne qui en contient.',
         'Il faut faire disparaître TOUS les bagages. Le coup de balai (quand plus rien ne rentre) ne touche pas aux valises.']
};
