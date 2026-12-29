/* ============================================================
   js/minijeux/kermesse.js — Quête d'indice de la Famille « La Kermesse » (type 'kermesse') : chef d'orchestre des 3 stands (barbes à papa, entrées, décor, écrans de fin).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LA KERMESSE DE FAMILLE (v21.16) — la vraie quête de l'indice « barbe » (zone de la Famille), à la place du bouton « Fouiller ».
   La machine à barbe à papa a vu passer le voleur, mais elle ne parle qu'à ceux qui ont fait le tour des stands. Trois stands TRÈS différents,
   inspirés de gros succès mobiles :
     Stand 1  Le Coupe-Fruits — trancher les fruits qui sautent, éviter les pétards, façon « Fruit Ninja » (kermesse-fruits.js)
     Stand 2  La Pile de Peluches — lâcher des peluches qui fusionnent quand elles sont pareilles, façon « Suika / jeu de la pastèque » (kermesse-peluches.js)
     Stand 3  La Chenille — le manège ramasse toute la bande sans se mordre la queue, façon « Snake / Slither.io » (kermesse-chenille.js)
   RÈGLES COMMUNES (même schéma que les autres quêtes) : 4 BARBES À PAPA (= 4 vies) PAR STAND, toutes fraîches au début de chaque stand. Une erreur en
   fait tomber une ; à zéro : défaite, et « Rejouer » reprend AU DÉBUT DU STAND où l'on est tombé (zone.kmReprise). Étoiles (etoiles.js) : toutes les
   barbes à papa tombées comptent (★★★ ≤ 1, ★★ ≤ 4). Commandes : un seul doigt (ou la souris) ; au clavier : flèches / espace (sauf le Coupe-Fruits). Pas de joystick.
   L'ORDRE DE CHARGEMENT des fichiers kermesse-*.js = l'ordre des stands dans KM_ACTS.
   Chaque stand : { num, nom, sous, tips, echec, init(a, rnd, km), entree(a, ev, km) (ev = { t: 'd' | 'm' | 'u' | 'x', x, y, souris }), step(a, dt, km) -> 'hit' | 'win' | null,
   onHit(a, km), pos(a), draw(a, ctx, km), hud(a), drawHud(a, ctx, km) (facultatif) }. Le doigt posé est dans km.ptr, les touches tenues dans km.keys.
   La logique ne touche jamais au dessin : elle se teste sans navigateur. Réutilise tnRng / tnBurst… (tenebres.js), amTuile (amis-outils.js) et spPerso (sport.js).
   ===================================================================== */
const KM = { W: 800, H: 500, BARBES: 4, CARTE_AUTO: 9 };
const KM_ACTS = [];   // remplis par kermesse-fruits.js, kermesse-peluches.js, kermesse-chenille.js (dans cet ordre)

