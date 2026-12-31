/* ============================================================
   js/finale/boss.js — Le combat contre Grizonnet, façon Mario contre Bowser : 3 phases (le cours, les chemins qui s'écroulent, le mode géant + la bande à la rescousse).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   RÉGLAGES : tout est dans BS. La logique (bsInit / bsStep) ne touche jamais au dessin (bsDraw) : elle se teste sans navigateur.
   Phase 0 « Le Cours Magistral » : craies en cloche et « 67 » qui roulent ; on ne peut le toucher (sur la tête) que pendant sa démonstration. 3 coups.
   Phase 1 « Les Chemins » : le sol s'écroule par morceaux (jamais deux voisins, on peut toujours sauter), il redescend faire une démonstration. 3 coups.
   Phase 2 « Mode Maths Expert » : géant, ondes de choc à sauter ; on attrape les 13 bulles des potes (chacun frappe), puis on saute sur la sonnette.
   Pensé pour tout le monde : gros cœurs, sauts généreux (marge après le bord, saut retenu), une défaite = un cœur de plus et des attaques plus lentes,
   et au bout de 3 défaites sur la même phase on peut laisser la bande la finir (finale.js).
   ===================================================================== */
const BS = {
  W: 800, H: 500, SOL: 430, G: 1900, SAUT: 820, VIT: 270, COEURS: 5,
  PV: 3, CASES: 8, CASE_L: 100, BORD: 30
};

function bsAides() { return PERSONNAGES.filter(p => p.id !== 'coco').map(p => p.id); }

