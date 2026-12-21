/* ============================================================
   js/minijeux/ecole.js — Quête d'indice de l'École « L'Interro de la salle 211 » (type 'ecole') : chef d'orchestre des 3 épreuves de mémoire (cartes, crayons, effets, barre du haut).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   L'INTERRO DE LA SALLE 211 (v21.2) — la vraie quête de l'indice « cheveux clairs » (zone de l'École), à la place du bouton « Fouiller ».
   Le grand tableau noir de la salle 211 a tout vu, mais on l'efface chaque soir : il n'aide que ceux qui prouvent qu'ils ont de la mémoire.
   UNE quête, TROIS épreuves de MÉMOIRE, trois façons de se souvenir (~2 min) — rien à voir avec l'action des Ténèbres :
     Épreuve 1  Les Paires  — retourner des cartes et retrouver les paires d'objets du cartable (ecole-paires.js)
     Épreuve 2  Les Cloches — réécouter une mélodie de 5 cloches qui s'allonge (jusqu'à 7 notes) et la rejouer (ecole-cloches.js)
     Épreuve 3  L'Intrus    — mémoriser des objets sur les pupitres, rideau, tout se mélange, puis trouver l'intrus (ecole-intrus.js)
   RÈGLES COMMUNES : 4 crayons (= 4 vies) PAR ÉPREUVE, remis à neuf au début de chaque épreuve. Une erreur casse un crayon et l'épreuve continue
   (ou la manche recommence). À zéro crayon : défaite, et « Rejouer » reprend AU DÉBUT DE L'ÉPREUVE où l'on est tombé (zone.ecReprise).
   Étoiles (etoiles.js) : TOUS les crayons cassés sur l'interro comptent (ceux d'avant une défaite aussi) : 3★ = au plus 1, 2★ = au plus 4.
   Commandes : uniquement la souris / le doigt (les cloches marchent aussi avec 1 2 3 4). Aucun joystick.
   Chaque épreuve est un objet rangé dans EC_ACTS : { num, nom, sous, tips, init(a, rnd, ec), click(a, x, y, ec), key(a, k, ec) (facultatif),
   step(a, dt, ec) -> 'hit' | 'win' | null, onHit(a, ec), pos(a), draw(a, g, ec), hud(a), drawHud(a, ctx, ec) (facultatif) }.
   La logique (click / step) ne touche jamais au dessin : elle se teste sans navigateur. Les petits outils (tnRng, tnTexte, tnBurst…) viennent de tenebres.js.
   Le décor est dessiné en basse résolution (400×250) puis agrandi sans lissage : même look pixel art que le hub et les Ténèbres.
   ===================================================================== */
const EC = { W: 800, H: 500, LW: 400, LH: 250, CRAYONS: 4, CARTE_AUTO: 9 };
const EC_ACTS = [];   // remplis par ecole-paires.js, ecole-cloches.js, ecole-intrus.js (dans cet ordre)
// Les objets de classe qu'on retrouve dans les épreuves 1 et 3 (jamais deux fois le même dans une même série)
const EC_OBJETS = ['✏️', '📏', '🔔', '🧪', '🎒', '🍎', '📚', '🔬', '🖍️', '📐', '✂️', '🧮', '🌍', '⏰', '🎨', '📎'];

