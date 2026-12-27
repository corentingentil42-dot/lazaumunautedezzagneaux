/* ============================================================
   js/minijeux/tenebres-lanterne.js — Ténèbres, acte I « La Lanterne » : crypte dans le noir, 6 lucioles à ramasser, Ombres qui chassent.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ACTE I — LA LANTERNE (inspirations : Pac-Man dans le noir, Luigi's Mansion, les yeux dans l'obscurité de tous les films d'horreur).
   Une crypte (un seul écran). Tout est noir sauf un disque de lumière autour de ta lanterne, qui FAIBLIT avec le temps.
   - 6 lucioles ✨ à ramasser : elles brillent de loin (ce sont des balises) et rallument ta lanterne.
   - des Ombres rôdent : on ne voit leur corps que dans la lumière, mais leurs YEUX sont toujours visibles, blancs au repos, ROUGES quand
     elles te chassent. Elles te chassent à vue (rayon LAN.CHASSE), puis lâchent l'affaire si tu t'éloignes. Elles accélèrent à chaque luciole
     ramassée, et une 4e Ombre se réveille à la 3e luciole. Les piliers bloquent tout le monde : tourne autour pour les semer.
   - touché = une lanterne en moins ; les Ombres proches sont étourdies un instant et tu es invulnérable ~2,5 s.
   Tout se règle dans LAN (vitesses en pixels par SECONDE, monde de 800 × 500). Logique (lanterneStep) séparée du dessin (lanterneDraw).
   ===================================================================== */
const LAN = {
  W: 800, H: 500, MUR: 26,
  R_J: 11, V_J: 205,                        // joueur : rayon, vitesse
  R_O: 16, V_ERRE: 55, V_CHASSE0: 105, V_CHASSE_PAR_LUCIOLE: 13, V_CHASSE_MAX: 165,   // ombres
  CHASSE: 165, ABANDON: 250, ABANDON_T: 1.4,  // rayon de détection, rayon d'abandon, délai d'abandon
  LUCIOLES: 6, R_LUCIOLE: 28,
  LUM_MAX: 150, LUM_MIN: 95, LUM_FUITE: 2.0, LUM_GAIN: 22,   // rayon de lumière (monde) : max, min, perte par seconde, gain par luciole
  INV: 2.5, ETOURDI: 1.7, REVEIL: 1.4
};
const LAN_PILIERS = [
  { x: 215, y: 150, r: 21 }, { x: 405, y: 108, r: 21 }, { x: 600, y: 160, r: 21 }, { x: 140, y: 345, r: 21 },
  { x: 330, y: 312, r: 23 }, { x: 520, y: 348, r: 21 }, { x: 665, y: 345, r: 21 }, { x: 405, y: 425, r: 21 }
];
const LAN_COINS = [{ x: 95, y: 95 }, { x: 705, y: 95 }, { x: 705, y: 405 }, { x: 95, y: 405 }];

function lanPousser(o, rayon) {   // sort un personnage (cercle) des piliers
  for (const p of LAN_PILIERS) {
    const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy), m = p.r + rayon;
    if (d < m) { const k = d > 0.001 ? m / d : 1; o.x = d > 0.001 ? p.x + dx * k : p.x + m; o.y = d > 0.001 ? p.y + dy * k : p.y; }
  }
  o.x = tnClamp(o.x, LAN.MUR + rayon, LAN.W - LAN.MUR - rayon);
  o.y = tnClamp(o.y, LAN.MUR + rayon + 6, LAN.H - LAN.MUR - rayon);
}
function lanCible(a, o, rnd) {   // un point où errer (jamais dans un pilier)
  for (let i = 0; i < 12; i++) {
    const x = 70 + rnd() * 660, y = 70 + rnd() * 360;
    if (!LAN_PILIERS.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 38)) { o.tx = x; o.ty = y; return; }
  }
  o.tx = 400; o.ty = 250;
}
function lanVitesseChasse(a) { return Math.min(LAN.V_CHASSE_MAX, LAN.V_CHASSE0 + LAN.V_CHASSE_PAR_LUCIOLE * a.got); }

