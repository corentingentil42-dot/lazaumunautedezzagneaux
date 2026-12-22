/* ============================================================
   js/minijeux/amis-puzzle.js — Amis, épreuve 2 « La photo de groupe » : remplir exactement un cadre avec toutes les pièces (photos de potes) avant la fin du temps.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 2 — LA PHOTO DE GROUPE (puzzle d'assemblage). Un cadre photo (une silhouette de cases) et un tas de pièces, chacune à la tête d'un pote :
   il faut TOUTES les caser dans le cadre, sans trou ni chevauchement, pas de rotation. Trois photos de suite (4, 5 puis 6 pièces), chacune avec un
   chrono (AMP.TEMPS). Temps écoulé = un coussin dégonflé et une NOUVELLE photo du même niveau. On peut reprendre une pièce déjà posée en la
   touchant (elle repart en main). Lâcher une pièce ailleurs que dans le cadre la remet dans le tas.
   Génération : le cadre est découpé au hasard en régions connexes (graine + croissance aléatoire), ce qui garantit qu'il existe une solution ;
   les régions trop grosses / petites / trop larges sont refusées (ampGenere). Pièces de 2 à 6 cases, 4×4 au plus.
   L'ordre de chargement des fichiers amis-*.js fixe l'ordre des épreuves dans AM_ACTS (canape = 1, puzzle = 2, pyramide = 3).
   ===================================================================== */
const AMP = {
  TEMPS: [45, 60, 80],
  NIVEAUX: [{ w: 4, h: 4, n: 4, coupes: 0 }, { w: 5, h: 4, n: 5, coupes: 1 }, { w: 5, h: 5, n: 6, coupes: 2 }],
  TX: 440, TY: 52, TW: 340, TH: 410, T: 36, OFFSET: 56, MARGE: 8
};

// --- génération d'un cadre découpé en `n` pièces ---
function ampGenere(rnd, niv) {
  const { w: W, h: H, n, coupes } = AMP.NIVEAUX[niv];
  const voisins = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  for (let essai = 0; essai < 400; essai++) {
    const cases = new Set(); for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) cases.add(r * 10 + c);
    const coins = ecMelange([0, W - 1, (H - 1) * 10, (H - 1) * 10 + W - 1].map(x => x), rnd);   // on grignote quelques coins : le cadre n'est pas un rectangle
    for (let k = 0; k < coupes; k++) cases.delete(coins[k]);
    const liste = Array.from(cases), proprio = {}, tailles = Array(n).fill(0);
    const graines = ecMelange(liste, rnd).slice(0, n);
    graines.forEach((g, i) => { proprio[g] = i; tailles[i] = 1; });
    let restant = liste.length - n, blocage = false;
    while (restant > 0 && !blocage) {
      const ordre = ecMelange([...Array(n).keys()], rnd).sort((x, y) => tailles[x] - tailles[y] + (rnd() - 0.5) * 3);   // les petites pièces grandissent en priorité
      let fait = false;
      for (const i of ordre) {
        const bord = [];
        for (const k of liste) if (proprio[k] === i) {
          for (const [dr, dc] of voisins) { const r = Math.floor(k / 10) + dr, c = (k % 10) + dc, kk = r * 10 + c; if (r >= 0 && c >= 0 && r < H && c < W && cases.has(kk) && proprio[kk] === undefined) bord.push(kk); }
        }
        if (!bord.length || tailles[i] >= 6) continue;
        const kk = bord[Math.floor(rnd() * bord.length)]; proprio[kk] = i; tailles[i]++; restant--; fait = true; break;
      }
      if (!fait) blocage = true;
    }
    if (blocage || restant > 0) continue;
    const potes = ecMelange(amPotes(), rnd), pieces = [];
    let ok = true;
    for (let i = 0; i < n && ok; i++) {
      const cs = liste.filter(k => proprio[k] === i).map(k => [Math.floor(k / 10), k % 10]);
      const r0 = Math.min(...cs.map(x => x[0])), c0 = Math.min(...cs.map(x => x[1]));
      const cells = cs.map(([r, c]) => [r - r0, c - c0]);
      const pc = amPiece({ c: cells }, potes[i % potes.length]);
      if (cells.length < 2 || cells.length > 6 || pc.w > 4 || pc.h > 4) ok = false;
      pieces.push(pc);
    }
    if (!ok) continue;
    return { W, H, cases: liste.map(k => [Math.floor(k / 10), k % 10]), pieces, sol: graines };
  }
  return null;
}
function ampPose(a, pieces) {   // range les pièces en vrac dans le tas (rayonnage ligne par ligne)
  const T = AMP.T, ordre = ecMelange(pieces.map((p, i) => i), a.rnd);
  let x = AMP.TX + 10, y = AMP.TY + 10, hl = 0;
  for (const i of ordre) {
    const p = pieces[i], pw = p.w * T, ph = p.h * T;
    if (x + pw > AMP.TX + AMP.TW - 10) { x = AMP.TX + 10; y += hl + 16; hl = 0; }
    p.home = { x, y }; p.place = null; x += pw + 16; hl = Math.max(hl, ph);
  }
}
function ampNouveau(a, am) {
  let g = null; while (!g) g = ampGenere(a.rnd, a.niveau);
  a.cadre = g; a.pieces = g.pieces; a.tenue = null; a.temps = AMP.TEMPS[a.niveau]; a.tmax = a.temps;
  a.occ = {}; for (const [r, c] of g.cases) a.occ[r * 10 + c] = true;
  a.S = 48; a.FX = Math.round(20 + (400 - g.W * a.S) / 2); a.FY = Math.round(78 + (360 - g.H * a.S) / 2);
  ampPose(a, a.pieces);
}
function ampQuiEst(a, r, c) {   // la pièce posée qui couvre la case (r, c) du cadre
  for (const p of a.pieces) if (p.place) for (const [dr, dc] of p.cells) if (p.place.r0 + dr === r && p.place.c0 + dc === c) return p;
  return null;
}
function ampPeutPoser(a, p, r0, c0) {
  for (const [dr, dc] of p.cells) { const r = r0 + dr, c = c0 + dc; if (!a.occ[r * 10 + c]) return false; const q = ampQuiEst(a, r, c); if (q && q !== p) return false; }
  return true;
}
function ampCadrePlein(a) {   // garde-fou (v21.7) : chaque case du cadre est bien couverte par une pièce, sinon on ne passe pas à la suite
  for (const [r, c] of a.cadre.cases) if (!ampQuiEst(a, r, c)) return false;
  return true;
}
function ampCible(a, x, y) {
  const p = a.pieces[a.tenue.i], S = a.S;
  const c0 = Math.round((x - p.w * S / 2 - a.FX) / S), r0 = Math.round((y - AMP.OFFSET - p.h * S / 2 - a.FY) / S);
  return { r0, c0, ok: ampPeutPoser(a, p, r0, c0) };
}