/* ---------- petits outils ---------- */
function ecMelange(tab, rnd) { const t = tab.slice(); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const x = t[i]; t[i] = t[j]; t[j] = x; } return t; }
// Un emoji redessiné en gros pixels (voir emoji-pixel.js), centré en (cx, cy) dans le décor basse résolution : n = finesse (plus grand = plus détaillé).
function ecEmoji(g, e, cx, cy, n) {
  const im = pixEmoji(e, n, 1), t = (n + 2) * 2;
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(im, Math.round(cx - t / 2), Math.round(cy - t / 2), t, t); g.restore();
}
// Le fond de toutes les épreuves : le grand tableau noir, son cadre en bois et son rebord à craies.
function ecFond(g) {
  const W = EC.W, H = EC.H;
  tnRect(g, 0, 0, W, H, '#5d3f22'); tnRect(g, 8, 8, W - 16, H - 16, '#9a6a38'); tnRect(g, 12, 12, W - 24, H - 24, '#63421f');
  tnRect(g, 16, 16, W - 32, H - 32, '#23473b');
  for (let i = 0; i < 9; i++) tnRect(g, 16, 16 + i * 54, W - 32, 27, 'rgba(255,255,255,0.025)');
  for (let i = 0; i < 46; i++) {   // traces de craie effacée (positions fixes)
    const x = 30 + tnHash(i, 1) * (W - 90), y = 28 + tnHash(i, 2) * (H - 90);
    tnRect(g, x, y, 24 + tnHash(i, 3) * 100, 2 + ((tnHash(i, 4) * 4) | 0), 'rgba(235,240,225,0.04)');
  }
  tnRect(g, 16, H - 38, W - 32, 22, '#7a5430'); tnRect(g, 16, H - 38, W - 32, 4, '#b88a50');   // le rebord
  tnRect(g, 60, H - 46, 30, 8, '#f4f1e6'); tnRect(g, 100, H - 45, 22, 7, '#e8a0a8'); tnRect(g, 128, H - 45, 18, 7, '#9fd0f0');   // trois craies
  tnRect(g, W - 130, H - 52, 70, 14, '#3b3b3b'); tnRect(g, W - 130, H - 52, 70, 5, '#e4c24a');                                    // la brosse
}
function ecCrayon(ctx, x, y, intact) {   // un crayon du HUD (entier = jaune, cassé = gris, en deux morceaux)
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.55);
  if (intact) {
    ctx.fillStyle = '#ff8aa0'; ctx.fillRect(-19, -4, 6, 8);
    ctx.fillStyle = '#b8bcc4'; ctx.fillRect(-13, -4, 4, 8);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(-9, -4, 20, 8);
    ctx.fillStyle = '#f2a900'; ctx.fillRect(-9, 1, 20, 3);
    ctx.fillStyle = '#f1d3a0'; ctx.beginPath(); ctx.moveTo(11, -4); ctx.lineTo(19, 0); ctx.lineTo(11, 4); ctx.fill();
    ctx.fillStyle = '#2b2b33'; ctx.beginPath(); ctx.moveTo(16, -1.5); ctx.lineTo(19, 0); ctx.lineTo(16, 1.5); ctx.fill();
  } else {
    ctx.fillStyle = '#4a4a5c'; ctx.fillRect(-19, -4, 14, 8); ctx.fillRect(2, 3, 14, 6);
    ctx.fillStyle = '#2b2b38'; ctx.fillRect(-5, -4, 3, 3); ctx.fillRect(-1, 5, 3, 3);
  }
  ctx.restore();
}

