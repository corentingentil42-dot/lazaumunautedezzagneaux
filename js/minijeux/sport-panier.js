/* ============================================================
   js/minijeux/sport-panier.js — École, EPS, épreuve 1 « Le Panier » : tirer en arrière puis lâcher pour mettre 6 paniers (façon Dunk Shot / Angry Birds).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 1 — LE PANIER. On pose le doigt (n'importe où), on tire EN ARRIÈRE comme un lance-pierre, on lâche. Des pointillés montrent le début de la
   trajectoire (de moins en moins loin). SPB.BUT paniers à mettre ; le joueur et le panier changent de place et de côté à chaque fois. Dès le 4ᵉ le
   panier monte et descend ; aux deux derniers un filet de volley barre le milieu. Les SPB.GRATUITS premiers tirs ratés sont gratuits, ensuite chaque
   raté vide une gourde. Physique : balle ronde, cercle de l'arceau (deux bouts), planche et filet en rectangles, petit pas de 1/240 s.
   ===================================================================== */
const SPB = {
  BUT: 6, GRATUITS: 4, G: 1000, FORCE: 5.2, VMAX: 1000, MINI: 18, R: 17, ARC: 76, BOUT: 4,
  VUE: [0.6, 0.55, 0.42, 0.4, 0.34, 0.34],   // secondes de trajectoire montrées, panier par panier
  FILET: { x: 396, y: 318, w: 8, h: 132 }
};

function spbPlacer(a) {
  const n = a.n, cote = n % 2 ? -1 : 1, mx = x => cote > 0 ? x : SP.W - x;
  const tx = 100 + a.rnd() * 170, hx = 560 + a.rnd() * 120, hy = 205 + a.rnd() * 95;
  a.cote = cote;
  a.tir = { x: mx(tx), bx: mx(tx) + cote * 10, by: 326 };   // le ballon est tenu au-dessus de la tête
  a.arc = { x: mx(hx), y0: hy, y: hy, amp: n >= 3 ? (n >= 5 ? 46 : 34) : 0, vit: n >= 5 ? 1.9 : 1.5, ph: a.rnd() * 6.28 };
  a.filet = n >= 4;
  a.balle = { x: a.tir.bx, y: a.tir.by, vx: 0, vy: 0, vol: false, rot: 0 };
  a.drag = null; a.dansPanier = false; a.compte = false; a.attente = 0; a.age = 0; a.net = 0; a.touche = false;
}
// la vitesse de départ pour un tir donné (vecteur « tiré en arrière ») ; null si le geste est trop petit
function spbVitesse(d) {
  if (Math.hypot(d.x0 - d.x, d.y0 - d.y) < SPB.MINI) return null;
  let vx = (d.x0 - d.x) * SPB.FORCE, vy = (d.y0 - d.y) * SPB.FORCE;
  const v = Math.hypot(vx, vy);
  if (v > SPB.VMAX) { vx *= SPB.VMAX / v; vy *= SPB.VMAX / v; }
  return { x: vx, y: vy };
}
function spbChoc(b, px, py, rayon, rebond) {   // la balle contre un point (ou le point le plus proche d'un rectangle)
  const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
  if (d >= rayon || d === 0) return false;
  const nx = dx / d, ny = dy / d;
  b.x = px + nx * rayon; b.y = py + ny * rayon;
  const vn = b.vx * nx + b.vy * ny;
  if (vn < 0) { b.vx -= (1 + rebond) * vn * nx; b.vy -= (1 + rebond) * vn * ny; return vn < -90; }
  return false;
}
function spbRect(b, x, y, w, h, rebond) { return spbChoc(b, tnClamp(b.x, x, x + w), tnClamp(b.y, y, y + h), SPB.R, rebond); }
function spbPlanche(a) { const x = a.arc.x + a.cote * (SPB.ARC / 2 + 10); return { x: x - 5, y: a.arc.y - 86, w: 10, h: 100 }; }

