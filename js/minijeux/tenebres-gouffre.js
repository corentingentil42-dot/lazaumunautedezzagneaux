/* ============================================================
   js/minijeux/tenebres-gouffre.js — Ténèbres, acte II « Le Gouffre » : chute dans un puits, on glisse à gauche / droite entre dents de pierre et chauves-souris.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ACTE II — LE GOUFFRE (inspirations : Downwell, Icy Tower à l'envers, les chutes de Rayman Legends).
   Le sol a cédé : tu tombes pendant GOUF.DUREE secondes dans un puits qui s'accélère. Tu ne contrôles que la position gauche / droite.
   - Des corniches de pierre hérissées de piques barrent le puits ; il y a toujours un passage, qui ne bouge jamais de plus de « dmax »
     d'une corniche à la suivante (dmax rétrécit avec le temps) : un joueur qui reste au centre ne passe pas tout, il faut glisser.
   - Des îlots flottants (on passe à gauche OU à droite) et des chauves-souris qui traversent en ondulant.
   - Des éclats de lune 🌙 flottent dans les passages : en prendre un te donne un BOUCLIER qui absorbe un contact sans perdre de lanterne.
   - Un contact sans bouclier = une lanterne en moins, puis ~2 s d'invulnérabilité (tu continues de tomber, pas de retour en arrière).
   Les réglages sont tous dans GOUF. La logique (gouffreStep) est séparée du dessin (gouffreDraw). Coordonnées : x écran, wy = hauteur dans le puits.
   ===================================================================== */
const GOUF = {
  L: 100, R: 700, PY: 150, RJ: 10,       // parois, hauteur d'écran du joueur, rayon
  V0: 235, ACC: 4.2, DUREE: 27,          // vitesse de chute (px/s) au départ, accélération (px/s²), durée de l'acte (s)
  LAT: 300, LAT_LISSAGE: 11,             // vitesse latérale max (px/s) et réactivité
  GW0: 280, GW1: 236,                    // largeur du passage des corniches : au début, à la fin
  DM0: 110, DM1: 75,                     // décalage max du passage d'une corniche à la suivante : au début, à la fin
  SP0: 215, SP1: 172,                    // écart entre deux rangées (px de profondeur) : au début, à la fin
  EP: 24, PIQUES: 7,                     // épaisseur d'une corniche, hauteur des piques
  INV: 2.0, INV_BOUCLIER: 1.4
};