/* ---------- carte de titre d'une épreuve (plein écran, texte net) ---------- */
function ecCarte(ctx, ec) {
  const W = EC.W, H = EC.H, act = EC_ACTS[ec.act], t = ec.t, a = Math.min(1, t / 0.55);
  ecFond(ctx);
  ctx.fillStyle = 'rgba(8,20,16,0.5)'; ctx.fillRect(16, 16, W - 32, H - 32);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 19px sans-serif'; tnTexte(ctx, 'L\'INTERRO DE LA SALLE 211', W / 2, 52, '#bfe3cf', '#0c1d18');
  for (let i = 0; i < EC_ACTS.length; i++) { ctx.globalAlpha = a * (i <= ec.act ? 1 : 0.3); ecCrayon(ctx, W / 2 + (i - 1) * 46, 94, true); }   // les épreuves à venir sont pâles
  ctx.globalAlpha = a;
  ctx.font = 'bold 26px sans-serif'; tnTexte(ctx, 'ÉPREUVE ' + act.num + ' / ' + EC_ACTS.length, W / 2, 140, '#ffe38a', '#0c1d18');
  ctx.font = 'bold 58px sans-serif'; ctx.shadowColor = '#e9f5d9'; ctx.shadowBlur = 14;
  tnTexte(ctx, act.nom, W / 2, 205, '#f7f3e4', '#0c1d18'); ctx.shadowBlur = 0;
  ctx.font = 'italic 23px sans-serif'; tnTexte(ctx, act.sous, W / 2, 255, '#cfe8d6', '#0c1d18');
  ctx.font = '21px sans-serif';
  let y = 310;
  for (const tip of act.tips) {
    for (const l of tnWrap(ctx, tip, 640)) { tnTexte(ctx, l, W / 2, y, '#fff6dd', '#0c1d18'); y += 28; }
    y += 8;
  }
  if (t > 0.6 && Math.floor(t * 2) % 2 === 0) { ctx.font = 'bold 20px sans-serif'; tnTexte(ctx, tnTactile() ? '▶  Touche l\'écran pour commencer' : '▶  Clique ou appuie sur une touche pour commencer', W / 2, 462, '#ffe38a', '#0c1d18'); }
  ctx.restore();
}

/* ---------- barre du haut : crayons, épreuve, progression ---------- */
function ecBarre(ctx, ec, act) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,20,16,0.7)'; ctx.fillRect(0, 0, EC.W, 38);
  for (let i = 0; i < EC.CRAYONS; i++) ecCrayon(ctx, 32 + i * 44, 20, i < ec.crayons);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#cfe8d6'; ctx.fillText('ÉPREUVE ' + act.num + ' · ' + act.nom.toUpperCase(), EC.W / 2, 20);
  ctx.textAlign = 'right'; ctx.font = 'bold 20px sans-serif'; ctx.fillStyle = '#ffe9a0';
  ctx.fillText(act.hud(ec.a), EC.W - 14, 20);
  ctx.restore();
}