function bsInit(phase, aide, seed) {
  const b = {
    phase, aide: Math.min(3, aide || 0), t: 0, rnd: tnRng(seed || 7),
    j: { x: 120, y: BS.SOL, vx: 0, vy: 0, sol: true, coyote: 0, memo: 0, dir: 'right', inv: 1.2, pas: 0, bouge: false },
    boss: { x: 620, y: BS.SOL, w: 74, h: 150, pv: BS.PV, etat: 'marche', t: 1.2, inv: 0, dir: -1, cible: 560, tour: 0, texte: '', secoue: 0 },
    coeurs: BS.COEURS + Math.min(3, aide || 0), projectiles: [], cases: [], alerteT: 1.5, chuteT: 2.6, bulles: [], restants: [], pris: 0, bulleT: 1.2,
    attaques: [], cloche: null, mort: false, fini: false, ev: [], banniere: null
  };
  b.lent = 1 - 0.1 * b.aide;
  for (let i = 0; i < BS.CASES; i++) b.cases.push({ etat: 'ok', t: 0 });
  if (phase === 1) { const o = b.boss; o.y = 215; o.etat = 'vole'; o.t = 3.6; o.x = 560; }
  if (phase === 2) {
    const o = b.boss; o.x = 672; o.w = 150; o.h = 262; o.etat = 'attend'; o.t = 2.2;
    const l = bsAides();
    for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(b.rnd() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
    b.restants = l; b.total = l.length;
  }
  return b;
}

function bsCaseEn(x) { return Math.max(0, Math.min(BS.CASES - 1, Math.floor(x / BS.CASE_L))); }
function bsSolSous(b, x) {   // (marge de BS.BORD de chaque côté : un pied qui dépasse à peine dans le vide tient encore)
  return b.phase !== 1 || b.cases[bsCaseEn(x)].etat !== 'vide' || b.cases[bsCaseEn(x - BS.BORD)].etat !== 'vide' || b.cases[bsCaseEn(x + BS.BORD)].etat !== 'vide';
}

function bsBlesse(b, de) {
  const j = b.j;
  if (j.inv > 0 || b.mort) return false;
  b.coeurs--; j.inv = 1.6; j.vy = -420; j.vx = (j.x < de ? -1 : 1) * 260; j.sol = false;
  b.ev.push({ t: 'hurt' });
  if (b.coeurs <= 0) { b.mort = true; b.ev.push({ t: 'mort' }); }
  return true;
}
function bsProjectile(b, p) { b.projectiles.push(Object.assign({ t: 0, vx: 0, vy: 0, g: 0, alerte: 0 }, p)); }
function bsChiffre(b, x) {   // un 6 ou un 7 qui tombe du ciel, annoncé par une ombre
  bsProjectile(b, { type: 'chiffre', txt: b.rnd() < 0.5 ? '6' : '7', x: Math.max(30, Math.min(770, x)), y: 40, vy: 360 * b.lent, alerte: 0.8, r: 16 });
}
function bsDemo(b, duree) {
  const o = b.boss, d = FIN_HISTOIRE.boss.demos;
  o.etat = 'demo'; o.t = duree; o.texte = d[Math.floor(b.rnd() * d.length)];
  b.ev.push({ t: 'demo' });
}
function bsTouche(b) {   // il prend un coup
  const o = b.boss, l = FIN_HISTOIRE.boss.touche;
  o.pv--; o.inv = 1; o.secoue = 0.5; o.texte = l[Math.floor(b.rnd() * l.length)];
  b.ev.push({ t: 'stomp' });
  if (o.pv <= 0) { o.etat = 'vaincu'; o.t = 1.8; b.projectiles.length = 0; o.texte = FIN_HISTOIRE.boss.mission; }
}

function bsPasJoueur(b, dt, inp) {
  const j = b.j;
  const sens = (inp.droite ? 1 : 0) - (inp.gauche ? 1 : 0);
  if (j.inv < 1.3 || j.inv === 0) j.vx = sens * BS.VIT;   // juste après un choc on garde le recul un instant
  if (sens) j.dir = sens > 0 ? 'right' : 'left';
  j.bouge = !!sens && j.sol; j.pas += dt * 10;
  j.coyote = j.sol ? 0.12 : Math.max(0, j.coyote - dt);
  j.memo = inp.saut ? 0.15 : Math.max(0, j.memo - dt);
  if (j.memo > 0 && j.coyote > 0) { j.vy = -BS.SAUT; j.sol = false; j.coyote = 0; j.memo = 0; b.ev.push({ t: 'saut' }); }
  j.vy += BS.G * dt;
  const avant = j.y;
  j.x += j.vx * dt; j.y += j.vy * dt;
  const droite = b.phase === 2 ? 585 : 780;
  j.x = Math.max(b.gauche || 20, Math.min(droite, j.x));
  j.sol = false;
  if (j.vy >= 0 && avant <= BS.SOL + 1 && j.y >= BS.SOL && bsSolSous(b, j.x)) { j.y = BS.SOL; j.vy = 0; j.sol = true; }
  if (j.inv > 0) j.inv = Math.max(0, j.inv - dt);
  if (j.y > BS.H + 90) {   // tombé dans un trou : on revient sur un chemin qui tient
    const solides = []; for (let i = 0; i < BS.CASES; i++) if (b.cases[i].etat === 'ok') solides.push(i);
    const i = solides.length ? solides.reduce((m, k) => Math.abs(k - 3.5) < Math.abs(m - 3.5) ? k : m, solides[0]) : 3;
    b.cases[i] = { etat: 'ok', t: 0 };
    j.inv = 0; bsBlesse(b, j.x); j.x = i * BS.CASE_L + 50; j.y = BS.SOL - 170; j.vx = 0; j.vy = 0; j.inv = 2;
  }
  return avant;
}

// le joueur arrive-t-il par-dessus ? (sinon, le touche-t-il ?)
function bsContactBoss(b, avant) {
  const j = b.j, o = b.boss, haut = o.y - o.h;
  if (Math.abs(j.x - o.x) > o.w / 2 + 14) return null;
  if (j.vy > 0 && avant <= haut + 30 && j.y >= haut) return 'dessus';
  if (j.y > haut + 30 && j.y - 62 < o.y) return 'cote';
  return null;
}

function bsBossCours(b, dt, avant) {
  const o = b.boss, j = b.j;
  o.t -= dt;
  if (o.etat === 'marche') {
    const d = o.cible - o.x; o.x += Math.sign(d) * Math.min(Math.abs(d), 70 * dt); o.dir = j.x < o.x ? -1 : 1;
    if (o.t <= 0) { o.etat = 'prep'; o.t = 0.65; }
  } else if (o.etat === 'prep') {
    o.dir = j.x < o.x ? -1 : 1;
    if (o.t <= 0) {
      if (o.tour % 2 === 0) { o.etat = 'craies'; o.t = 1.3; o.n = 0; }
      else { o.etat = 'roule'; o.t = 1.5; bsProjectile(b, { type: 'rouleau', txt: b.rnd() < 0.5 ? '67' : '6,7', x: o.x + o.dir * 50, y: BS.SOL - 18, vx: o.dir * 215 * b.lent, r: 18 }); b.ev.push({ t: 'lance' }); }
    }
  } else if (o.etat === 'craies') {
    const faits = Math.min(3, Math.floor((1.3 - o.t) / 0.34) + 1);
    while (o.n < faits) {
      const T = 1.15 / b.lent, x0 = o.x + o.dir * 30, y0 = o.y - 118, but = Math.max(30, Math.min(770, j.x + [0, -110, 110][o.n])), G = 800 * b.lent * b.lent;
      bsProjectile(b, { type: 'craie', x: x0, y: y0, vx: (but - x0) / T, vy: (BS.SOL - 12 - y0 - 0.5 * G * T * T) / T, g: G, r: 9 });
      o.n++; b.ev.push({ t: 'lance' });
    }
    if (o.t <= 0) { o.tour++; o.etat = 'marche'; o.t = 1.3; o.cible = 430 + b.rnd() * 300; if (b.j.x > 420) o.cible = 120 + b.rnd() * 220; }
  } else if (o.etat === 'roule') {
    if (o.t <= 0) { o.tour++; bsDemo(b, 3.4 + b.aide * 0.4); }
  } else if (o.etat === 'demo') {
    if (o.t <= 0) { o.etat = 'marche'; o.t = 1.2; o.cible = o.x > 400 ? 300 + b.rnd() * 200 : 420 + b.rnd() * 200; }
  } else if (o.etat === 'mission') {
    if (o.t <= 0) { o.etat = 'marche'; o.t = 1.3; o.x = j.x < 400 ? 650 : 150; o.cible = o.x; b.ev.push({ t: 'pouf' }); }
  }
  o.h = o.etat === 'demo' ? 122 : 150;
  if (o.etat === 'mission' || o.etat === 'vaincu') return;
  const c = bsContactBoss(b, avant);
  if (c === 'dessus') {
    j.y = o.y - o.h; j.vy = -640;
    if (o.etat === 'demo') { bsTouche(b); if (o.pv > 0) { o.etat = 'mission'; o.t = 1.1; o.texte = FIN_HISTOIRE.boss.mission; j.vx = (j.x < o.x ? -1 : 1) * 200; } }
    else { b.ev.push({ t: 'pare' }); o.secoue = 0.3; }
  } else if (c === 'cote' && o.etat !== 'demo') bsBlesse(b, o.x);
}

function bsCasesQuiTombent(b, dt) {
  const o = b.boss;
  for (const c of b.cases) if (c.etat !== 'ok') {
    c.t -= dt;
    if (c.t <= 0) { if (c.etat === 'alerte') { c.etat = 'vide'; c.t = 1.5; b.ev.push({ t: 'crac' }); } else c.etat = 'ok'; }
  }
  b.alerteT -= dt;
  if (b.alerteT > 0) return;
  b.alerteT = 1.9 / b.lent;
  if (b.cases.filter(c => c.etat !== 'ok').length >= 2) return;
  const choix = [];
  for (let i = 0; i < BS.CASES; i++) {
    const voisinsOk = (i === 0 || b.cases[i - 1].etat === 'ok') && (i === BS.CASES - 1 || b.cases[i + 1].etat === 'ok');
    const sousBoss = o.etat !== 'vole' && bsCaseEn(o.x) === i;
    if (b.cases[i].etat === 'ok' && voisinsOk && !sousBoss) choix.push(i);
  }
  if (!choix.length) return;
  const ici = bsCaseEn(b.j.x);
  const i = choix.includes(ici) && b.rnd() < 0.35 ? ici : choix[Math.floor(b.rnd() * choix.length)];   // il vise souvent sous tes pieds
  b.cases[i] = { etat: 'alerte', t: 1.5 / b.lent };
}

function bsBossChemins(b, dt, avant) {
  const o = b.boss, j = b.j;
  if (o.etat !== 'vaincu') bsCasesQuiTombent(b, dt);
  o.t -= dt; o.dir = j.x < o.x ? -1 : 1;
  if (o.etat === 'vole') {
    const but = 400 + Math.sin(b.t * 0.8) * 280;
    o.x += (but - o.x) * Math.min(1, dt * 2); o.y = 215 + Math.sin(b.t * 2.4) * 8;
    b.chuteT -= dt;
    if (b.chuteT <= 0 && o.t > 0.8) { b.chuteT = 2 / b.lent; bsChiffre(b, j.x); }
    if (o.t <= 0) {   // il redescend, assez loin du joueur, sur un chemin qui tient
      const libres = [];
      for (let i = 0; i < BS.CASES; i++) if (b.cases[i].etat === 'ok' && Math.abs(i * 100 + 50 - j.x) >= 160) libres.push(i);
      const i = libres.length ? libres[Math.floor(b.rnd() * libres.length)] : (j.x < 400 ? 6 : 1);
      b.cases[i] = { etat: 'ok', t: 0 };
      o.etat = 'descend'; o.t = 0.9; o.de = { x: o.x, y: o.y }; o.vers = i * 100 + 50;
    }
  } else if (o.etat === 'descend') {
    const k = 1 - Math.max(0, o.t) / 0.9;
    o.x = o.de.x + (o.vers - o.de.x) * k; o.y = o.de.y + (BS.SOL - o.de.y) * k * k;
    if (o.t <= 0) { o.y = BS.SOL; bsDemo(b, 3.4 + b.aide * 0.4); }
  } else if (o.etat === 'demo') {
    if (o.t <= 0) { o.etat = 'monte'; o.t = 0.9; }
  } else if (o.etat === 'monte') {
    o.y += (215 - o.y) * Math.min(1, dt * 4);
    if (o.t <= 0) { o.etat = 'vole'; o.t = 3.4; b.chuteT = 1; }
  }
  o.h = o.etat === 'demo' ? 122 : 150;
  if (o.etat === 'vaincu') { o.y += (215 - o.y) * Math.min(1, dt * 2); return; }
  const c = bsContactBoss(b, avant);
  if (c === 'dessus') {
    j.y = o.y - o.h; j.vy = -640;
    if (o.etat === 'demo' || o.etat === 'descend') { bsTouche(b); if (o.pv > 0) { o.etat = 'monte'; o.t = 1.1; o.texte = FIN_HISTOIRE.boss.mission; } }
    else b.ev.push({ t: 'pare' });
  } else if (c === 'cote' && o.etat === 'vole') bsBlesse(b, o.x);
}

function bsBossGeant(b, dt) {
  const o = b.boss, j = b.j;
  o.t -= dt;
  if (b.pris < b.total) {
    if (o.etat === 'attend' && o.t <= 0) { o.etat = 'leve'; o.t = 0.8; }
    else if (o.etat === 'leve' && o.t <= 0) {
      o.etat = 'attend'; o.t = 2.9 / b.lent; o.secoue = 0.3; o.tour++;
      bsProjectile(b, { type: 'onde', x: 580, y: BS.SOL - 16, vx: -215 * b.lent, r: 16 }); b.ev.push({ t: 'onde' });
    }
    b.chuteT -= dt;
    if (b.chuteT <= 0) { b.chuteT = 3.8 / b.lent; bsChiffre(b, j.x); }
    b.bulleT -= dt;
    if (b.bulleT <= 0 && !b.bulles.length && b.restants.length) {
      let x = 70 + b.rnd() * 440;
      if (Math.abs(x - j.x) < 130) x = j.x < 300 ? j.x + 180 : j.x - 180;
      b.bulles.push({ id: b.restants.shift(), x, y: 268 + b.rnd() * 110, t: 0 });
    }
  } else if (!b.cloche) {
    o.etat = 'genou'; o.h = 200; b.cloche = { x: 520, y: BS.SOL - 90, t: 0 }; b.projectiles.length = 0; b.ev.push({ t: 'pret' });
    if (j.x > 420) { j.x = 380; }
  }
  for (const u of b.bulles) {
    u.t += dt;
    const uy = u.y + Math.sin(u.t * 2.5) * 8;
    if (Math.abs(j.x - u.x) < 46 && Math.abs((j.y - 36) - uy) < 62) {
      u.pris = true; b.pris++; b.bulleT = 0.75;
      o.inv = 0.4; o.secoue = 0.45;
      b.attaques.push({ id: u.id, t: 0, x0: -40, y0: 250 + b.rnd() * 90 });
      b.ev.push({ t: 'bulle', id: u.id });
    }
  }
  b.bulles = b.bulles.filter(u => !u.pris);
  if (b.cloche) {
    const c = b.cloche; c.t += dt;
    if (c.t > 0.6 && Math.abs(j.x - c.x) < 48 && j.y >= c.y - 40 && j.y - 62 < c.y + 40) { b.fini = true; b.ev.push({ t: 'sonnette' }); }
  }
}

function bsPasProjectiles(b, dt) {
  const j = b.j;
  for (const p of b.projectiles) {
    if (p.alerte > 0) { p.alerte -= dt; continue; }
    p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    // zone touchée : volontairement un peu plus petite que le dessin
    const dx = Math.abs(p.x - j.x), dy = Math.abs(p.y - (j.y - 30));
    if (p.type === 'onde') { if (dx < 20 && j.y > BS.SOL - 26) bsBlesse(b, p.x); }
    else if (dx < p.r + 9 && dy < p.r + 24) { if (bsBlesse(b, p.x)) p.parti = true; }
    if (p.type === 'craie' && p.y >= BS.SOL - 8) { p.parti = true; b.ev.push({ t: 'craie', x: p.x }); }
    if (p.type === 'chiffre' && p.y >= BS.SOL - 12 && bsSolSous(b, p.x)) p.parti = true;
    if (p.x < -60 || p.x > 860 || p.y > BS.H + 40) p.parti = true;
  }
  b.projectiles = b.projectiles.filter(p => !p.parti);
}

// inp : { gauche, droite, saut } (saut = vrai seulement à l'image où on appuie)
function bsStep(b, dt, inp) {
  b.ev = [];
  if (b.mort || b.fini) return b.ev;
  b.t += dt;
  const avant = bsPasJoueur(b, dt, inp);
  const o = b.boss;
  if (o.inv > 0) o.inv -= dt;
  if (o.secoue > 0) o.secoue -= dt;
  if (b.phase === 0) bsBossCours(b, dt, avant);
  else if (b.phase === 1) bsBossChemins(b, dt, avant);
  else bsBossGeant(b, dt);
  bsPasProjectiles(b, dt);
  for (const a of b.attaques) a.t += dt;
  b.attaques = b.attaques.filter(a => a.t < 1.6);
  if (o.etat === 'vaincu' && o.t <= 0) b.fini = true;
  return b.ev;
}

/* ---------- le dessin ---------- */
function bsBulleTexte(ctx, texte, x, y) {
  const lignes = daCoupe(texte, 250, 2), w = Math.max(...lignes.map(l => daMesure(l, 2))) + 24, h = lignes.length * 24 + 14;
  const bx = Math.round(Math.max(8, Math.min(792 - w, x - w / 2)) / 2) * 2, by = Math.round(Math.max(48, y - h) / 2) * 2;
  daCadre(ctx, bx, by, w, h, '#f8f4ec', 4);
  daR(ctx, Math.round(x / 2) * 2 - 6, by + h - 4, 12, 10, '#f8f4ec');
  lignes.forEach((l, i) => daTexte(ctx, l, bx + w / 2, by + 19 + i * 24, '#2a1c3a', 2, { contour: false }));
  return by;
}
function bsDessineSol(b, ctx) {
  if (b.phase !== 1) return;
  for (let i = 0; i < BS.CASES; i++) {
    const c = b.cases[i];
    if (c.etat === 'vide') continue;
    const x = i * BS.CASE_L, tremble = c.etat === 'alerte' ? Math.round(Math.sin(b.t * 45 + i) * 2) * 2 : 0;
    daCadre(ctx, x + 3 + tremble, BS.SOL, 94, 34, c.etat === 'alerte' ? '#c8583e' : '#d8c08a', 4);
    daR(ctx, x + 7 + tremble, BS.SOL + 4, 86, 4, c.etat === 'alerte' ? '#e8866a' : '#f0dcae');
    for (let k = 0; k < 4; k++) daR(ctx, x + 16 + k * 20 + tremble, BS.SOL + 16, 10, 4, c.etat === 'alerte' ? '#8e3424' : '#a8905c');
    if (c.etat === 'alerte') daTexte(ctx, '!', x + 50, BS.SOL - 18, '#ff8a6a', 3);
  }
}
function bsDessineBoss(b, ctx) {
  const o = b.boss, sx = o.secoue > 0 ? Math.round(Math.sin(b.t * 60) * 3) * 2 : 0, geant = b.phase === 2;
  if (o.etat === 'mission' && o.t < 0.7) return;
  const h = geant ? (o.etat === 'genou' ? 232 : 290) : (o.etat === 'demo' ? 144 : 168);
  let pose = '';
  if (o.etat === 'demo') pose = 'ecrit';
  else if (o.etat === 'prep' || o.etat === 'leve') pose = 'pointe';
  else if (o.etat === 'craies' || o.etat === 'roule') pose = 'crie';
  else if (o.etat === 'vaincu' || o.etat === 'genou') pose = 'sonne';
  else if (o.etat === 'vole' || o.etat === 'attend') pose = 'lunettes';
  if (b.phase === 1 && o.y < BS.SOL - 4) {   // son équerre volante
    for (let r = 0; r < 26; r += 4) daR(ctx, Math.round((o.x - 58 + r * 1.6 + sx) / 2) * 2, Math.round((o.y + r) / 2) * 2, Math.round((116 - r * 3.6) / 2) * 2, 4, r === 0 ? '#ffe9a0' : '#e8b93a');
    daR(ctx, o.x - 62 + sx, o.y - 4, 124, 6, OUT);
  } else daOvale(ctx, o.x + sx, o.y + 2, geant ? 92 : 46, 10, 'rgba(0,0,0,0.3)');
  if (geant && o.etat !== 'genou') { const a = 0.10 + 0.05 * Math.sin(b.t * 5); daOvale(ctx, o.x, o.y - 140, 140, 170, 'rgba(255,90,130,' + a.toFixed(3) + ')'); }
  if (!(o.inv > 0 && Math.floor(b.t * 18) % 2)) finPerso(ctx, 'griz', o.x + sx, o.y + 4, h, pose, o.dir > 0 && o.etat === 'roule');
  if (o.etat === 'prep' || o.etat === 'leve') daTexte(ctx, '!', o.x, o.y - h - 14, '#ffd23f', 4);
  const bulle = o.etat === 'demo' || o.etat === 'mission' || o.etat === 'vaincu' || (o.inv > 0 && !geant);
  const haut = bulle && o.texte ? bsBulleTexte(ctx, o.texte, o.x, o.y - h - 6) : o.y - h;
  if (o.etat === 'demo') daTexte(ctx, 'SAUTE !', Math.max(70, Math.min(730, o.x)), Math.max(58, haut - 16 + Math.round(Math.sin(b.t * 8) * 2) * 2), '#7dff9a', 2);
}
// Petite flèche vers le bas en gros pixels (le caractère ▼ sortait en pâté noir).
function bsFleche(ctx, x, y, col) {
  x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2;
  for (let r = 0; r < 4; r++) daR(ctx, x - 10 + r * 2, y - 2 + r * 4, 20 - r * 4, 8, OUT);
  for (let r = 0; r < 4; r++) daR(ctx, x - 8 + r * 2, y + r * 4, 16 - r * 4, 4, col);
}
function bsDessineProjectile(b, ctx, p) {
  if (p.alerte > 0) {
    if (bsSolSous(b, p.x)) daOvale(ctx, p.x, BS.SOL + 2, 20, 6, 'rgba(0,0,0,0.45)');
    if (Math.floor(b.t * 10) % 2) daTexte(ctx, '!', p.x, BS.SOL - 26, '#ffd23f', 3);
    return;
  }
  if (p.type === 'craie') { const a = Math.floor(p.t * 10) % 4; const d = [[10, 0], [7, 7], [0, 10], [-7, 7]][a]; daTrait(ctx, p.x - d[0], p.y - d[1], p.x + d[0], p.y + d[1], 10, OUT); daTrait(ctx, p.x - d[0] + 1, p.y - d[1], p.x + d[0] - 1, p.y + d[1], 6, '#f8f4ec'); }
  else if (p.type === 'onde') { for (let i = 0; i < 3; i++) { const h = 34 - i * 9; daR(ctx, Math.round((p.x + i * 14) / 2) * 2 - 8, BS.SOL - h, 12, h, OUT); daR(ctx, Math.round((p.x + i * 14) / 2) * 2 - 6, BS.SOL - h + 2, 8, h - 2, ['#fff3b0', '#ff9ab0', '#c86aa8'][i]); } }
  else if (p.type === 'rouleau') { daDisque(ctx, p.x, p.y, 22, OUT); daDisque(ctx, p.x, p.y, 18, '#f6f0e0'); daTexte(ctx, p.txt, p.x, p.y - 1 + Math.round(Math.sin(p.t * 14)) * 2, '#b4472e', 2, { contour: false }); }
  else daTexte(ctx, p.txt, p.x, p.y, '#ffe38a', 4);
}
function bsDraw(b, ctx) {
  finArene(ctx, b.phase, b.t);
  bsDessineSol(b, ctx);
  bsDessineBoss(b, ctx);
  if (b.cloche) {
    const c = b.cloche;
    daCadre(ctx, c.x - 26, c.y + 18, 52, BS.SOL - c.y - 16, '#8a5c38', 4);
    daCadre(ctx, c.x - 40, c.y + 8, 80, 16, '#c58f52', 4);
    const s = Math.round(Math.sin(c.t * 9)) * 2;
    daDisque(ctx, c.x + s, c.y - 12, 22, OUT); daDisque(ctx, c.x + s, c.y - 12, 18, '#e8b93a'); daDisque(ctx, c.x + s - 6, c.y - 18, 6, '#ffe38a');
    daR(ctx, c.x + s - 22, c.y - 8, 44, 10, OUT); daR(ctx, c.x + s - 20, c.y - 6, 40, 6, '#e8b93a'); daDisque(ctx, c.x + s, c.y + 8, 6, OUT); daDisque(ctx, c.x + s, c.y - 36, 6, '#b8861c');
    bsFleche(ctx, c.x, c.y - 66 + Math.round(Math.sin(c.t * 8) * 3) * 2, '#7dff9a');
  }
  for (const u of b.bulles) {
    const y = u.y + Math.sin(u.t * 2.5) * 8, r = 30 + Math.round(Math.sin(u.t * 6)) * 2;
    daDisque(ctx, u.x, y, r + 4, 'rgba(160,255,200,0.35)'); daDisque(ctx, u.x, y, r, 'rgba(220,255,235,0.55)');
    amTuile(ctx, u.id, Math.round((u.x - 22) / 2) * 2, Math.round((y - 22) / 2) * 2, 44);
  }
  // le joueur
  const j = b.j;
  if (j.y < BS.H + 60) {
    daOvale(ctx, j.x, BS.SOL + 2, bsSolSous(b, j.x) ? 16 : 0, 5, 'rgba(0,0,0,0.3)');
    if (!(j.inv > 0 && Math.floor(b.t * 14) % 2)) {
      if (!daPerso(ctx, 'coco', j.x, j.y + 4, 84, j.sol && !j.bouge && Math.abs(j.vx) < 1 ? (b.boss.x > j.x ? 'right' : 'left') : j.dir, Math.floor(j.pas), j.bouge)) finPerso(ctx, 'autre', j.x, j.y + 4, 84, '');
    }
  }
  for (const p of b.projectiles) bsDessineProjectile(b, ctx, p);
  // les coups de main des potes
  for (const a of b.attaques) {
    const vol = Math.min(1, a.t / 0.55), ax = a.x0 + (90 - a.x0) * Math.min(1, a.t / 0.22);
    const bx = ax + 20 + (b.boss.x - ax - 20) * vol, by = a.y0 - 40 + (b.boss.y - 170 - a.y0 + 40) * vol - Math.sin(vol * Math.PI) * 60;
    ctx.save(); ctx.globalAlpha = a.t > 1.25 ? Math.max(0, (1.6 - a.t) / 0.35) : 1;
    finActeur(ctx, a.id, ax, a.y0 + 44, 92, 'right', 0, false, 'content');
    if (vol < 1) { daDisque(ctx, bx, by, 14, OUT); daDisque(ctx, bx, by, 11, amCouleur(a.id)); daDisque(ctx, bx - 4, by - 4, 4, '#fff6dd'); }
    else { for (let i = 0; i < 8; i++) { const an = i * 0.785, r = 14 + (a.t - 0.55) * 90; daR(ctx, Math.round((b.boss.x + Math.cos(an) * r) / 2) * 2, Math.round((b.boss.y - 170 + Math.sin(an) * r) / 2) * 2, 8, 8, i % 2 ? '#ffe38a' : '#fff6dd'); } }
    const cri = FIN_HISTOIRE.boss.aides[a.id] || '!';
    daTexte(ctx, cri, Math.max(daMesure(cri, 2) / 2 + 8, ax), a.y0 - 62, '#ffffff', 2);
    ctx.restore();
  }
}
function bsHud(b, ctx) {
  const o = b.boss;
  daR(ctx, 0, 0, BS.W, 44, 'rgba(20,12,24,0.75)'); daR(ctx, 0, 44, BS.W, 2, OUT);
  for (let i = 0; i < Math.max(b.coeurs, BS.COEURS); i++) {
    const x = 22 + i * 26, plein = i < b.coeurs;
    const col = plein ? '#ff5a6e' : '#4a3a4a';
    daDisque(ctx, x - 4, 18, 7, OUT); daDisque(ctx, x + 4, 18, 7, OUT); daR(ctx, x - 8, 20, 16, 4, OUT); daR(ctx, x - 4, 24, 8, 4, OUT);
    daDisque(ctx, x - 4, 18, 5, col); daDisque(ctx, x + 4, 18, 5, col); daR(ctx, x - 6, 20, 12, 3, col); daR(ctx, x - 3, 23, 6, 3, col);
    if (plein) daR(ctx, x - 6, 15, 3, 3, '#ffc0c8');
  }
  const x = 270, l = 260;
  daTexte(ctx, FIN_HISTOIRE.boss.titre, x + l / 2, 15, '#ffe38a', 2);
  const f = b.phase === 2 ? 1 - b.pris / b.total : o.pv / BS.PV;
  daJauge(ctx, x, 29, l, 8, f, '#ff5a6e');
  const droite = b.phase === 2 ? 'La bande : ' + b.pris + '/' + b.total : 'Phase ' + (b.phase + 1) + '/3';
  daTexte(ctx, droite, BS.W - 58, 20, '#fff6dd', 2, { align: 'right' });
}