/* ---------- le décor : la kermesse le soir ---------- */
function kmPeindreFoire(g) {   // en 400×250 (le sol commence à y = 196)
  const ciel = ['#3b2f5e', '#54396a', '#7a466c', '#a85a66', '#d67a5c', '#f0a45a'];
  for (let i = 0; i < ciel.length; i++) aR(g, 0, i * 30, 400, 30, ciel[i]);
  for (let i = 1; i < ciel.length; i++) for (let x = (i % 2) * 2; x < 400; x += 4) aR(g, x, i * 30 - 1, 2, 2, ciel[i]);
  for (let i = 0; i < 40; i++) aR(g, Math.floor(hash2(i, 1, 21) * 400), Math.floor(hash2(i, 2, 21) * 70), 1, 1, '#fff6dd');
  // la grande roue
  const cx = 330, cy = 112, R = 62;
  g.fillStyle = '#2a2147';
  for (let k = 0; k < 180; k++) { const an = k / 180 * 6.2832; g.fillRect(Math.round(cx + Math.cos(an) * R), Math.round(cy + Math.sin(an) * R), 2, 2); }
  for (let k = 0; k < 10; k++) {
    const an = k / 10 * 6.2832 + 0.2;
    for (let d = 0; d < R; d += 1.5) g.fillRect(Math.round(cx + Math.cos(an) * d), Math.round(cy + Math.sin(an) * d), 1, 1);
    aR(g, Math.round(cx + Math.cos(an) * R) - 4, Math.round(cy + Math.sin(an) * R) - 2, 9, 7, ['#c8462e', '#ffd23f', '#4a86b8', '#6fd06a'][k % 4]);
  }
  for (let i = 0; i < 84; i++) { aR(g, cx - Math.round(i * 0.4), cy + i, 3, 1, '#2a2147'); aR(g, cx + Math.round(i * 0.4), cy + i, 3, 1, '#2a2147'); }
  // les chapiteaux rayés
  for (const [x, l, h, col] of [[-12, 92, 62, '#c8462e'], [92, 70, 46, '#4a86b8'], [196, 82, 54, '#c8462e'], [350, 66, 42, '#4a9a5a']]) {
    const base = 196, mi = x + l / 2;
    for (let y = 0; y < h * 0.55; y++) {
      const w = Math.round(6 + (l - 6) * (y / (h * 0.55)));
      for (let dx = 0; dx < w; dx++) aR(g, Math.round(mi - w / 2) + dx, base - h + y, 1, 1, Math.floor(dx / w * 7) % 2 ? '#f6efdc' : col);
    }
    for (let dx = 0; dx < l; dx += 10) { aR(g, x + dx, base - Math.round(h * 0.45), 5, Math.round(h * 0.45), col); aR(g, x + dx + 5, base - Math.round(h * 0.45), 5, Math.round(h * 0.45), '#f6efdc'); }
    aR(g, x, base - Math.round(h * 0.45) - 2, l, 3, OUT);
    aR(g, Math.round(mi), base - h - 8, 1, 8, OUT); aR(g, Math.round(mi) + 1, base - h - 8, 6, 4, '#ffd23f');
  }
  // l'herbe
  aR(g, 0, 196, 400, 54, '#4a8a3a'); aR(g, 0, 196, 400, 2, OUT); aR(g, 0, 198, 400, 2, '#7ac05a');
  for (let i = 0; i < 260; i++) aR(g, Math.floor(hash2(i, 3, 21) * 400), 202 + Math.floor(hash2(i, 4, 21) * 46), 2, 1, hash2(i, 5, 21) < 0.5 ? '#3d7532' : '#5ea24a');
  // les guirlandes
  for (const [y0, creux] of [[6, 16], [26, 10]]) for (let x = 0; x < 400; x += 2) {
    const u = (x % 100) / 100, y = y0 + Math.round(Math.sin(u * 3.1416) * creux);
    aR(g, x, y, 2, 1, OUT);
    if (x % 14 === 0) { const col = ['#ffd23f', '#ff8fa8', '#8ec9ea', '#9fe08a'][(x / 14) % 4]; aR(g, x - 1, y + 1, 3, 4, col); aR(g, x, y + 2, 1, 1, '#ffffff'); }
  }
}
function kmFond(ctx) { daDecor(ctx, 'foire', kmPeindreFoire); }

function kmCarte(ctx, km) {
  const act = KM_ACTS[km.act];
  kmFond(ctx);
  daCarte(ctx, {
    theme: 'foire', quete: 'LA KERMESSE', n: KM_ACTS.length, i: km.act, icone: 'barbe', etape: 'STAND ' + act.num + ' / ' + KM_ACTS.length,
    nom: act.nom, sous: act.sous, tips: act.tips, t: km.t, prompt: tnTactile() ? '▶ Touche l\'écran pour commencer' : '▶ Clique ou appuie sur une touche'
  });
}
function kmBarre(ctx, km, act) {
  daBarre(ctx, { theme: 'foire', icone: 'barbe', vies: km.barbes, max: KM.BARBES, num: 'STAND ' + act.num, nom: act.nom.toUpperCase(), droite: act.hud(km.a) });
}