// un petit pas de physique ; renvoie 'panier', 'sol' ou null
function spbPas(a, h) {
  const b = a.balle, avant = b.y - a.arc.y;
  b.vy += SPB.G * h; b.x += b.vx * h; b.y += b.vy * h; b.rot += b.vx * h / SPB.R;
  let choc = false;
  for (const s of [-1, 1]) if (spbChoc(b, a.arc.x + s * SPB.ARC / 2, a.arc.y, SPB.R + SPB.BOUT, 0.55)) choc = true;
  const p = spbPlanche(a);
  if (spbRect(b, p.x, p.y, p.w, p.h, 0.55)) choc = true;
  if (a.filet && spbRect(b, SPB.FILET.x, SPB.FILET.y, SPB.FILET.w, SPB.FILET.h, 0.3)) choc = true;
  if (choc) { a.touche = true; a.choc = true; }
  const apres = b.y - a.arc.y;
  if (!a.compte && avant < 0 && apres >= 0 && b.vy > 0 && Math.abs(b.x - a.arc.x) < SPB.ARC / 2 - 4) return 'panier';
  if (b.y + SPB.R >= SP.SOL) { b.y = SP.SOL - SPB.R; if (b.vy > 0) b.vy *= -0.55; b.vx *= 0.8; return 'sol'; }
  return null;
}