function ampEntree(a, ev, am) {
  const T = AMP.T, M = AMP.MARGE;
  if (ev.t === 'd') {
    if (a.tenue) return;
    // une pièce déjà posée dans le cadre ?
    const cc = Math.floor((ev.x - a.FX) / a.S), rr = Math.floor((ev.y - a.FY) / a.S);
    const q = (ev.x >= a.FX && ev.y >= a.FY) ? ampQuiEst(a, rr, cc) : null;
    if (q) { q.place = null; a.tenue = { i: a.pieces.indexOf(q), x: ev.x, y: ev.y }; Snd.play('carte'); return; }
    for (let i = a.pieces.length - 1; i >= 0; i--) {
      const p = a.pieces[i]; if (p.place) continue;
      // chaque case de la pièce, élargie de la marge (plus facile au doigt)
      for (const [r, c] of p.cells) {
        const x = p.home.x + c * T, y = p.home.y + r * T;
        if (ev.x >= x - M && ev.x <= x + T + M && ev.y >= y - M && ev.y <= y + T + M) { a.tenue = { i, x: ev.x, y: ev.y }; Snd.play('carte'); return; }
      }
    }
  } else if (ev.t === 'm') {
    if (a.tenue) { a.tenue.x = ev.x; a.tenue.y = ev.y; }
  } else if (ev.t === 'u') {
    if (!a.tenue) return;
    a.tenue.x = ev.x; a.tenue.y = ev.y;
    const cib = ampCible(a, ev.x, ev.y), p = a.pieces[a.tenue.i];
    a.tenue = null;
    if (cib.ok) {
      p.place = { r0: cib.r0, c0: cib.c0 }; Snd.play('pose');
      for (const [dr, dc] of p.cells) { const x = a.FX + (cib.c0 + dc + 0.5) * a.S, y = a.FY + (cib.r0 + dr + 0.5) * a.S; tnBurst(am, x, y, 1, '#fff6dc', 60, 0.3, 1); }
    }
  }
}

