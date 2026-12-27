/* ============================================================
   js/minijeux/tenebres.js — Quête d'indice des Ténèbres « La Descente » (type 'tenebres') : chef d'orchestre des 3 actes (cartes, lanternes, effets, barre du haut).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LA DESCENTE DES TÉNÈBRES (v20.37) — la vraie quête de l'indice « grand » (zone des Ténèbres), à la place du bouton « Fouiller ».
   UNE quête, TROIS actes très différents, enchaînés d'une traite (~2 min) :
     Acte I   La Lanterne — explorer une crypte dans le noir, ramasser des lucioles, fuir les Ombres (tenebres-lanterne.js)
     Acte II  Le Gouffre  — tomber dans un puits sans fin en esquivant pierres et chauves-souris (tenebres-gouffre.js)
     Acte III La Voix     — survivre aux assauts de la Voix des Ténèbres, dans une petite boîte (tenebres-voix.js)
   RÈGLES COMMUNES : 3 lanternes (= 3 vies) PAR ACTE, remises à neuf au début de chaque acte. Un contact = une lanterne en moins, puis on
   repart tout de suite (quelques secondes d'invulnérabilité). À zéro lanterne : défaite, et « Rejouer » reprend AU DÉBUT DE L'ACTE où l'on est tombé.
   Étoiles (etoiles.js) : on compte TOUTES les lanternes perdues sur la descente (celles d'avant une défaite aussi) : 3★ = au plus 1, 2★ = au plus 4.
   Difficulté mesurée avec des joueurs-robots (partie complète, 3 niveaux) : réussite du premier coup 97 % / 90 % / 67 %, soit des humains plutôt à l'aise.
   Commandes : uniquement les flèches / ZQSD (le joystick du téléphone suffit), aucun autre bouton.
   Chaque acte est un objet rangé dans TN_ACTS : { num, nom, sous, tips, init(a, rnd, tn), step(a, dt, keys, tn) -> 'hit' | 'win' | null,
   onHit(a, tn), pos(a), draw(a, g, tn), hud(a), drawHud(a, ctx, tn) (facultatif) }. La logique (step) ne touche jamais au dessin : elle se
   teste sans navigateur. Le décor est dessiné en basse résolution (400×250) puis agrandi sans lissage : look pixel art, comme le hub.
   ===================================================================== */
const TN = { W: 800, H: 500, LW: 400, LH: 250, LANTERNES: 3, CARTE_AUTO: 9 };
const TN_ACTS = [];   // remplis par tenebres-lanterne.js, tenebres-gouffre.js, tenebres-voix.js (dans cet ordre)