/* ---------- le sol de la crypte, dessiné une seule fois ---------- */
function lanSol(rnd) {
  const c = document.createElement('canvas'); c.width = TN.LW; c.height = TN.LH;
  const g = c.getContext('2d');
  g.fillStyle = '#17112e'; g.fillRect(0, 0, 400, 250);
  for (let ty = 0; ty < 250; ty += 20) for (let tx = 0; tx < 400; tx += 20) {
    const v = rnd();
    g.fillStyle = v < 0.22 ? '#1c1537' : v < 0.46 ? '#150f2b' : v < 0.6 ? '#1f173d' : '#181231';
    g.fillRect(tx, ty, 20, 20);
    g.fillStyle = '#0e0a20'; g.fillRect(tx, ty, 20, 1); g.fillRect(tx, ty, 1, 20);
    g.fillStyle = 'rgba(130,100,215,0.08)'; g.fillRect(tx + 1, ty + 1, 18, 1); g.fillRect(tx + 1, ty + 1, 1, 18);
    if (rnd() < 0.2) {   // fissure
      let x = tx + 3 + ((rnd() * 12) | 0), y = ty + 3 + ((rnd() * 6) | 0); g.fillStyle = '#0a0717';
      for (let i = 0; i < 7; i++) { g.fillRect(x, y, 1, 1); x += rnd() < 0.5 ? 1 : 0; y += 1 + (rnd() < 0.3 ? 1 : 0); if (rnd() < 0.3) x -= 1; }
    }
    if (rnd() < 0.25) { g.fillStyle = 'rgba(95,75,160,0.5)'; g.fillRect(tx + 2 + ((rnd() * 14) | 0), ty + 2 + ((rnd() * 14) | 0), 1, 1); }
  }
  // grand cercle runique au centre
  const cx = 200, cy = 125;
  for (let i = 0; i < 160; i++) {
    const an = i / 160 * 6.2832;
    for (const rr of [50, 46]) { g.fillStyle = (i % 5 === 0 && rr === 50) ? '#4a3a96' : '#2d2266'; g.fillRect(Math.round(cx + Math.cos(an) * rr), Math.round(cy + Math.sin(an) * rr * 0.82), 1, 1); }
    if (i % 20 === 0) { g.fillStyle = '#5a47b8'; g.fillRect(Math.round(cx + Math.cos(an) * 54), Math.round(cy + Math.sin(an) * 54 * 0.82) - 1, 2, 3); }
  }
  // murs de la crypte
  const M = LAN.MUR / 2;
  const mur = (x, y, w, h) => { g.fillStyle = '#0b0717'; g.fillRect(x, y, w, h); };
  mur(0, 0, 400, M); mur(0, 250 - M, 400, M); mur(0, 0, M, 250); mur(400 - M, 0, M, 250);
  g.fillStyle = '#1d1538';
  for (let x = 0; x < 400; x += 16) { g.fillRect(x, M - 2, 1, 2); g.fillRect(x + 8, 3, 1, M - 5); g.fillRect(x, 250 - M, 1, 2); g.fillRect(x + 8, 250 - M + 3, 1, M - 5); }
  for (let y = 0; y < 250; y += 12) { g.fillRect(M - 2, y, 2, 1); g.fillRect(400 - M, y, 2, 1); }
  g.fillStyle = '#3b2d6b'; g.fillRect(M, M, 400 - 2 * M, 1); g.fillRect(M, M, 1, 250 - 2 * M);
  g.fillStyle = '#07040f'; g.fillRect(M, 250 - M - 1, 400 - 2 * M, 1); g.fillRect(400 - M - 1, M, 1, 250 - 2 * M);
  // toiles d'araignée dans les coins
  g.fillStyle = 'rgba(190,175,230,0.35)';
  for (let i = 0; i < 16; i++) { g.fillRect(M + i, M + ((i * i / 16) | 0), 1, 1); g.fillRect(400 - M - i, M + ((i * i / 16) | 0), 1, 1); }
  return c;
}