function ampDessin(a, ctx, am) {
  const S = a.S, g = a.cadre;
  amFond(ctx);
  // le cadre photo
  const fx = a.FX - 14, fy = a.FY - 14, fw = g.W * S + 28, fh = g.H * S + 28;
  ctx.fillStyle = '#4a2a14'; ctx.fillRect(fx - 4, fy - 4, fw + 8, fh + 8);
  ctx.fillStyle = '#9a6a38'; ctx.fillRect(fx, fy, fw, fh);
  ctx.fillStyle = '#c58f52'; ctx.fillRect(fx, fy, fw, 4);
  ctx.fillStyle = '#2a1830'; ctx.fillRect(a.FX - 6, a.FY - 6, g.W * S + 12, g.H * S + 12);
  for (const [r, c] of g.cases) amCaseVide(ctx, a.FX + c * S, a.FY + r * S, S - 2, (r + c) % 2 ? 'rgba(255,246,220,0.16)' : 'rgba(255,246,220,0.24)');
  for (const p of a.pieces) {
    if (!p.place) continue;
    for (const [dr, dc] of p.cells) amTuile(ctx, p.pote, a.FX + (p.place.c0 + dc) * S + 1, a.FY + (p.place.r0 + dr) * S + 1, S - 2);
  }
  // fantôme de la pièce tenue
  if (a.tenue) {
    const p = a.pieces[a.tenue.i], cib = ampCible(a, a.tenue.x, a.tenue.y);
    if (cib.ok) for (const [dr, dc] of p.cells) amTuile(ctx, p.pote, a.FX + (cib.c0 + dc) * S + 1, a.FY + (cib.r0 + dr) * S + 1, S - 2, 0.5);
  }
  // le tas de pièces
  ctx.fillStyle = 'rgba(255,214,235,0.10)'; ctx.fillRect(AMP.TX, AMP.TY, AMP.TW, AMP.TH);
  ctx.strokeStyle = 'rgba(255,214,235,0.28)'; ctx.lineWidth = 2; ctx.strokeRect(AMP.TX + 1, AMP.TY + 1, AMP.TW - 2, AMP.TH - 2);
  const T = AMP.T;
  a.pieces.forEach((p, i) => {
    if (p.place || (a.tenue && a.tenue.i === i)) return;
    for (const [r, c] of p.cells) amTuile(ctx, p.pote, p.home.x + c * T, p.home.y + r * T, T - 1);
  });
  if (a.tenue) {
    const p = a.pieces[a.tenue.i], x0 = a.tenue.x - p.w * S / 2, y0 = a.tenue.y - AMP.OFFSET - p.h * S / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (const [r, c] of p.cells) ctx.fillRect(x0 + c * S + 5, y0 + r * S + 9, S - 2, S - 2);
    for (const [r, c] of p.cells) amTuile(ctx, p.pote, x0 + c * S + 1, y0 + r * S + 1, S - 2);
    ctx.fillStyle = 'rgba(255,246,220,0.85)'; ctx.beginPath(); ctx.arc(a.tenue.x, a.tenue.y, 4, 0, 6.2832); ctx.fill();
  }
  if (am.t < 10 && !a.pieces.some(p => p.place) && !a.tenue) {
    ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(am.time * 4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px sans-serif';
    tnTexte(ctx, 'Remplis tout le cadre avec les pièces →', 220, 472, '#fff6dd', '#1b0f22'); ctx.restore();
  }
}
function ampBarre(a, ctx) {   // le chrono : une fine barre sous la barre du haut
  const f = Math.max(0, a.temps / a.tmax);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 38, AM.W, 8);
  ctx.fillStyle = f > 0.5 ? '#6fe38a' : (f > 0.2 ? '#ffd84a' : '#ff6b6b'); ctx.fillRect(0, 38, AM.W * f, 8);
}

AM_ACTS.push({
  echec: { titre: 'LE PHOTOGRAPHE A PERDU PATIENCE…', msg: 'Le temps filait et le cadre n\'a pas pu être rempli.' },
  num: 2, nom: 'La photo de groupe', sous: 'Fais entrer toute la bande dans le cadre',
  tips: ['Une photo de groupe ! Glisse toutes les pièces dans le cadre, sans trou ni chevauchement (on ne peut pas les tourner).',
         'Trois photos d\'affilée (4, 5 puis 6 pièces), chacune avec un chrono. Temps écoulé : un coussin se dégonfle et on refait une photo. Touche une pièce posée pour la reprendre.'],
  init(a, rnd) { a.rnd = rnd; a.niveau = 0; a.banner = null; ampNouveau(a); },
  entree: ampEntree,
  step(a, dt, am) {
    if (a.pieces.every(p => p.place) && !a.tenue && ampCadrePlein(a)) {
      if (a.niveau >= AMP.NIVEAUX.length - 1) return 'win';
      a.niveau++; Snd.play('paire');
      const x = a.FX + a.cadre.W * a.S / 2, y = a.FY + a.cadre.H * a.S / 2;
      tnBurst(am, x, y, 26, '#ffe27a', 260, 1, 2);
      ampNouveau(a, am);
      a.banner = { text: 'Photo ' + (a.niveau + 1) + ' sur ' + AMP.NIVEAUX.length + ' !', t: 1.3, col: '#ffe38a', x: 220, y: 250 };
      return null;
    }
    a.temps -= dt;
    if (a.temps <= 0) return 'hit';
    return null;
  },
  onHit(a, am) { ampNouveau(a, am); a.banner = { text: 'Trop lent ! On refait la photo.', t: 1.8, col: '#ffb3cd', x: 220, y: 250 }; },
  pos(a) { return { x: a.FX + a.cadre.W * a.S / 2, y: a.FY + a.cadre.H * a.S / 2 }; },
  draw: ampDessin,
  drawHud(a, ctx) {
    ampBarre(a, ctx);
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px sans-serif';
    tnTexte(ctx, 'Photo ' + (a.niveau + 1) + ' sur ' + AMP.NIVEAUX.length, 220, 68, '#ffe9a0', '#1b0f22'); ctx.restore();
  },
  hud(a) { const r = a.pieces.filter(p => !p.place).length; return r + ' pièce' + (r > 1 ? 's' : '') + ' · ' + Math.max(0, Math.ceil(a.temps)) + ' s'; }
});