function gouffreInit(a, rnd, tn) {
  a.rnd = rnd; a.t = 0; a.depth = 0; a.x = 400; a.vx = 0; a.inv = 0; a.bouclier = false; a.banner = null;
  a.rangs = []; a.bats = []; a.orbs = []; a.dust = [];
  a.next = 640; a.lastC = 400; a.nextOrb = 5; a.extra = 0; a.batEn = 5;
  a.v = GOUF.V0; a.fin = false;
  for (let i = 0; i < 50; i++) a.dust.push({ x: GOUF.L + rnd() * (GOUF.R - GOUF.L), y: rnd() * 500, z: 0.4 + rnd() * 0.9 });
  const perso = (typeof PERSONNAGES !== 'undefined' && PERSONNAGES.find(p => p.id === state.persoActif)) || null;
  a.couleur = (perso && perso.couleur) || '#2f5aa8';
  a.cache = null;
}
function gouffreProg(a) { return Math.min(1, a.t / GOUF.DUREE); }
function gouffreAjoute(a) {   // fabrique la prochaine rangée d'obstacles
  const p = gouffreProg(a), rnd = a.rnd, wy = a.next;
  const gw = tnLerp(GOUF.GW0, GOUF.GW1, p), dmax = tnLerp(GOUF.DM0, GOUF.DM1, p);
  const r = rnd();
  let espace = tnLerp(GOUF.SP0, GOUF.SP1, p) + a.extra; a.extra = 0;
  if (a.t < 2.5 || r < 0.6) {   // corniche : un seul passage
    const c = tnClamp(a.lastC + (rnd() * 2 - 1) * dmax, GOUF.L + gw / 2 + 10, GOUF.R - gw / 2 - 10);
    a.lastC = c; a.rangs.push({ k: 'corniche', y: wy, g0: c - gw / 2, g1: c + gw / 2 });
  } else if (r < 0.85) {        // îlot flottant au milieu : on passe à gauche ou à droite
    const cx = 400 + (rnd() * 2 - 1) * 40, w = 108;
    a.rangs.push({ k: 'ilot', y: wy, x0: cx - w / 2, x1: cx + w / 2 });
    a.lastC = tnClamp(400 + (rnd() * 2 - 1) * 40, 360, 440); a.extra = 46;
  } else {                      // chauve-souris qui traverse
    const dir = rnd() < 0.5 ? 1 : -1;
    a.bats.push({ x: dir > 0 ? GOUF.L + 20 : GOUF.R - 20, y: wy, vx: dir * (105 + rnd() * 40), ph: rnd() * 6.28, bx: 0 });
    espace *= 0.9;
  }
  if (a.t > a.nextOrb) {   // un éclat de lune dans le prochain passage
    a.orbs.push({ x: tnClamp(a.lastC + (rnd() * 2 - 1) * 30, GOUF.L + 40, GOUF.R - 40), y: wy + espace * 0.5, ph: rnd() * 6.28 });
    a.nextOrb = a.t + 7 + rnd() * 3;
  }
  a.next += espace;
}
function gouffreContact(a) {   // renvoie ce que touche le joueur : 'rang', 'bat' ou null (le bouclier / l'invulnérabilité sont gérés par l'appelant)
  const x = a.x, y = a.depth, r = GOUF.RJ - 1;
  const rectHit = (x0, y0, x1, y1) => { const cx = tnClamp(x, x0, x1), cy = tnClamp(y, y0, y1); return Math.hypot(x - cx, y - cy) < r; };
  for (const q of a.rangs) {
    if (Math.abs(q.y - y) > 60) continue;
    const top = q.y - GOUF.PIQUES + 2, bas = q.y + GOUF.EP;
    if (q.k === 'corniche') { if (rectHit(GOUF.L - 20, top, q.g0, bas) || rectHit(q.g1, top, GOUF.R + 20, bas)) return 'rang'; }
    else if (rectHit(q.x0, top, q.x1, bas + 4)) return 'rang';
  }
  for (const b of a.bats) if (Math.hypot(x - b.x, y - b.by) < 13 + r - 2) return 'bat';
  return null;
}
function gouffreStep(a, dt, keys, tn) {
  a.t += dt;
  const p = gouffreProg(a);
  a.v = GOUF.V0 + GOUF.ACC * a.t;
  a.depth += a.v * dt;
  a.inv = Math.max(0, a.inv - dt);
  if (a.banner) a.banner.t -= dt;
  // contrôle : gauche / droite uniquement, avec un peu d'inertie
  const d = tnDir(keys);
  a.vx += (d.x * GOUF.LAT - a.vx) * Math.min(1, dt * GOUF.LAT_LISSAGE);
  a.x += a.vx * dt;
  const mn = GOUF.L + GOUF.RJ + 4, mx = GOUF.R - GOUF.RJ - 4;
  if (a.x < mn) { a.x = mn; a.vx = 0; } else if (a.x > mx) { a.x = mx; a.vx = 0; }
  // génération (on arrête 2 s avant l'atterrissage)
  if (a.t < GOUF.DUREE - 2.3) while (a.next <= a.depth + 540) gouffreAjoute(a);
  // chauves-souris
  for (const b of a.bats) { b.ph += dt; b.x += b.vx * dt; if (b.x < GOUF.L + 14 || b.x > GOUF.R - 14) b.vx *= -1; b.by = b.y + Math.sin(b.ph * 4) * 16; }
  // éclats de lune
  for (let i = a.orbs.length - 1; i >= 0; i--) {
    const o = a.orbs[i]; o.ph += dt;
    if (Math.hypot(a.x - o.x, a.depth - o.y) < 26) {
      a.orbs.splice(i, 1); a.bouclier = true; Snd.play('boost');
      tnBurst(tn, a.x, GOUF.PY, 20, '#bfe9ff', 190, 0.7, 2);
      a.banner = { text: 'Bouclier ! 🌙', t: 1.3, col: '#bfe9ff' };
    }
  }
  // nettoyage de ce qui est passé au-dessus de l'écran
  const haut = a.depth - 260;
  a.rangs = a.rangs.filter(q => q.y > haut); a.bats = a.bats.filter(b => b.y > haut && b.y < a.depth + 900); a.orbs = a.orbs.filter(o => o.y > haut);
  // contacts
  if (a.t >= GOUF.DUREE) return 'win';
  if (a.inv <= 0) {
    const c = gouffreContact(a);
    if (c) {
      if (a.bouclier) {
        a.bouclier = false; a.inv = GOUF.INV_BOUCLIER; Snd.play('pop');
        tnBurst(tn, a.x, GOUF.PY, 30, '#bfe9ff', 260, 0.6, 2);
        a.banner = { text: 'Le bouclier a tenu !', t: 1.1, col: '#bfe9ff' };
      } else return 'hit';
    }
  }
  return null;
}
function gouffreOnHit(a, tn) { a.inv = GOUF.INV; a.bouclier = false; a.banner = null; }