/* ---------- logique ---------- */
function lanterneInit(a, rnd, tn) {
  a.t = 0; a.px = 400; a.py = 232; a.dir = { x: 0, y: 1 }; a.marche = 0;
  a.inv = 0; a.got = 0; a.light = LAN.LUM_MAX; a.rnd = rnd; a.banner = null;
  a.vers = [];
  for (let essais = 0; a.vers.length < LAN.LUCIOLES && essais < 800; essais++) {
    const x = 75 + rnd() * 650, y = 75 + rnd() * 350;
    if (Math.hypot(x - a.px, y - a.py) < 150) continue;
    if (LAN_PILIERS.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 38)) continue;
    if (LAN_COINS.slice(0, 3).some(c => Math.hypot(c.x - x, c.y - y) < 110)) continue;
    if (a.vers.some(v => Math.hypot(v.ax - x, v.ay - y) < 150)) continue;
    a.vers.push({ ax: x, ay: y, x, y, ph: rnd() * 6.28 });
  }
  a.ombres = LAN_COINS.slice(0, 3).map((c, i) => { const o = { x: c.x, y: c.y, etat: 'erre', ph: rnd() * 6.28, t: 0, abandon: 0, vers: 0, aboie: 0 }; lanCible(a, o, rnd); return o; });
  a.mist = []; for (let i = 0; i < 9; i++) a.mist.push({ x: rnd() * 800, y: 40 + rnd() * 420, r: 50 + rnd() * 60, v: 6 + rnd() * 8 });
  a.sol = lanSol(tnRng(2013));
  a.dk = document.createElement('canvas'); a.dk.width = TN.LW; a.dk.height = TN.LH;
  const perso = (typeof PERSONNAGES !== 'undefined' && PERSONNAGES.find(p => p.id === state.persoActif)) || null;
  a.couleur = (perso && perso.couleur) || '#2f5aa8';
}
function lanterneStep(a, dt, keys, tn) {
  a.t += dt;
  const d = tnDir(keys);
  a.enMarche = !!(d.x || d.y);
  if (d.x || d.y) {
    const l = Math.hypot(d.x, d.y);
    a.px += d.x / l * LAN.V_J * dt; a.py += d.y / l * LAN.V_J * dt;
    a.dir = { x: d.x / l, y: d.y / l }; a.marche += dt;
  }
  const j = { x: a.px, y: a.py }; lanPousser(j, LAN.R_J); a.px = j.x; a.py = j.y;
  a.light = Math.max(LAN.LUM_MIN, a.light - LAN.LUM_FUITE * dt);
  a.inv = Math.max(0, a.inv - dt);
  if (a.banner) a.banner.t -= dt;
  // lucioles
  for (const v of a.vers) {
    v.ph += dt; v.x = v.ax + Math.cos(v.ph * 0.9) * 10; v.y = v.ay + Math.sin(v.ph * 1.3) * 7;
  }
  for (let i = a.vers.length - 1; i >= 0; i--) {
    const v = a.vers[i];
    if (Math.hypot(v.x - a.px, v.y - a.py) < LAN.R_LUCIOLE) {
      a.vers.splice(i, 1); a.got++;
      a.light = Math.min(LAN.LUM_MAX, a.light + LAN.LUM_GAIN);
      Snd.play('coin'); tnBurst(tn, v.x, v.y, 18, '#ffe27a', 180, 0.7, 2);
      if (a.got === 3) {   // la 4e Ombre se réveille dans le dernier coin libre
        const c = LAN_COINS[3], o = { x: c.x, y: c.y, etat: 'reveil', t: 0, ph: a.rnd() * 6.28, abandon: 0, vers: 0, aboie: 0 };
        lanCible(a, o, a.rnd); a.ombres.push(o);
        a.banner = { text: 'Une Ombre de plus s\'éveille…', t: 2.6 }; Snd.play('wrong');
      } else if (a.got === 5) { a.banner = { text: 'Plus qu\'une luciole !', t: 1.8, col: '#ffe27a' }; }
      if (a.got >= LAN.LUCIOLES) return 'win';
    }
  }
  // ombres
  let touche = false;
  for (const o of a.ombres) {
    o.ph += dt; o.t += dt;
    const dj = Math.hypot(a.px - o.x, a.py - o.y);
    if (o.etat === 'reveil') { if (o.t > LAN.REVEIL) { o.etat = 'erre'; o.t = 0; } continue; }
    if (o.etat === 'etourdi') { if (o.t > LAN.ETOURDI) { o.etat = 'erre'; o.t = 0; } continue; }
    if (o.etat === 'erre') {
      if (dj < LAN.CHASSE) { o.etat = 'chasse'; o.t = 0; o.abandon = 0; o.aboie = 0.5; Snd.play('blip'); }
      else {
        const dx = o.tx - o.x, dy = o.ty - o.y, dd = Math.hypot(dx, dy);
        if (dd < 12 || o.t > 5) { lanCible(a, o, a.rnd); o.t = 0; }
        else { o.x += dx / dd * LAN.V_ERRE * dt; o.y += dy / dd * LAN.V_ERRE * dt; }
      }
    } else if (o.etat === 'chasse') {
      if (o.aboie > 0) o.aboie -= dt;
      if (dj > LAN.ABANDON) o.abandon += dt; else o.abandon = 0;
      if (o.abandon > LAN.ABANDON_T) { o.etat = 'erre'; o.t = 0; lanCible(a, o, a.rnd); }
      else {
        const v = lanVitesseChasse(a) * (o.aboie > 0 ? 0.35 : 1);
        const wob = Math.sin(o.ph * 3) * 0.25;   // un peu de zigzag : elles ne restent pas collées derrière un pilier
        const ax = (a.px - o.x) / (dj || 1), ay = (a.py - o.y) / (dj || 1);
        o.x += (ax - ay * wob) * v * dt; o.y += (ay + ax * wob) * v * dt;
      }
    }
    lanPousser(o, LAN.R_O);
    if (a.inv <= 0 && dj < LAN.R_O + LAN.R_J - 4) touche = true;
  }
  return touche ? 'hit' : null;
}
function lanterneOnHit(a, tn) {
  a.inv = LAN.INV;
  for (const o of a.ombres) {
    const dx = o.x - a.px, dy = o.y - a.py, d = Math.hypot(dx, dy) || 1;
    if (d < 190 && o.etat !== 'reveil') { o.etat = 'etourdi'; o.t = 0; o.x += dx / d * 70; o.y += dy / d * 70; lanPousser(o, LAN.R_O); }
  }
  a.banner = null;
}