SP_ACTS.push({
  echec: { titre: 'PLUS UNE GOUTTE…', msg: 'Trop de tirs à côté du panier.' },
  num: 1, nom: 'Le Panier', sous: 'Six paniers avant la sonnerie (il n\'y a pas de sonnerie)',
  tips: ['Pose le doigt (ou clique), tire EN ARRIÈRE comme un lance-pierre, puis lâche. Les pointillés montrent où part le ballon.',
         'Mets ' + SPB.BUT + ' paniers. Les ' + SPB.GRATUITS + ' premiers ratés sont gratuits ; après, chaque raté vide une gourde.'],

  init(a, rnd) { a.rnd = rnd; a.n = 0; a.rates = 0; a.ev = null; a.choc = false; a.banner = null; spbPlacer(a); },

  entree(a, ev) {
    if (a.balle.vol || a.attente > 0) return;
    if (ev.t === 'd') a.drag = { x0: ev.x, y0: ev.y, x: ev.x, y: ev.y };
    else if (ev.t === 'm' && a.drag) { a.drag.x = ev.x; a.drag.y = ev.y; }
    else if (ev.t === 'x') a.drag = null;
    else if (ev.t === 'u' && a.drag) {
      a.drag.x = ev.x; a.drag.y = ev.y;
      const v = spbVitesse(a.drag);
      a.drag = null;
      if (!v) return;
      a.balle.vx = v.x; a.balle.vy = v.y; a.balle.vol = true; a.age = 0;
      Snd.play('pop');
    }
  },

  step(a, dt, sp) {
    const arc = a.arc;
    arc.ph += dt * arc.vit;
    arc.y = arc.y0 + Math.sin(arc.ph) * arc.amp;
    a.net = Math.max(0, a.net - dt * 2.5);
    if (a.balle.vol) {
      a.age += dt;
      const n = Math.ceil(dt * 240), h = dt / n;
      for (let i = 0; i < n; i++) {
        const r = spbPas(a, h);
        if (a.choc) { a.choc = false; Snd.play('pose'); }
        if (r === 'panier') {
          a.compte = true; a.dansPanier = true; a.n++; a.net = 1; a.attente = 0.85;
          Snd.play('panier');
          a.banner = { text: a.touche ? 'PANIER !' : 'PARFAIT ! Sans toucher l\'arceau', t: 1.2, col: '#ffe27a', y: 70 };
          tnBurst(sp, arc.x, arc.y + 20, a.touche ? 16 : 30, '#ffe27a', 200, 0.8, 2);
          a.balle.vx *= 0.3;
        }
        if (r === 'sol') { if (!a.compte && !a.attente) spbRate(a); Snd.play('pose'); }
        if (a.ev) break;
      }
      const b = a.balle;
      if (!a.compte && !a.attente && (b.x < -40 || b.x > SP.W + 40 || a.age > 6)) spbRate(a);
    }
    if (a.attente > 0) {
      a.attente -= dt;
      if (a.attente <= 0) {
        a.attente = 0;
        if (a.n >= SPB.BUT) return 'win';
        if (a.compte) spbPlacer(a);
        else { a.balle = { x: a.tir.bx, y: a.tir.by, vx: 0, vy: 0, vol: false, rot: 0 }; a.age = 0; a.touche = false; }
      }
    }
    if (a.ev) { const e = a.ev; a.ev = null; return e; }
    return null;
  },
  onHit(a) { a.banner = { text: 'Raté ! Une gourde en moins.', t: 1.4, col: '#ffb3a8', y: 70 }; },
  pos(a) { return { x: a.balle.x, y: tnClamp(a.balle.y, 80, 440) }; },

  draw(a, ctx, sp) {
    spFond(ctx);
    const arc = a.arc, p = spbPlanche(a), c = a.cote;
    // le poteau et la planche
    const px = p.x + (c > 0 ? p.w : -10);
    daCadre(ctx, px, arc.y - 40, 12, SP.SOL - arc.y + 40, '#8a8f9a', 4);
    daR(ctx, px + 2, arc.y - 36, 2, SP.SOL - arc.y + 32, '#c4cad4');
    daCadre(ctx, p.x - 2, p.y - 2, p.w + 4, p.h + 4, '#f6efdc', 4); daR(ctx, p.x + 2, p.y + 2, 2, p.h - 4, '#ffffff');
    daR(ctx, c > 0 ? p.x - 2 : p.x + p.w - 2, arc.y - 40, 4, 36, '#c8462e');
    // l'arceau (arrière) puis le filet de basket
    const x0 = arc.x - SPB.ARC / 2, x1 = arc.x + SPB.ARC / 2, ec = a.net * 6;
    daR(ctx, c > 0 ? x1 : p.x + p.w, arc.y - 2, c > 0 ? p.x - x1 : x0 - p.x - p.w, 8, '#a8361e');
    for (let i = 0; i <= 5; i++) {
      const hx = x0 + i * SPB.ARC / 5, bx = arc.x + (i - 2.5) * (10 + ec * 0.6);
      daTrait(ctx, hx, arc.y + 4, bx, arc.y + 46 + ec, 2, '#fff6dd');
      daTrait(ctx, hx, arc.y + 4, arc.x + (2.5 - i) * (7 + ec * 0.4), arc.y + 36 + ec, 2, 'rgba(255,246,221,0.6)');
    }
    daR(ctx, arc.x - 28, arc.y + 22 + ec / 2, 56, 2, '#fff6dd'); daR(ctx, arc.x - 20, arc.y + 36 + ec, 40, 2, '#fff6dd');
    // le filet de volley au milieu (deux derniers paniers)
    if (a.filet) {
      const f = SPB.FILET;
      daCadre(ctx, f.x - 2, f.y - 2, f.w + 4, f.h + 2, '#8a8f9a', 4);
      for (let y = f.y + 8; y < f.y + 76; y += 10) daR(ctx, f.x - 10, y, f.w + 20, 2, '#fff6dd');
      daCadre(ctx, f.x - 12, f.y - 8, f.w + 24, 14, '#f6efdc', 4);
    }
    // le tireur
    spPerso(ctx, state.persoActif, a.tir.x - c * 6, SP.SOL + 2, 112, c > 0 ? 'right' : 'left', 0, false);
    // la visée : pointillés de la trajectoire et élastique
    if (a.drag) {
      const v = spbVitesse(a.drag);
      if (v) {
        const vue = SPB.VUE[Math.min(a.n, SPB.VUE.length - 1)];
        for (let t = 0.05, i = 0; t <= vue; t += 0.05, i++) {
          const x = a.tir.bx + v.x * t, y = a.tir.by + v.y * t + SPB.G * t * t / 2, g = i < 4 ? 10 : 8;
          daR(ctx, Math.round((x - g / 2) / 2) * 2, Math.round((y - g / 2) / 2) * 2, g, g, OUT);
          daR(ctx, Math.round((x - g / 2) / 2) * 2 + 2, Math.round((y - g / 2) / 2) * 2 + 2, g - 4, g - 4, '#fff6dd');
        }
        const f = Math.hypot(v.x, v.y) / SPB.VMAX;
        daJauge(ctx, a.tir.x - 40, SP.SOL + 22, 80, 10, f, f > 0.9 ? '#ff6b5a' : '#ffd23f');
      }
      daTrait(ctx, a.drag.x0, a.drag.y0, a.drag.x, a.drag.y, 4, 'rgba(30,22,18,0.55)');
      daDisque(ctx, a.drag.x0, a.drag.y0, 8, 'rgba(30,22,18,0.55)'); daDisque(ctx, a.drag.x, a.drag.y, 14, 'rgba(255,246,221,0.75)');
    }
    spbBallon(ctx, a.balle.x, a.balle.y, a.balle.rot);
    // l'arceau (avant), dessiné par-dessus le ballon
    daR(ctx, x0 - 6, arc.y - 4, SPB.ARC + 12, 10, OUT); daR(ctx, x0 - 4, arc.y - 2, SPB.ARC + 8, 6, '#ff6a3a'); daR(ctx, x0 - 4, arc.y - 2, SPB.ARC + 8, 2, '#ffa070');
    if (!a.balle.vol && !a.drag && a.n === 0) daEtiquette(ctx, 'Tire en arrière, puis lâche', SP.W / 2, 74, '#fff6dd', 2, 'gym', 0.8 + 0.2 * Math.sin(sp.time * 4));
  },
  drawHud(a, ctx) {
    const libres = Math.max(0, SPB.GRATUITS - a.rates);
    daEtiquette(ctx, libres > 0 ? 'Ratés gratuits : ' + libres : 'Plus de raté gratuit !', SP.W / 2, 482, libres > 0 ? '#fff6dd' : '#ffd0c8', 2, 'gym');
  },
  hud(a) { return 'Paniers ' + a.n + ' / ' + SPB.BUT; }
});