// la machine à barbe à papa : le témoin de la quête (dessinée pour l'écran de fin)
function kmMachine(ctx, x, y, t) {
  daCadre(ctx, x - 70, y - 52, 140, 62, '#c8462e', 4);
  daR(ctx, x - 66, y - 48, 132, 4, '#e8705a'); daR(ctx, x - 66, y + 2, 132, 4, '#8e2f20');
  for (let i = 0; i < 5; i++) daR(ctx, x - 54 + i * 26, y - 40, 12, 38, '#f6efdc');
  daCadre(ctx, x - 80, y - 72, 160, 24, '#c4cad4', 4); daR(ctx, x - 76, y - 68, 152, 4, '#ffffff');
  for (let i = 0; i < 9; i++) { const an = t * 5 + i * 0.7; daR(ctx, Math.round((x + Math.cos(an) * (48 + (i % 3) * 8)) / 2) * 2, Math.round((y - 62 + Math.sin(an) * 6) / 2) * 2, 6, 2, '#ff8fc0'); }
  // le bâton et la barbe à papa géante
  daR(ctx, x - 4, y - 122, 8, 56, OUT); daR(ctx, x - 2, y - 120, 4, 52, '#f1d3a0');
  const b = [[0, -150, 34], [-28, -138, 24], [30, -140, 22], [-16, -168, 24], [18, -170, 26], [0, -186, 18]];
  for (const [dx, dy, r] of b) daDisque(ctx, x + dx, y + dy, r + 4, OUT);
  for (const [dx, dy, r] of b) daDisque(ctx, x + dx, y + dy, r, '#ff8fc0');
  for (const [dx, dy, r] of b) daDisque(ctx, x + dx - 6, y + dy - 6, Math.round(r * 0.55), '#ffb8d8');
  for (const s of [-1, 1]) { daR(ctx, x + s * 14 - 4, y - 158, 8, 10, OUT); daR(ctx, x + s * 14 - 2, y - 156, 2, 2, '#ffffff'); }
  daR(ctx, x - 8, y - 140, 16, 4, OUT); daR(ctx, x - 4, y - 136, 8, 4, OUT);
}

