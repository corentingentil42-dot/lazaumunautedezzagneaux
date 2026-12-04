/* ============================================================
   js/minijeux/tenebres.js — Quête d'indice des Ténèbres « La Descente » (type 'tenebres') : chef d'orchestre des 3 actes (cartes, lanternes, effets, barre du haut).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LA DESCENTE DES TÉNÈBRES (v20.37) — la vraie quête de l'indice « cheveux clairs » (zone des Ténèbres), à la place du bouton « Fouiller ».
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
function tnDisc(g, x, y, r, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
function tnRect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
function tnEll(g, x, y, rx, ry, col) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.2832); g.fill(); }
// halo lumineux additif (les couleurs s'ajoutent : jamais de bord dur)
function tnHalo(g, x, y, r, rgb, a0) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, 'rgba(' + rgb + ',' + a0 + ')'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); g.restore();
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
function tnTexte(ctx, t, x, y, col, contour) {   // texte avec liseré sombre : lisible sur n'importe quel fond
  ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = contour || 'rgba(8,4,20,0.9)'; ctx.strokeText(t, x, y);
  ctx.fillStyle = col; ctx.fillText(t, x, y);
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

/* ---------- la lanterne du HUD (pleine = lumineuse, perdue = éteinte) ---------- */
function tnLanterneIcone(ctx, x, y, pleine, t) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = pleine ? '#ffd76b' : '#4b4560'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, -9, 7, Math.PI, 0); ctx.stroke();                 // anse
  ctx.fillStyle = pleine ? '#7a4a1e' : '#2c2840'; ctx.fillRect(-9, -9, 18, 4); ctx.fillRect(-9, 11, 18, 4);   // chapeau et socle
  ctx.fillStyle = pleine ? '#ffe9a0' : '#1c1830'; ctx.fillRect(-7, -5, 14, 16);                                 // verre
  if (pleine) {
    const f = 0.85 + 0.15 * Math.sin(t * 9 + x);
    ctx.fillStyle = '#ff9d3a'; ctx.beginPath(); ctx.ellipse(0, 4, 4 * f, 7 * f, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.ellipse(0, 6, 2 * f, 4 * f, 0, 0, 6.2832); ctx.fill();
    const gr = ctx.createRadialGradient(0, 3, 0, 0, 3, 30); gr.addColorStop(0, 'rgba(255,200,90,0.35)'); gr.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = gr; ctx.fillRect(-30, -27, 60, 60);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-7, -5, 1, 16); ctx.fillRect(0, -5, 1, 16); ctx.fillRect(6, -5, 1, 16);
  ctx.restore();
}

/* ---------- carte de titre d'un acte (plein écran, texte net) ---------- */
function tnCarte(ctx, tn) {
  const W = TN.W, H = TN.H, act = TN_ACTS[tn.act], t = tn.t, a = Math.min(1, t / 0.55);
  const fond = ctx.createLinearGradient(0, 0, 0, H); fond.addColorStop(0, '#07040f'); fond.addColorStop(1, '#1a0d33');
  ctx.fillStyle = fond; ctx.fillRect(0, 0, W, H);
  // ciel de poussières : positions fixes, scintillement
  for (let i = 0; i < 70; i++) {
    const x = tnHash(i, 1) * W, y = ((tnHash(i, 2) * H) - t * (6 + tnHash(i, 3) * 14) + H * 4) % H, tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1 + tnHash(i, 4) * 2) + i));
    ctx.fillStyle = 'rgba(190,150,255,' + (0.18 * tw * a).toFixed(3) + ')'; ctx.fillRect(x, y, 2, 2);
  }
  const halo = ctx.createRadialGradient(W / 2, 190, 10, W / 2, 190, 330); halo.addColorStop(0, 'rgba(120,70,220,' + (0.34 * a) + ')'); halo.addColorStop(1, 'rgba(120,70,220,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px sans-serif'; tnTexte(ctx, 'LA DESCENTE DES TÉNÈBRES', W / 2, 52, '#b9a2f0');
  for (let i = 0; i < TN_ACTS.length; i++) tnLanterneIcone(ctx, W / 2 + (i - 1) * 46, 92, i <= tn.act, t);
  ctx.font = 'bold 26px sans-serif'; tnTexte(ctx, 'ACTE ' + act.num + ' / ' + (TN_ACTS.length === 3 ? 'III' : TN_ACTS.length), W / 2, 140, '#ffd76b');
  ctx.font = 'bold 60px sans-serif'; ctx.shadowColor = '#8a5cff'; ctx.shadowBlur = 26;
  tnTexte(ctx, act.nom, W / 2, 205, '#f1e8ff'); ctx.shadowBlur = 0;
  ctx.font = 'italic 23px sans-serif'; tnTexte(ctx, act.sous, W / 2, 255, '#d3c2ff');
  ctx.font = '21px sans-serif';
  let y = 312;
  for (const tip of act.tips) {
    for (const l of tnWrap(ctx, tip, 640)) { tnTexte(ctx, l, W / 2, y, '#fff6dd'); y += 28; }
    y += 8;
  }
  if (t > 0.6 && Math.floor(t * 2) % 2 === 0) { ctx.font = 'bold 20px sans-serif'; tnTexte(ctx, tnTactile() ? '▶  Touche l\'écran pour commencer' : '▶  Appuie sur une touche pour commencer', W / 2, 466, '#ffd76b'); }
  ctx.restore();
}