/* ---------- le jeu (interface attendue par noyau.js) ---------- */
function ecDebutActe(s) {
  const ec = s.ec, act = EC_ACTS[ec.act];
  ec.a = { banner: null }; ec.parts.length = 0; ec.clicks.length = 0; ec.keysq.length = 0;
  ec.crayons = EC.CRAYONS;   // quatre crayons neufs au début de chaque épreuve (ec.lost, lui, garde le compte pour les étoiles)
  act.init(ec.a, tnRng((Math.random() * 1e9) | 0), ec);
  ec.phase = 'play'; ec.t = 0; ec.flash = 0;
  Snd.play('go');
}
function ecErreur(s) {
  const ec = s.ec, act = EC_ACTS[ec.act], p = act.pos(ec.a);
  ec.crayons--; ec.lost++;
  Snd.play('crash');
  ec.flash = 1; ec.shake = 0.7;
  tnBurst(ec, p.x, p.y, 22, '#f1d3a0', 220, 0.8, 2);
  tnBurst(ec, p.x, p.y, 12, '#ff5a6e', 160, 0.6, 2);
  if (ec.crayons <= 0) { ec.phase = 'dead'; ec.t = 0; Snd.play('fail'); return; }
  act.onHit(ec.a, ec);
}
function ecTick(s, dt) {   // toute la logique d'un pas de temps (sans dessin : testable)
  const ec = s.ec;
  ec.t += dt; ec.time += dt;
  ec.flash = Math.max(0, ec.flash - dt * 2.2); ec.shake = Math.max(0, ec.shake - dt * 3);
  tnPartsStep(ec, dt);
  const act = EC_ACTS[ec.act];
  if (ec.a && ec.a.banner) ec.a.banner.t -= dt;
  switch (ec.phase) {
    case 'card':
      ec.clicks.length = 0; ec.keysq.length = 0;
      if (ec.t > EC.CARTE_AUTO || (ec.confirm && ec.t > 0.5)) ecDebutActe(s);
      break;
    case 'play': {
      for (const c of ec.clicks) act.click(ec.a, c.x, c.y, ec);
      ec.clicks.length = 0;
      for (const k of ec.keysq) if (act.key) act.key(ec.a, k, ec);
      ec.keysq.length = 0;
      const ev = act.step(ec.a, dt, ec);
      if (ev === 'hit') ecErreur(s);
      else if (ev === 'win') { ec.phase = 'clear'; ec.t = 0; Snd.play('unlock'); const p = act.pos(ec.a); tnBurst(ec, p.x, p.y, 46, '#ffe27a', 300, 1.2, 2); tnBurst(ec, p.x, p.y, 28, '#bfe3cf', 220, 1.4, 2); }
      break;
    }
    case 'clear':
      ec.clicks.length = 0; ec.keysq.length = 0;
      if (ec.t > 2.1) {
        if (ec.act + 1 < EC_ACTS.length) { ec.act++; ec.phase = 'card'; ec.t = 0; ec.confirm = false; }
        else { ec.phase = 'final'; ec.t = 0; }
      }
      break;
    case 'dead':
      if (ec.t > 1.7) {
        const z = s.zone;
        z.ecReprise = ec.act; z.ecPerdues = (z.ecPerdues || 0) + ec.lost;   // ec.lost compte aussi le dernier crayon, et ceux des épreuves déjà passées
        ec.phase = 'fini';
        mgFail(z, 'Ton dernier crayon casse net... L\'interro s\'arrête pendant l\'épreuve ' + act.num + ' (' + act.nom + '). Pas de panique : tu la reprendras au début, avec quatre crayons tout neufs. ✏️');
      }
      break;
    case 'final':
      if (ec.t > 3.4) {
        const z = s.zone;
        s.ecLost = (z.ecPerdues || 0) + ec.lost;
        z.ecPerdues = 0; z.ecReprise = 0;
        ec.phase = 'fini';
        mgSuccess(z);
      }
      break;
  }
  ec.confirm = false;
}
function ecNote(s) {   // la note rouge de fin : 20/20 si aucun crayon cassé, -2 par crayon, jamais moins de 8
  const perdus = ((s.zone && s.zone.ecPerdues) || 0) + s.ec.lost;
  return Math.max(8, 20 - 2 * perdus);
}
function ecRender(ctx, canvas, s) {
  const ec = s.ec, W = EC.W, H = EC.H;
  if (ec.phase === 'card') { ecCarte(ctx, ec); return; }
  const act = EC_ACTS[ec.act], g = ec.g;
  g.setTransform(0.5, 0, 0, 0.5, 0, 0);
  g.imageSmoothingEnabled = false;
  act.draw(ec.a, g, ec);
  tnPartsDraw(ec, g);
  ctx.save();
  ctx.fillStyle = '#0b1a14'; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;
  const sh = ec.shake * 7;
  ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  ctx.drawImage(ec.lo, 0, 0, W, H);
  ctx.restore();
  if (ec.flash > 0) { ctx.fillStyle = 'rgba(255,60,70,' + (ec.flash * 0.3).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  ecBarre(ctx, ec, act);
  if (act.drawHud) act.drawHud(ec.a, ctx, ec);
  const ba = ec.a && ec.a.banner;
  if (ba && ba.t > 0 && ec.phase === 'play') {
    ctx.save(); ctx.globalAlpha = Math.min(1, ba.t * 2); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 26px sans-serif';
    tnTexte(ctx, ba.text, W / 2, 104, ba.col || '#ffb3a8', '#0c1d18'); ctx.restore();
  }
  if (ec.phase === 'clear' || ec.phase === 'final' || ec.phase === 'dead') {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (ec.phase === 'dead') {
      ctx.fillStyle = 'rgba(8,20,16,' + Math.min(0.85, ec.t * 0.7).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, ec.t * 2); ctx.font = 'bold 40px sans-serif'; tnTexte(ctx, 'LE DERNIER CRAYON CASSE…', W / 2, H / 2, '#ffb3a8', '#0c1d18');
    } else if (ec.phase === 'clear') {
      ctx.globalAlpha = Math.min(1, ec.t * 3) * Math.min(1, (2.1 - ec.t) * 3); ctx.font = 'bold 54px sans-serif'; ctx.shadowColor = '#e9f5d9'; ctx.shadowBlur = 20;
      tnTexte(ctx, 'ÉPREUVE ' + act.num + ' RÉUSSIE', W / 2, H / 2 - 8, '#ffe9a0', '#0c1d18'); ctx.shadowBlur = 0;
    } else {
      // la fin : le texte s'efface dans les dernières 0,4 s et l'écran finit presque noir (le message de victoire s'affiche ensuite par-dessus)
      const sortie = Math.min(1, Math.max(0, (3.4 - ec.t) * 2.5));
      ctx.fillStyle = 'rgba(8,20,16,' + Math.min(0.92, Math.min(0.6, ec.t * 0.6) + (1 - sortie) * 0.5).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.min(1, ec.t * 1.6) * sortie;
      ctx.font = 'bold 44px sans-serif'; tnTexte(ctx, 'L\'INTERRO EST FINIE', W / 2, H / 2 - 70, '#f7f3e4', '#0c1d18');
      ctx.save(); ctx.translate(W / 2, H / 2 + 8); ctx.rotate(-0.1); ctx.font = 'bold 84px sans-serif';
      tnTexte(ctx, ecNote(s) + ' / 20', 0, 0, '#ff6b6b', '#2a0a0a'); ctx.restore();
      ctx.font = 'italic 24px sans-serif'; tnTexte(ctx, 'Le Tableau noir se souvient de quelque chose…', W / 2, H / 2 + 92, '#cfe8d6', '#0c1d18');
    }
    ctx.restore();
  }
}