/* ---------- dessin ---------- */
function gouffreBord(wy, cote) {   // abscisse du bord irrégulier de la paroi à la hauteur wy
  const n = (tnHash(Math.floor(wy / 14), cote) + tnHash(Math.floor(wy / 40) + 9, cote * 3)) * 0.5;
  return (cote < 0 ? GOUF.L : GOUF.R) + (cote < 0 ? 1 : -1) * (n * 22 - 6);
}
function gouffreParoi(g, a, cote) {
  const bord = [];
  for (let sy = -8; sy <= 508; sy += 8) bord.push([sy, gouffreBord(a.depth + sy - GOUF.PY, cote)]);
  for (const [sy, bx] of bord) {
    const wy = a.depth + sy - GOUF.PY, x0 = cote < 0 ? 0 : bx, w = cote < 0 ? bx : 800 - bx;
    g.fillStyle = '#1a1030'; g.fillRect(x0, sy, w, 9);
    const h = tnHash(Math.floor(wy / 8), cote * 7);
    if (h > 0.5) { g.fillStyle = '#231843'; g.fillRect(x0 + (cote < 0 ? 0 : 0), sy, w, 5); }
    g.fillStyle = '#4a3a86'; g.fillRect(cote < 0 ? bx - 4 : bx, sy, 4, 9);                          // arête éclairée
    g.fillStyle = '#100a20'; g.fillRect(cote < 0 ? bx - 12 : bx + 8, sy, 4, 9);
    // grain de la roche
    for (let k = 0; k < 3; k++) { const hx = tnHash(Math.floor(wy / 8), k + cote * 11); g.fillStyle = hx > 0.5 ? '#2a1e50' : '#120b24'; g.fillRect(cote < 0 ? hx * (bx - 14) : bx + 10 + hx * (790 - bx - 10), sy + 2 + k * 2, 8, 2); }
  }
  // cristaux lumineux incrustés dans la roche
  for (let sy = -40; sy < 520; sy += 6) {
    const wy = Math.floor((a.depth + sy - GOUF.PY) / 6);
    if (tnHash(wy, 40 + cote) > 0.965) {
      const bx = gouffreBord(wy * 6, cote), cy = wy * 6 - a.depth + GOUF.PY, hue = tnHash(wy, 50) > 0.5 ? '120,200,255' : '190,130,255';
      tnHalo(g, bx - cote * 6, cy, 46, hue, 0.4);
      g.fillStyle = hue === '120,200,255' ? '#9fdcff' : '#d3a8ff';
      g.beginPath(); g.moveTo(bx, cy - 12); g.lineTo(bx - cote * 9, cy); g.lineTo(bx, cy + 12); g.lineTo(bx - cote * 4, cy); g.closePath(); g.fill();
    }
  }
}
function gouffrePiques(g, x0, x1, top) {   // rangée de piques le long du haut d'une corniche
  g.fillStyle = '#7a63c8';
  for (let x = x0; x < x1; x += 14) { g.beginPath(); g.moveTo(x, top + GOUF.PIQUES); g.lineTo(x + 7, top - 1); g.lineTo(x + 14, top + GOUF.PIQUES); g.closePath(); g.fill(); }
}
function gouffreBloc(g, x0, x1, y) {
  if (x1 <= x0) return;
  g.fillStyle = '#2b2050'; g.fillRect(x0, y, x1 - x0, GOUF.EP);
  g.fillStyle = '#4a3a86'; g.fillRect(x0, y, x1 - x0, 3);
  g.fillStyle = '#1a1232'; g.fillRect(x0, y + GOUF.EP - 4, x1 - x0, 4);
  for (let x = x0 + 12; x < x1 - 4; x += 26) g.fillRect(x, y + 6, 2, 10);
  gouffrePiques(g, x0, x1, y);
}
function gouffreChauveSouris(g, b, t) {
  const x = b.x, y = b.by, bat = Math.sin(t * 16 + b.ph) > 0 ? 1 : -1;
  tnHalo(g, x, y, 40, '255,90,120', 0.18);
  g.fillStyle = '#0e0720'; g.beginPath();
  g.moveTo(x, y - 4); g.lineTo(x - 26, y - 8 * bat - 6); g.lineTo(x - 18, y + 2); g.lineTo(x - 11, y - 1); g.lineTo(x - 6, y + 6); g.lineTo(x, y + 2);
  g.lineTo(x + 6, y + 6); g.lineTo(x + 11, y - 1); g.lineTo(x + 18, y + 2); g.lineTo(x + 26, y - 8 * bat - 6); g.closePath(); g.fill();
  g.strokeStyle = '#6b47d6'; g.lineWidth = 1.5; g.stroke();
  tnDisc(g, x, y, 7, '#0e0720'); tnRect(g, x - 5, y - 10, 3, 5, '#0e0720'); tnRect(g, x + 2, y - 10, 3, 5, '#0e0720');
  tnRect(g, x - 4, y - 2, 3, 3, '#ff4a5e'); tnRect(g, x + 1, y - 2, 3, 3, '#ff4a5e');
}
function gouffreJoueur(g, a, t) {
  const x = a.x, y = GOUF.PY, c = a.couleur, pench = tnClamp(a.vx / GOUF.LAT, -1, 1);
  if (a.inv > 0 && Math.floor(t * 14) % 2 === 0) return;
  // le halo de la lanterne éclaire le puits autour
  tnHalo(g, x, y, 130, '255,196,100', 0.22);
  const flot = Math.sin(t * 20) * 1.5;
  // cape qui flotte vers le haut (on tombe)
  g.fillStyle = cDark(c, 0.3); g.beginPath(); g.moveTo(x - 9, y - 2); g.lineTo(x - 15 - pench * 4, y - 22 + flot); g.lineTo(x - 4, y - 14); g.lineTo(x, y - 26 - flot); g.lineTo(x + 5, y - 14); g.lineTo(x + 15 - pench * 4, y - 22 + flot); g.lineTo(x + 9, y - 2); g.closePath(); g.fill();
  tnDisc(g, x + pench * 2, y + 1, 9, c);
  tnDisc(g, x + pench * 2, y + 7, 7, '#f1cfae');
  tnRect(g, x + pench * 2 - 4, y + 5, 2, 3, '#1a1226'); tnRect(g, x + pench * 2 + 2, y + 5, 2, 3, '#1a1226');
  tnRect(g, x + pench * 2 - 3, y + 10, 6, 2, '#a55');   // bouche ouverte : « aaaah »
  // lanterne agrippée au-dessus de la tête
  tnRect(g, x + 12, y - 12, 8, 9, '#7a4a1e'); tnRect(g, x + 13, y - 11, 6, 7, '#ffe9a0'); tnRect(g, x + 15, y - 9, 2, 3, '#ff9d3a');
  if (a.bouclier) {
    g.strokeStyle = 'rgba(190,235,255,' + (0.7 + 0.3 * Math.sin(t * 9)).toFixed(2) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 20, 0, 6.2832); g.stroke();
    tnHalo(g, x, y, 28, '150,210,255', 0.35);
  }
}
function gouffreDraw(a, g, tn) {
  const sy = wy => wy - a.depth + GOUF.PY;
  // fond : dégradé qui s'éclaircit quand on s'enfonce (la lueur du fond approche)
  const fond = g.createLinearGradient(0, 0, 0, 500); fond.addColorStop(0, '#0d0720'); fond.addColorStop(1, '#241349');
  g.fillStyle = fond; g.fillRect(0, 0, 800, 500);
  // strates lointaines (parallaxe lente)
  for (let k = 0; k < 14; k++) {
    const y = ((k * 53 - a.depth * 0.3) % 742 + 742) % 742 - 120;
    g.fillStyle = 'rgba(120,90,220,0.07)'; g.fillRect(GOUF.L, y, GOUF.R - GOUF.L, 3 + (k % 3));
  }
  for (let k = 0; k < 18; k++) {   // étoiles de cristal dans le lointain
    const x = GOUF.L + tnHash(k, 3) * (GOUF.R - GOUF.L), y = ((tnHash(k, 4) * 900 - a.depth * 0.45) % 560 + 560) % 560 - 30;
    g.fillStyle = 'rgba(190,160,255,' + (0.25 + 0.2 * Math.sin(a.t * 3 + k)).toFixed(2) + ')'; g.fillRect(x, y, 3, 3);
  }
  gouffreParoi(g, a, -1); gouffreParoi(g, a, 1);
  // corniches, îlots
  for (const q of a.rangs) {
    const y = sy(q.y); if (y < -60 || y > 560) continue;
    if (q.k === 'corniche') { gouffreBloc(g, 0, q.g0, y); gouffreBloc(g, q.g1, 800, y); tnHalo(g, (q.g0 + q.g1) / 2, y + 10, 70, '120,90,255', 0.12); }
    else {
      tnHalo(g, (q.x0 + q.x1) / 2, y + 12, 90, '120,90,255', 0.14);
      gouffreBloc(g, q.x0, q.x1, y);
      g.fillStyle = '#2b2050'; g.beginPath(); g.moveTo(q.x0 + 6, y + GOUF.EP); g.lineTo((q.x0 + q.x1) / 2, y + GOUF.EP + 24); g.lineTo(q.x1 - 6, y + GOUF.EP); g.closePath(); g.fill();   // pointe sous l'îlot
    }
  }
  for (const o of a.orbs) {
    const y = sy(o.y), f = 1 + 0.12 * Math.sin(o.ph * 5);
    tnHalo(g, o.x, y, 54, '150,215,255', 0.55);
    tnDisc(g, o.x, y, 11 * f, '#e8f7ff'); tnDisc(g, o.x - 3, y - 3, 4, '#fff');
    g.strokeStyle = '#7fc4ff'; g.lineWidth = 2; g.beginPath(); g.arc(o.x, y, 11 * f, 0, 6.2832); g.stroke();
    g.fillStyle = '#7fc4ff'; g.beginPath(); g.arc(o.x + 2, y, 6, -1.2, 1.2); g.arc(o.x - 1, y, 5, 1.2, -1.2, true); g.closePath(); g.fill();   // petit croissant
  }
  for (const b of a.bats) { const y0 = b.y; b.by = b.by === undefined ? b.y : b.by; const gb = { x: b.x, by: sy(b.by), ph: b.ph }; gouffreChauveSouris(g, gb, a.t); }
  // poussières filantes : donnent la sensation de vitesse
  g.fillStyle = 'rgba(200,180,255,0.35)';
  for (const d of a.dust) {
    const y = ((d.y - a.depth * d.z) % 520 + 520) % 520 - 10, len = 4 + a.v * 0.03 * d.z;
    g.fillRect(d.x, y, 2, len);
  }
  gouffreJoueur(g, a, a.t);
  // atterrissage : le fond du puits monte (un lac sombre qui luit)
  const k = (a.t - (GOUF.DUREE - 2.1)) / 2.1;
  if (k > 0) {
    const y = 560 - tnClamp(k, 0, 1) * 440;
    const lac = g.createLinearGradient(0, y, 0, 500); lac.addColorStop(0, '#6b47d6'); lac.addColorStop(0.15, '#2a1860'); lac.addColorStop(1, '#0c0720');
    g.fillStyle = lac; g.fillRect(0, y, 800, 520 - y);
    tnHalo(g, 400, y, 420, '170,130,255', 0.35);
    for (let x = 0; x < 800; x += 20) { g.fillStyle = 'rgba(220,200,255,0.5)'; g.fillRect(x + (Math.sin(a.t * 3 + x) * 4), y + 4 + (x % 3) * 3, 10, 2); }
  }
}
function gouffreHud(a, ctx, tn) {
  // barre de profondeur à droite : la boule dorée descend vers le fond
  const p = gouffreProg(a), x = TN.W - 22, y0 = 56, y1 = TN.H - 24;
  ctx.save(); ctx.fillStyle = 'rgba(6,3,14,0.55)'; ctx.fillRect(x - 5, y0 - 6, 10, y1 - y0 + 12);
  ctx.fillStyle = 'rgba(190,160,255,0.35)'; ctx.fillRect(x - 2, y0, 4, y1 - y0);
  ctx.fillStyle = '#ffd76b'; ctx.beginPath(); ctx.arc(x, y0 + (y1 - y0) * p, 8, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2; ctx.stroke();
  if (a.bouclier) { ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; tnTexte(ctx, '🌙 bouclier prêt', 14, 56, '#bfe9ff'); }
  ctx.restore();
}

TN_ACTS[1] = {
  num: 'II', nom: 'Le Gouffre',
  sous: 'Le sol a cédé. Il va falloir tomber avec classe.',
  get tips() { return [(tnTactile() ? 'Joystick à gauche ou à droite' : '← →') + ' pour glisser dans le vide. Passe entre les dents de pierre et évite les chauves-souris 🦇.', 'Un éclat de lune 🌙 te protège d\'un coup. Ça va de plus en plus vite\u00a0!']; },
  init: gouffreInit, step: gouffreStep, onHit: gouffreOnHit, pos: a => ({ x: a.x, y: GOUF.PY }), draw: gouffreDraw,
  hud: a => '⬇ ' + Math.round(a.depth / 12) + ' m', drawHud: gouffreHud
};