/* ---------- barre du haut : lanternes, acte, progression ---------- */
function tnBarre(ctx, tn, act) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,3,14,0.62)'; ctx.fillRect(0, 0, TN.W, 38);
  for (let i = 0; i < TN.LANTERNES; i++) tnLanterneIcone(ctx, 26 + i * 38, 21, i < tn.lanternes, tn.time);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#cdb8ff'; ctx.fillText('ACTE ' + act.num + ' · ' + act.nom.toUpperCase(), TN.W / 2, 20);
  ctx.textAlign = 'right'; ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#ffe9a0';
  ctx.fillText(act.hud(tn.a), TN.W - 14, 20);
  ctx.restore();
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
  if (tn.phase === 'card') { tnCarte(ctx, tn); return; }
  const act = TN_ACTS[tn.act], g = tn.g;
  g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  act.draw(tn.a, g, tn);
  tnPartsDraw(tn, g);
  ctx.save();
  ctx.fillStyle = '#05030c'; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const sh = tn.shake * 8;
  ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  ctx.drawImage(tn.lo, 0, 0, W, H);
  ctx.restore();
  if (tn.flash > 0) { ctx.fillStyle = 'rgba(255,40,70,' + (tn.flash * 0.34).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  // bords sombres (vignette) : resserre le regard sur l'action
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.98); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  tnBarre(ctx, tn, act);
  if (act.drawHud) act.drawHud(tn.a, ctx, tn);
  const ba = tn.a && tn.a.banner;
  if (ba && ba.t > 0 && tn.phase === 'play') {
    ctx.save(); ctx.globalAlpha = Math.min(1, ba.t * 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 26px sans-serif';
    tnTexte(ctx, ba.text, W / 2, 84, ba.col || '#ff8aa0'); ctx.restore();
  }
  if (tn.phase === 'clear' || tn.phase === 'final' || tn.phase === 'dead') {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (tn.phase === 'dead') {
      ctx.fillStyle = 'rgba(5,2,12,' + Math.min(0.85, tn.t * 0.7).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, tn.t * 2); ctx.font = 'bold 40px sans-serif'; tnTexte(ctx, 'LA DERNIÈRE LANTERNE S\'ÉTEINT…', W / 2, H / 2, '#ff9fb0');
    } else if (tn.phase === 'clear') {
      ctx.globalAlpha = Math.min(1, tn.t * 3) * Math.min(1, (2.1 - tn.t) * 3); ctx.font = 'bold 54px sans-serif'; ctx.shadowColor = '#ffcf70'; ctx.shadowBlur = 24;
      tnTexte(ctx, 'ACTE ' + act.num + ' RÉUSSI', W / 2, H / 2 - 8, '#ffe9a0'); ctx.shadowBlur = 0;
    } else {
      // la fin : le texte s'efface dans les dernières 0,4 s et l'écran finit presque noir (le message de victoire s'affiche ensuite par-dessus, sans texte fantôme derrière)
      const sortie = Math.min(1, Math.max(0, (3.4 - tn.t) * 2.5));
      ctx.fillStyle = 'rgba(8,4,20,' + Math.min(0.92, Math.min(0.6, tn.t * 0.6) + (1 - sortie) * 0.5).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, tn.t * 1.6) * sortie; ctx.font = 'bold 46px sans-serif'; ctx.shadowColor = '#ffcf70'; ctx.shadowBlur = 24;
      tnTexte(ctx, 'LES TÉNÈBRES SE DISSIPENT', W / 2, H / 2 - 10, '#ffe9a0'); ctx.shadowBlur = 0;
      ctx.font = 'italic 24px sans-serif'; tnTexte(ctx, 'La Voix a quelque chose à te dire…', W / 2, H / 2 + 38, '#e6d6ff');
    }
    ctx.restore();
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