/* ---------- petits outils ---------- */
function tnRng(seed) {   // générateur « mulberry32 » : même graine = même partie (utile aux tests)
  let a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function tnDir(k) {   // flèches ou ZQSD / WASD -> {x, y} dans {-1, 0, 1}
  let x = 0, y = 0;
  if (k.arrowleft || k.q || k.a) x -= 1;
  if (k.arrowright || k.d) x += 1;
  if (k.arrowup || k.z || k.w) y -= 1;
  if (k.arrowdown || k.s) y += 1;
  return { x, y };
}
const tnClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tnLerp = (a, b, t) => a + (b - a) * t;
function tnHash(x, y) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function tnDisc(g, x, y, r, col) { daDisque(g, x, y, r, col); }
function tnRect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function tnEll(g, x, y, rx, ry, col) { daOvale(g, x, y, rx, ry, col); }
// halo lumineux en paliers (trois disques en gros pixels, les couleurs s'ajoutent : lumière « pixel art », jamais de flou)
function tnHalo(g, x, y, r, rgb, a0) {
  g.save(); g.globalCompositeOperation = 'lighter';
  const col = 'rgba(' + rgb + ',' + (a0 * 0.24).toFixed(3) + ')';
  daDisque(g, x, y, r * 0.8, col); daDisque(g, x, y, r * 0.55, col); daDisque(g, x, y, r * 0.3, col);
  g.restore();
}
function tnWrap(ctx, texte, largeur) {
  const mots = String(texte).split(' '), lignes = []; let cur = '';
  for (const m of mots) {
    const essai = cur ? cur + ' ' + m : m;
    if (ctx.measureText(essai).width > largeur && cur) { lignes.push(cur); cur = m; } else cur = essai;
  }
  if (cur) lignes.push(cur);
  return lignes;
}
function tnTexte(ctx, t, x, y, col, contour) {   // texte en police pixel ; la taille suit celle demandée dans ctx.font, l'alignement ctx.textAlign
  const px = parseFloat((/(\d+(\.\d+)?)px/.exec(ctx.font) || [0, 20])[1]);
  daTexte(ctx, t, x, y, col, px <= 23 ? 2 : (px <= 36 ? 3 : (px <= 50 ? 4 : 5)), { align: ctx.textAlign === 'left' || ctx.textAlign === 'start' ? 'left' : (ctx.textAlign === 'right' ? 'right' : 'center'), contour });
}
const tnTactile = () => document.body.classList.contains('touch');

/* ---------- particules (étincelles, éclats) : coordonnées d'écran, dessinées par-dessus l'acte ---------- */
function tnBurst(tn, x, y, n, col, vit, vie, taille) {
  for (let i = 0; i < n; i++) {
    const an = Math.random() * 6.2832, v = (0.35 + Math.random() * 0.65) * vit;
    tn.parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, l: 0, m: vie * (0.6 + Math.random() * 0.8), c: col, sz: taille || 2, g: 0 });
  }
}
function tnPartsStep(tn, dt) {
  for (let i = tn.parts.length - 1; i >= 0; i--) {
    const p = tn.parts[i]; p.l += dt;
    if (p.l >= p.m) { tn.parts.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.vx *= 1 - 0.8 * dt;
  }
}
function tnPartsDraw(tn, g) {
  for (const p of tn.parts) {
    g.globalAlpha = Math.max(0, 1 - p.l / p.m);
    g.fillStyle = p.c; g.fillRect(Math.round(p.x / 2) * 2 - p.sz, Math.round(p.y / 2) * 2 - p.sz, p.sz * 2, p.sz * 2);
  }
  g.globalAlpha = 1;
}

/* ---------- le décor de la carte d'un acte : un mur de crypte, deux torches, quelques lucioles ---------- */
function tnDecorCrypte(g) {
  aR(g, 0, 0, 400, 250, '#140e26');
  for (let y = 0, k = 0; y < 250; y += 16, k++) for (let x = -((k % 2) * 16); x < 400; x += 32) {
    const h = hash2(x + 40, y, 3);
    aR(g, x, y, 31, 15, h < 0.3 ? '#1d1636' : h < 0.7 ? '#19132f' : '#211a3d');
    aR(g, x, y, 31, 1, '#2b2250'); aR(g, x, y + 14, 31, 1, '#120d22');
  }
  aR(g, 0, 232, 400, 18, '#0d0919'); aR(g, 0, 232, 400, 1, '#3a2e68');
  for (const x of [14, 386]) {   // les supports des torches
    aR(g, x - 3, 110, 7, 22, OUT); aR(g, x - 2, 111, 5, 20, '#6b4a2c'); aR(g, x - 5, 106, 11, 6, OUT); aR(g, x - 4, 107, 9, 4, '#8a6a48');
  }
}
function tnFlamme(ctx, x, y, t) {
  tnHalo(ctx, x, y, 70, '255,150,60', 0.5);
  const f = Math.floor(t * 8) % 3;
  daDisque(ctx, x, y + 4, 12, OUT); daDisque(ctx, x, y + 4, 10, '#ff8a2a'); daR(ctx, x - 4 + (f - 1) * 2, y - 14 - f * 2, 8, 14, '#ff8a2a');
  daDisque(ctx, x, y + 6, 6, '#ffd23f'); daR(ctx, x - 2, y - 6 - f * 2, 4, 8, '#ffd23f');
}

/* ---------- carte de titre d'un acte (écran d'intro commun : da-pixel.js) ---------- */
function tnCarte(ctx, tn) {
  const act = TN_ACTS[tn.act], t = tn.t;
  daDecor(ctx, 'crypte', tnDecorCrypte);
  for (const x of [28, 772]) tnFlamme(ctx, x, 206, t + x);
  daCarte(ctx, {
    theme: 'pierre', quete: 'LA DESCENTE DES TÉNÈBRES', n: TN_ACTS.length, i: tn.act, icone: 'lanterne', etape: 'ACTE ' + act.num + ' / III',
    nom: act.nom, sous: act.sous, tips: act.tips, t, prompt: tnTactile() ? '▶ Touche l\'écran pour commencer' : '▶ Appuie sur une touche pour commencer'
  });
}

/* ---------- barre du haut : lanternes, acte, progression ---------- */
function tnBarre(ctx, tn, act) {
  daBarre(ctx, { theme: 'pierre', icone: 'lanterne', vies: tn.lanternes, max: TN.LANTERNES, num: 'ACTE ' + act.num, nom: act.nom.toUpperCase(), droite: act.hud(tn.a) });
}

/* ---------- le jeu (interface attendue par noyau.js) ---------- */
function tnDebutActe(s) {
  const tn = s.tn, act = TN_ACTS[tn.act];
  tn.a = {}; tn.parts.length = 0;
  tn.lanternes = TN.LANTERNES;   // trois lanternes toutes neuves au début de chaque acte (tn.lost, lui, garde le compte pour les étoiles)
  act.init(tn.a, tnRng((Math.random() * 1e9) | 0), tn);
  tn.phase = 'play'; tn.t = 0; tn.flash = 0;
  Snd.play('go');
}
function tnTouche(s) {
  const tn = s.tn, act = TN_ACTS[tn.act], p = act.pos(tn.a);
  tn.lanternes--; tn.lost++;
  Snd.play('crash');
  tn.flash = 1; tn.shake = 1;
  tnBurst(tn, p.x, p.y, 26, '#ffcf70', 230, 0.8, 2);
  tnBurst(tn, p.x, p.y, 12, '#ff5a6e', 160, 0.6, 2);
  if (tn.lanternes <= 0) { tn.phase = 'dead'; tn.t = 0; Snd.play('fail'); return; }
  act.onHit(tn.a, tn);
}
function tnTick(s, dt) {   // toute la logique d'un pas de temps (sans dessin : testable)
  const tn = s.tn;
  tn.t += dt; tn.time += dt;
  tn.flash = Math.max(0, tn.flash - dt * 2.2); tn.shake = Math.max(0, tn.shake - dt * 3);
  tnPartsStep(tn, dt);
  const act = TN_ACTS[tn.act];
  switch (tn.phase) {
    case 'card':
      if (tn.t > TN.CARTE_AUTO || (tn.confirm && tn.t > 0.5)) tnDebutActe(s);
      break;
    case 'play': {
      const ev = act.step(tn.a, dt, tn.keys, tn);
      if (ev === 'hit') tnTouche(s);
      else if (ev === 'win') { tn.phase = 'clear'; tn.t = 0; Snd.play('unlock'); const p = act.pos(tn.a); tnBurst(tn, p.x, p.y, 50, '#ffe27a', 300, 1.2, 2); tnBurst(tn, p.x, p.y, 30, '#c9a3ff', 220, 1.4, 2); }
      break;
    }
    case 'clear':
      if (tn.t > 2.1) {
        if (tn.act + 1 < TN_ACTS.length) { tn.act++; tn.phase = 'card'; tn.t = 0; tn.confirm = false; }
        else { tn.phase = 'final'; tn.t = 0; }
      }
      break;
    case 'dead':
      if (tn.t > 1.7) {
        const z = s.zone;
        z.tnReprise = tn.act; z.tnPerdues = (z.tnPerdues || 0) + tn.lost;   // tn.lost compte aussi la dernière lanterne, et celles des actes déjà passés
        tn.phase = 'fini';
        mgFail(z, 'Ta dernière lanterne s\'éteint... Les Ténèbres t\'ont avalé pendant l\'acte ' + act.num + ' (' + act.nom + '). Pas de panique : tu reprendras l\'acte au début, avec trois lanternes toutes neuves. 🏮');
      }
      break;
    case 'final':
      if (tn.t > 3.4) {
        const z = s.zone;
        s.tnLost = (z.tnPerdues || 0) + tn.lost;
        z.tnPerdues = 0; z.tnReprise = 0;
        tn.phase = 'fini';
        mgSuccess(z);
      }
      break;
  }
  tn.confirm = false;
}
function tnRender(ctx, canvas, s) {
  const tn = s.tn, W = TN.W, H = TN.H;
  daImage(ctx);
  if (tn.phase === 'card') { tnCarte(ctx, tn); return; }
  const act = TN_ACTS[tn.act], g = tn.g;
  g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  act.draw(tn.a, g, tn);
  tnPartsDraw(tn, g);
  ctx.save();
  ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const sh = tn.shake * 8;
  ctx.translate(Math.round((Math.random() - 0.5) * sh / 2) * 2, Math.round((Math.random() - 0.5) * sh / 2) * 2);
  ctx.drawImage(tn.lo, 0, 0, W, H);
  ctx.restore();
  if (tn.flash > 0) { ctx.fillStyle = 'rgba(255,40,70,' + (tn.flash * 0.34).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  tnBarre(ctx, tn, act);
  if (act.drawHud) act.drawHud(tn.a, ctx, tn);
  const ba = tn.a && tn.a.banner;
  if (ba && ba.t > 0 && tn.phase === 'play') daEtiquette(ctx, ba.text, W / 2, 70, ba.col || '#ff8aa0', 2, 'pierre', Math.min(1, ba.t * 2));
  if (tn.phase === 'dead') {
    daVoile(ctx, Math.min(0.85, tn.t * 0.7), '8,4,18');
    daGrandTitre(ctx, 'LA DERNIÈRE LANTERNE S\'ÉTEINT…', H / 2, 'pierre', '#ff9fb0', Math.min(1, tn.t * 2));
  } else if (tn.phase === 'clear') {
    daGrandTitre(ctx, 'ACTE ' + act.num + ' RÉUSSI', H / 2, 'pierre', '#ffe9a0', Math.min(1, tn.t * 3) * Math.min(1, (2.1 - tn.t) * 3));
  } else if (tn.phase === 'final') {
    // la fin : le texte s'efface dans les dernières 0,4 s et l'écran finit presque noir (le message de victoire s'affiche ensuite par-dessus, sans texte fantôme derrière)
    const sortie = Math.min(1, Math.max(0, (3.4 - tn.t) * 2.5));
    daVoile(ctx, Math.min(0.92, Math.min(0.6, tn.t * 0.6) + (1 - sortie) * 0.5), '8,4,20');
    const a = Math.min(1, tn.t * 1.6) * sortie;
    daGrandTitre(ctx, 'LES TÉNÈBRES SE DISSIPENT', H / 2 - 20, 'pierre', '#ffe9a0', a);
    ctx.save(); ctx.globalAlpha = a; daTexte(ctx, 'La Voix a quelque chose à te dire…', W / 2, H / 2 + 52, '#e6d6ff', 2); ctx.restore();
  }
}

MINIGAMES['tenebres'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    const lo = document.createElement('canvas'); lo.width = TN.LW; lo.height = TN.LH;
    const g = lo.getContext('2d'); g.imageSmoothingEnabled = false;
    const tn = s.tn = {
      lo, g, phase: 'card', act: Math.min(zone.tnReprise || 0, TN_ACTS.length - 1), lanternes: TN.LANTERNES, lost: 0,
      t: 0, time: 0, a: null, keys: {}, parts: [], flash: 0, shake: 0, confirm: false
    };
    daCanvas(canvas);
    s.lastT = performance.now();
    s.tnLost = 0;
    s._kd = (e) => {
      const k = e.key.toLowerCase();
      if (gameState === 'miniGame' && (k.indexOf('arrow') === 0 || k === ' ')) e.preventDefault();
      tn.keys[k] = true;
      if (k !== 'shift' && k !== 'control' && k !== 'alt' && k !== 'meta' && !e.repeat) tn.confirm = true;
    };
    s._ku = (e) => { tn.keys[e.key.toLowerCase()] = false; };
    s._pd = () => { tn.confirm = true; };
    s._bl = () => { tn.keys = {}; };
    window.addEventListener('keydown', s._kd); window.addEventListener('keyup', s._ku); window.addEventListener('blur', s._bl);
    canvas.addEventListener('pointerdown', s._pd);
    s._canvas = canvas;
  },
  update(ctx, canvas, s) {
    const now = performance.now();
    const dt = Math.min(0.05, (now - s.lastT) / 1000);
    s.lastT = now;
    tnTick(s, dt);
    if (s.over) return;
    tnRender(ctx, canvas, s);
  },
  cleanup() {
    const s = mgState; if (!s) return;
    window.removeEventListener('keydown', s._kd); window.removeEventListener('keyup', s._ku); window.removeEventListener('blur', s._bl);
    if (s._canvas) s._canvas.removeEventListener('pointerdown', s._pd);
  }
};