/* ---------- dessin ---------- */
function lanPilier(g, p) {
  const x = p.x, y = p.y, r = p.r, h = 36;
  tnEll(g, x + 5, y + 3, r + 4, r * 0.55, 'rgba(0,0,0,0.4)');
  tnRect(g, x - r, y - h, r * 2, h, '#2f2650');
  tnRect(g, x - r, y - h, r * 0.7, h, '#41366c');
  tnRect(g, x + r * 0.45, y - h, r * 0.55, h, '#211a3b');
  for (let k = 0; k < 3; k++) tnRect(g, x - r, y - h + 9 + k * 11, r * 2, 2, '#1a1330');
  tnRect(g, x - 3, y - h + 15, 6, 2, '#6f58c8'); tnRect(g, x - 1, y - h + 13, 2, 6, '#6f58c8');   // petite rune
  tnEll(g, x, y, r, r * 0.55, '#2a2147');
  tnEll(g, x, y - h, r, r * 0.55, '#4f4284'); tnEll(g, x, y - h, r * 0.68, r * 0.37, '#3b3064');
}
function lanBlob(col, k, phase) {   // le corps d'une Ombre en pixel art (4 images de « drap qui ondule »), mis en cache
  return daPixeliser('ombre:' + col + ':' + k + ':' + phase, 26, 26, g => {
    g.translate(13, 17); g.scale(0.5 * k, 0.5 * k);
    g.fillStyle = col; g.beginPath();
    g.moveTo(-14, 10); g.quadraticCurveTo(-19, -24, 0, -27); g.quadraticCurveTo(19, -24, 14, 10);
    for (let i = 0; i <= 4; i++) g.lineTo(14 - i * 7, 10 + (i % 2 ? 7 : -1) + Math.sin(phase * 1.571 + i * 1.3) * 3);
    g.closePath(); g.fill();
  }, false);
}
function lanOmbreCorps(g, o, t) {
  tnEll(g, o.x, o.y + 12, 16, 6, 'rgba(0,0,0,0.4)');
  const chasse = o.etat === 'chasse', y = o.y + Math.sin(o.ph * 3) * 1.5, ph = Math.floor(t * 6 + o.ph) & 3;
  daPose(g, lanBlob(chasse ? '#b0384f' : '#6b47d6', 1.2, ph), o.x, y - 6, 2);
  daPose(g, lanBlob(o.etat === 'etourdi' ? '#2a2552' : '#150a30', 1.04, ph), o.x, y - 6, 2);
}
function lanOmbreYeux(g, o, t) {
  const x = Math.round(o.x / 2) * 2, y = Math.round((o.y - 10 + Math.sin(o.ph * 3) * 1.5) / 2) * 2;
  const oeil = (sx, h, col) => { tnRect(g, x + sx - 4, y - h / 2, 8, h, col); if (h > 4) { tnRect(g, x + sx - 2, y - h / 2 - 2, 4, 2, col); tnRect(g, x + sx - 2, y + h / 2, 4, 2, col); } };
  if (o.etat === 'reveil') {   // les yeux s'ouvrent peu à peu
    const k = Math.min(1, o.t / LAN.REVEIL); g.globalAlpha = 0.3 + 0.7 * k;
    const h = 2 + Math.round(k * 3) * 2; oeil(-8, h, '#fff'); oeil(8, h, '#fff'); g.globalAlpha = 1; return;
  }
  if (o.etat === 'etourdi') {   // yeux en croix : étourdie
    for (const sx of [-8, 8]) for (const [dx, dy] of [[-4, -4], [2, -4], [-2, -2], [0, -2], [-2, 0], [0, 0], [-4, 2], [2, 2]]) tnRect(g, x + sx + dx, y + dy, 2, 2, '#c9c0ee');
    return;
  }
  const chasse = o.etat === 'chasse', col = chasse ? '#ff4a5e' : '#f3eeff';
  const h = !chasse && Math.sin(o.ph * 0.9) > 0.985 ? 2 : 8;
  if (chasse) { tnHalo(g, x - 8, y, 18, '255,60,80', 0.5); tnHalo(g, x + 8, y, 18, '255,60,80', 0.5); }
  oeil(-8, h, col); oeil(8, h, col);
  if (h > 2) { tnRect(g, x - 8, y - 2, 2, 2, '#fff'); tnRect(g, x + 8, y - 2, 2, 2, '#fff'); }
}
function lanJoueur(g, a, t) {
  const x = a.px, y = a.py, c = a.couleur;
  if (a.inv > 0 && Math.floor(a.t * 14) % 2 === 0) return;   // clignote quand il est invulnérable
  const dir = Math.abs(a.dir.x) > Math.abs(a.dir.y) ? (a.dir.x < 0 ? 'left' : 'right') : (a.dir.y < 0 ? 'up' : 'down');
  tnEll(g, x, y + 10, 14, 5, 'rgba(0,0,0,0.4)');
  if (!daPerso(g, state.persoActif, x, y + 12, 56, dir, Math.floor(a.marche * 8), !!a.enMarche)) { tnRect(g, x - 9, y - 20, 18, 30, c); tnDisc(g, x, y - 24, 9, '#f1cfae'); }
  // la lanterne, tenue du côté où on regarde
  const lx = Math.round((x + (a.dir.x >= 0 ? 14 : -14)) / 2) * 2, ly = Math.round((y - 2 + Math.sin(a.t * 6)) / 2) * 2;
  tnRect(g, lx - 6, ly - 10, 12, 18, OUT); tnRect(g, lx - 2, ly - 14, 4, 4, '#ffd76b');
  tnRect(g, lx - 4, ly - 8, 8, 14, '#c58f52'); tnRect(g, lx - 4, ly - 4, 8, 8, '#ffe9a0'); tnRect(g, lx - 2, ly - 2, 4, 6, '#ff9d3a');
}
function lanterneDraw(a, g, tn) {
  g.fillStyle = '#05030c'; g.fillRect(0, 0, 800, 500);
  g.drawImage(a.sol, 0, 0, 800, 500);
  // pierre tombale (clin d'œil : l'heure du vol du cookie)
  daCadre(g, 62, 232, 44, 40, '#4a3e78', 2); tnRect(g, 66, 236, 36, 2, '#6f5cb0');
  daTexte(g, 'R.I.P', 84, 246, '#c9b8f5', 2, { contour: false }); daTexte(g, '22h13', 84, 260, '#c9b8f5', 2, { contour: false });
  // brume
  for (const m of a.mist) { const x = (m.x + a.t * m.v) % 900 - 50; tnHalo(g, x, m.y, m.r, '150,120,255', 0.05); }
  // objets triés par hauteur (profondeur)
  const objs = [];
  for (const p of LAN_PILIERS) objs.push({ y: p.y, f: () => lanPilier(g, p) });
  for (const o of a.ombres) objs.push({ y: o.y, f: () => lanOmbreCorps(g, o, a.t) });
  objs.push({ y: a.py, f: () => lanJoueur(g, a, a.t) });
  objs.sort((u, v) => u.y - v.y); objs.forEach(o => o.f());
  // l'obscurité : un grand rideau noir percé d'un disque de lumière
  const dk = a.dk.getContext('2d');
  dk.setTransform(0.5, 0, 0, 0.5, 0, 0);
  dk.globalCompositeOperation = 'source-over'; dk.clearRect(0, 0, 800, 500);
  dk.fillStyle = 'rgba(3,1,10,0.965)'; dk.fillRect(0, 0, 800, 500);
  dk.globalCompositeOperation = 'destination-out';
  const R = a.light * (1 + 0.025 * Math.sin(a.t * 13) + 0.015 * Math.sin(a.t * 31));
  const trou = (x, y, r, a0) => {   // la lumière en paliers nets (comme des cercles dessinés en pixels), plus de dégradé flou
    for (const [k, v] of [[1, 0.3], [0.84, 0.4], [0.68, 0.55], [0.52, 1]]) daDisque(dk, x, y, r * k, 'rgba(0,0,0,' + (a0 * v).toFixed(3) + ')');
  };
  trou(a.px + (a.dir.x >= 0 ? 8 : -8), a.py - 2, R, 1);
  for (const v of a.vers) trou(v.x, v.y, 42, 0.85);
  dk.globalCompositeOperation = 'source-over';
  g.drawImage(a.dk, 0, 0, 800, 500);
  // chaleur de la lanterne
  tnHalo(g, a.px + (a.dir.x >= 0 ? 12 : -12), a.py + 2, R * 0.85, '255,190,90', 0.16);
  // lucioles (au-dessus de l'obscurité : ce sont des balises)
  for (const v of a.vers) {
    const f = 0.7 + 0.3 * Math.sin(v.ph * 6);
    tnHalo(g, v.x, v.y, 36, '255,226,122', 0.55 * f);
    tnRect(g, v.x - 2, v.y - 2, 4, 4, '#fff6c8'); tnRect(g, v.x - 1, v.y - 4, 2, 2, '#ffe27a'); tnRect(g, v.x - 4, v.y - 1, 2, 2, '#ffe27a');
    if (Math.floor(v.ph * 5) % 3 === 0) { tnRect(g, v.x - 1, v.y - 8, 2, 2, '#fff6c8'); tnRect(g, v.x - 1, v.y + 6, 2, 2, '#fff6c8'); }
  }
  for (const o of a.ombres) lanOmbreYeux(g, o, a.t);
}
function lanterneHud(a, ctx, tn) {
  // jauge de lumière (en bas à droite)
  const k = (a.light - LAN.LUM_MIN) / (LAN.LUM_MAX - LAN.LUM_MIN);
  daJauge(ctx, TN.W - 156, TN.H - 28, 140, 12, Math.max(0.04, k), k > 0.4 ? '#ffd23f' : '#ff8a5a');
  daTexte(ctx, 'LUMIÈRE', TN.W - 86, TN.H - 46, '#ffe9a0', 2);
}

TN_ACTS[0] = {
  num: 'I', nom: 'La Lanterne',
  sous: 'Dans la crypte, on ne voit que ce qu\'on éclaire.',
  tips: ['Ramasse les 6 lucioles ✨ : elles brillent de loin et rallument ta lanterne.', 'Les yeux dans le noir, ce sont des Ombres : blancs au calme, ROUGES quand elles te chassent. Tourne autour des piliers pour les semer !'],
  init: lanterneInit, step: lanterneStep, onHit: lanterneOnHit, pos: a => ({ x: a.px, y: a.py }), draw: lanterneDraw,
  hud: a => '✨ ' + a.got + ' / ' + LAN.LUCIOLES, drawHud: lanterneHud
};