function spbRate(a) {   // un tir raté : gratuit au début, puis une gourde
  a.rates++; a.attente = 0.6;
  if (a.rates > SPB.GRATUITS) a.ev = 'hit';
  else a.banner = { text: a.rates === SPB.GRATUITS ? 'Raté ! C\'était le dernier gratuit.' : 'Raté ! (celui-là est gratuit)', t: 1.2, col: '#ffd0c8', y: 70 };
}
function spbBallon(ctx, x, y, rot) {   // le ballon de basket : sa couture tourne (4 positions)
  const k = ((Math.round(rot / (Math.PI / 4)) % 4) + 4) % 4;
  const c = daPixeliser('ballon:' + k, 17, 17, g => {
    g.fillStyle = '#e8802c'; g.beginPath(); g.arc(8.5, 8.5, 8.5, 0, 6.29); g.fill();
    g.fillStyle = '#f7a554'; g.beginPath(); g.arc(6, 5.5, 3.6, 0, 6.29); g.fill();
    g.strokeStyle = '#4a2412'; g.lineWidth = 1.2;
    g.translate(8.5, 8.5); g.rotate(k * Math.PI / 4);
    g.beginPath(); g.moveTo(-8.5, 0); g.lineTo(8.5, 0); g.moveTo(0, -8.5); g.lineTo(0, 8.5); g.stroke();
    g.beginPath(); g.arc(-11, 0, 8, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(11, 0, 8, Math.PI - 0.8, Math.PI + 0.8); g.stroke();
  });
  daPose(ctx, c, x, y, 2);
}