/* ---------- le jeu (interface attendue par noyau.js) ---------- */
function kmDebutActe(s) {
  const km = s.km, act = KM_ACTS[km.act];
  km.a = { banner: null }; km.parts.length = 0; km.evq.length = 0;
  km.barbes = KM.BARBES;   // quatre barbes à papa fraîches au début de chaque stand (km.lost, lui, garde le compte pour les étoiles)
  act.init(km.a, tnRng((Math.random() * 1e9) | 0), km);
  km.phase = 'play'; km.t = 0; km.flash = 0;
  Snd.play('go');
}
function kmErreur(s) {
  const km = s.km, act = KM_ACTS[km.act], p = act.pos(km.a);
  km.barbes--; km.lost++;
  Snd.play('crash');
  km.flash = 1; km.shake = 0.6;
  tnBurst(km, p.x, p.y, 22, '#ff8fc0', 220, 0.8, 2);
  tnBurst(km, p.x, p.y, 10, '#ff5a6e', 160, 0.6, 2);
  if (km.barbes <= 0) { km.phase = 'dead'; km.t = 0; Snd.play('fail'); return; }
  act.onHit(km.a, km);
}
function kmTick(s, dt) {   // toute la logique d'un pas de temps (sans dessin : testable)
  const km = s.km;
  km.t += dt; km.time += dt;
  km.flash = Math.max(0, km.flash - dt * 2.2); km.shake = Math.max(0, km.shake - dt * 3);
  tnPartsStep(km, dt);
  const act = KM_ACTS[km.act];
  if (km.a && km.a.banner) km.a.banner.t -= dt;
  switch (km.phase) {
    case 'card':
      km.evq.length = 0;
      if (km.t > KM.CARTE_AUTO || (km.confirm && km.t > 0.5)) kmDebutActe(s);
      break;
    case 'play': {
      for (const ev of km.evq) act.entree(km.a, ev, km);
      km.evq.length = 0;
      const ev = act.step(km.a, dt, km);
      if (ev === 'hit') kmErreur(s);
      else if (ev === 'win') { km.phase = 'clear'; km.t = 0; Snd.play('unlock'); const p = act.pos(km.a); tnBurst(km, p.x, p.y, 46, '#ffe27a', 300, 1.2, 2); tnBurst(km, p.x, p.y, 28, '#ff8fc0', 220, 1.4, 2); }
      break;
    }
    case 'clear':
      km.evq.length = 0;
      if (km.t > 2.1) {
        if (km.act + 1 < KM_ACTS.length) { km.act++; km.phase = 'card'; km.t = 0; km.confirm = false; }
        else { km.phase = 'final'; km.t = 0; }
      }
      break;
    case 'dead':
      if (km.t > 1.7) {
        const z = s.zone;
        z.kmReprise = km.act; z.kmPerdues = (z.kmPerdues || 0) + km.lost;   // km.lost compte aussi la dernière, et celles des stands déjà passés
        km.phase = 'fini';
        mgFail(z, 'Ta dernière barbe à papa est tombée par terre... ' + act.echec.msg + ' (stand ' + act.num + ' : ' + act.nom + '). Pas de panique : tu le reprendras au début, avec quatre barbes à papa toutes fraîches. 🍭');
      }
      break;
    case 'final':
      if (km.t > 3.6) {
        const z = s.zone;
        s.kmLost = (z.kmPerdues || 0) + km.lost;
        z.kmPerdues = 0; z.kmReprise = 0;
        km.phase = 'fini';
        mgSuccess(z);
      }
      break;
  }
  km.confirm = false;
}
function kmRender(ctx, canvas, s) {
  const km = s.km, W = KM.W, H = KM.H;
  daImage(ctx);
  if (km.phase === 'card') { kmCarte(ctx, km); return; }
  const act = KM_ACTS[km.act];
  ctx.save();
  const sh = km.shake * 6;
  ctx.translate(Math.round((Math.random() - 0.5) * sh / 2) * 2, Math.round((Math.random() - 0.5) * sh / 2) * 2);
  act.draw(km.a, ctx, km);
  tnPartsDraw(km, ctx);
  ctx.restore();
  if (km.flash > 0) { ctx.fillStyle = 'rgba(255,60,70,' + (km.flash * 0.28).toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); }
  kmBarre(ctx, km, act);
  if (act.drawHud) act.drawHud(km.a, ctx, km);
  const ba = km.a && km.a.banner;
  if (ba && ba.t > 0 && km.phase === 'play') daEtiquette(ctx, ba.text, W / 2, ba.y || 120, ba.col || '#ffe38a', 2, 'foire', Math.min(1, ba.t * 2));
  if (km.phase === 'dead') {
    daVoile(ctx, Math.min(0.8, km.t * 0.7));
    daGrandTitre(ctx, act.echec.titre, H / 2, 'foire', '#ffd0c8', Math.min(1, km.t * 2));
  } else if (km.phase === 'clear') {
    daGrandTitre(ctx, 'STAND ' + act.num + ' RÉUSSI', H / 2, 'foire', '#ffe9a0', Math.min(1, km.t * 3) * Math.min(1, (2.1 - km.t) * 3));
  } else if (km.phase === 'final') {
    const sortie = Math.min(1, Math.max(0, (3.6 - km.t) * 2.5));
    daVoile(ctx, Math.min(0.92, Math.min(0.6, km.t * 0.6) + (1 - sortie) * 0.5));
    const a = Math.min(1, km.t * 1.6) * sortie;
    daGrandTitre(ctx, 'TOUS LES STANDS SONT FAITS !', 88, 'foire', '#fff6dd', a);
    ctx.save(); ctx.globalAlpha = a;
    kmMachine(ctx, W / 2 + 80, 376, km.t);
    spPerso(ctx, state.persoActif, W / 2 - 100, 386, 128, 'right', 0, false);
    daTexte(ctx, 'La machine à barbe à papa a quelque chose à raconter…', W / 2, 424, '#ffe6c4', 2);
    ctx.restore();
  }
}