MINIGAMES['ecole'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    const lo = document.createElement('canvas'); lo.width = EC.LW; lo.height = EC.LH;
    const g = lo.getContext('2d'); g.imageSmoothingEnabled = false;
    const ec = s.ec = {
      lo, g, phase: 'card', act: Math.min(zone.ecReprise || 0, EC_ACTS.length - 1), crayons: EC.CRAYONS, lost: 0,
      t: 0, time: 0, a: null, clicks: [], keysq: [], parts: [], flash: 0, shake: 0, confirm: false
    };
    s.lastT = performance.now();
    s.ecLost = 0;
    s._kd = (e) => {
      const k = e.key.toLowerCase();
      if (gameState === 'miniGame' && (k.indexOf('arrow') === 0 || k === ' ')) e.preventDefault();
      if (k !== 'shift' && k !== 'control' && k !== 'alt' && k !== 'meta' && !e.repeat) { ec.confirm = true; ec.keysq.push(k); }
    };
    s._pd = (e) => {
      ec.confirm = true;
      ec.clicks.push(mgPointerPos(canvas, e));
      if (e.cancelable) e.preventDefault();
    };
    window.addEventListener('keydown', s._kd);
    canvas.addEventListener('pointerdown', s._pd);
    canvas.style.touchAction = 'none';
    s._canvas = canvas;
  },
  update(ctx, canvas, s) {
    const now = performance.now();
    const dt = Math.min(0.05, (now - s.lastT) / 1000);
    s.lastT = now;
    ecTick(s, dt);
    if (s.over) return;
    ecRender(ctx, canvas, s);
  },
  cleanup() {
    const s = mgState; if (!s) return;
    window.removeEventListener('keydown', s._kd);
    if (s._canvas) s._canvas.removeEventListener('pointerdown', s._pd);
  }
};