MINIGAMES['kermesse'] = {
  type: 'canvas',
  init(canvas, zone, s) {
    s.zone = zone;
    daCanvas(canvas);
    const km = s.km = {
      phase: 'card', act: Math.min(zone.kmReprise || 0, KM_ACTS.length - 1), barbes: KM.BARBES, lost: 0,
      t: 0, time: 0, a: null, evq: [], ptr: { down: false, x: 0, y: 0 }, keys: {}, parts: [], flash: 0, shake: 0, confirm: false
    };
    s.lastT = performance.now();
    s.kmLost = 0;
    s._kd = (e) => {
      const k = e.key.toLowerCase();
      if (k.indexOf('arrow') === 0 || k === ' ') e.preventDefault();
      if (k === 'shift' || k === 'control' || k === 'alt' || k === 'meta') return;
      km.keys[k] = true;
      if (!e.repeat) { km.confirm = true; km.evq.push({ t: 'k', k, x: 0, y: 0 }); }
    };
    s._ku = (e) => { km.keys[e.key.toLowerCase()] = false; };
    s._bl = () => { km.keys = {}; km.ptr.down = false; };
    const ev = (t, e) => { const p = mgPointerPos(canvas, e); km.ptr.x = p.x; km.ptr.y = p.y; km.evq.push({ t, x: p.x, y: p.y, souris: e.pointerType === 'mouse' }); };
    s._pd = (e) => {
      km.confirm = true; km.ptr.down = true; ev('d', e);
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      if (e.cancelable) e.preventDefault();
    };
    s._pm = (e) => {
      // un doigt qui glisse vite donne plusieurs positions par image : on les prend toutes (la lame du Coupe-Fruits)
      const liste = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (liste && liste.length) for (const c of liste) ev('m', c); else ev('m', e);
      if (e.cancelable) e.preventDefault();
    };
    s._pu = (e) => { km.ptr.down = false; ev('u', e); };
    s._pc = () => { km.ptr.down = false; km.evq.push({ t: 'x', x: 0, y: 0 }); };
    window.addEventListener('keydown', s._kd);
    window.addEventListener('keyup', s._ku);
    window.addEventListener('blur', s._bl);
    canvas.addEventListener('pointerdown', s._pd);
    canvas.addEventListener('pointermove', s._pm);
    canvas.addEventListener('pointerup', s._pu);
    canvas.addEventListener('pointercancel', s._pc);
    canvas.style.touchAction = 'none';
    s._canvas = canvas;
  },
  update(ctx, canvas, s) {
    const now = performance.now();
    const dt = Math.min(0.05, (now - s.lastT) / 1000);
    s.lastT = now;
    kmTick(s, dt);
    if (s.over) return;
    ctx.imageSmoothingEnabled = false;
    kmRender(ctx, canvas, s);
  },
  cleanup() {
    const s = mgState; if (!s) return;
    window.removeEventListener('keydown', s._kd); window.removeEventListener('keyup', s._ku); window.removeEventListener('blur', s._bl);
    if (s._canvas) {
      s._canvas.removeEventListener('pointerdown', s._pd); s._canvas.removeEventListener('pointermove', s._pm);
      s._canvas.removeEventListener('pointerup', s._pu); s._canvas.removeEventListener('pointercancel', s._pc);
    }
  }
};
