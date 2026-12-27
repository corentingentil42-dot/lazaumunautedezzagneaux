/* ============================================================
   js/minijeux/sport-soleil.js — École, EPS, épreuve 3 « 1, 2, 3, Soleil ! » : courir tant que le prof a le dos tourné, se figer quand il regarde (façon Squid Game).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 3 — 1, 2, 3, SOLEIL ! On MAINTIENT (doigt, souris, espace ou flèche droite) pour courir, on LÂCHE pour se figer. Le prof compte le dos tourné
   (« 1… 2… 3… »), se met de profil en criant « SOLEIL ! » (l'avertissement, SPS.ALERTE s) puis regarde : quiconque bouge encore est renvoyé en arrière
   et vide une gourde. Manches 2 et 3 : des fausses alertes (« SOLDES ! », « SOLFÈGE ! ») où il ne se retourne pas. Trois manches d'affilée, avec un
   chrono par manche (écoulé = une gourde, on recommence la manche). Deux potes courent à côté, pour l'ambiance (ils se font prendre aussi).
   ===================================================================== */
const SPS = { X0: 70, FIN: 650, V: 92, ACC: 620, FREIN: 950, GRACE: 0.14, TEMPS: 40, RECUL: 140, MANCHES: 3, PIEDS: 448 };
const SPS_FEINTES = ['SOLDES !', 'SOLFÈGE !', 'SOLIDE !'];

function spsCycle(a, delai) {   // le prof se remet à compter, dos tourné
  const m = a.manche;
  a.etat = 'dos'; a.t = -(delai || 0);
  a.duree = (m === 2 ? 1.0 : 1.4) + a.rnd() * (m === 2 ? 1.5 : 1.4);
  a.alerte = m === 2 ? 0.34 : 0.42;
  a.feinte = m > 0 && !a.avantFeinte && a.rnd() < 0.28 ? SPS_FEINTES[Math.floor(a.rnd() * SPS_FEINTES.length)] : null;
  a.avantFeinte = !!a.feinte;
}
function spsManche(a) {
  a.x = SPS.X0; a.v = 0; a.chrono = SPS.TEMPS; a.avantFeinte = false; a.gele = false;
  for (const c of a.copains) { c.x = SPS.X0; c.v = 0; c.pris = 0; }
  spsCycle(a, 0.3);
}
function spsMot(a) {   // ce que le prof est en train de dire
  if (a.etat === 'regarde') return '…';
  if (a.t < 0) return '';
  if (a.t >= a.duree - a.alerte) return a.feinte || 'SOLEIL !';
  const f = a.t / (a.duree - a.alerte);
  return f < 0.34 ? '1…' : (f < 0.67 ? '1… 2…' : '1… 2… 3…');
}

SP_ACTS.push({
  echec: { titre: 'ÉLIMINÉ !', msg: 'Le prof t\'a trop souvent vu bouger.' },
  num: 3, nom: '1, 2, 3, Soleil !', sous: 'Personne ne bouge quand le prof regarde',
  tips: ['MAINTIENS le doigt (ou espace) pour courir, LÂCHE pour te figer. Quand le prof crie « SOLEIL ! », lâche tout de suite : il va se retourner.',
         'S\'il te voit bouger : retour en arrière et une gourde vide. Attention aux fausses alertes. Touche le mur trois fois (avant la fin du chrono).'],

  init(a, rnd) {
    a.rnd = rnd; a.manche = 0; a.vu = 0; a.banner = null; a.temps = 0;
    const autres = ecMelange(PERSONNAGES.map(p => p.id).filter(id => id !== state.persoActif), rnd);
    a.copains = [{ id: autres[0], pieds: 386, h: 80, v0: 80 }, { id: autres[1], pieds: 416, h: 88, v0: 88 }];
    spsManche(a);
  },
  entree() {},

  step(a, dt, sp) {
    a.temps += dt; a.vu = Math.max(0, a.vu - dt);
    a.t += dt;
    if (a.etat === 'dos' && a.t >= a.duree) {
      if (a.feinte) spsCycle(a);
      else { a.etat = 'regarde'; a.t = 0; a.duree = 0.9 + a.rnd() * 1.1; Snd.play('beep'); }
    } else if (a.etat === 'regarde' && a.t >= a.duree) spsCycle(a);
    if (a.etat === 'dos' && a.t >= a.duree - a.alerte && a.t - dt < a.duree - a.alerte) Snd.play('sifflet');
    // le joueur
    if (a.etat !== 'regarde') a.gele = false;   // une fois pris, on reste figé jusqu'à ce qu'il se retourne
    const k = sp.keys, court = !a.gele && (sp.ptr.down || k[' '] || k.arrowright || k.d);
    a.v = court ? Math.min(SPS.V, a.v + SPS.ACC * dt) : Math.max(0, a.v - SPS.FREIN * dt);
    a.x = Math.min(SPS.FIN, a.x + a.v * dt);
    // les potes : ils s'arrêtent à l'alerte, chacun avec son temps de réaction (parfois trop tard)
    for (const c of a.copains) {
      if (c.pris > 0) { c.pris -= dt; if (c.pris <= 0) c.x = SPS.X0; continue; }
      if (a.etat === 'dos' && a.t >= 0 && a.t < a.duree - a.alerte) { c.reaction = null; c.v = Math.min(c.v0, c.v + 500 * dt); }
      else {
        if (c.reaction == null) c.reaction = a.rnd() < 0.1 ? a.alerte + 0.5 : a.rnd() * a.alerte;
        if (a.etat === 'regarde' || a.t > a.duree - a.alerte + c.reaction) c.v = Math.max(0, c.v - SPS.FREIN * dt);
        if (a.etat === 'regarde' && a.t > SPS.GRACE && c.v > 6) { c.pris = 1.2; c.v = 0; }
      }
      c.x = Math.min(SPS.FIN - 20, c.x + c.v * dt);
    }
    if (a.etat === 'regarde' && a.t > SPS.GRACE && a.v > 6) { a.vu = 1.2; a.motif = 'vu'; return 'hit'; }
    a.chrono -= dt;
    if (a.chrono <= 0) { a.motif = 'chrono'; return 'hit'; }
    if (a.x >= SPS.FIN) {
      a.manche++;
      tnBurst(sp, SPS.FIN + 30, SPS.PIEDS - 60, 30, '#ffe27a', 220, 0.9, 2);
      if (a.manche >= SPS.MANCHES) return 'win';
      Snd.play('unlock'); spsManche(a);
      a.banner = { text: 'Manche ' + (a.manche + 1) + ' : attention aux fausses alertes !', t: 1.8, col: '#ffe27a', y: 130 };
    }
    return null;
  },
  onHit(a) {
    if (a.motif === 'chrono') { spsManche(a); a.banner = { text: 'Temps écoulé ! On recommence la manche.', t: 1.6, col: '#ffb3a8', y: 130 }; return; }
    a.x = Math.max(SPS.X0, a.x - SPS.RECUL); a.v = 0; a.gele = true;
    a.duree = a.t + 0.9;   // le prof te fixe encore un peu, puis se retourne
    a.banner = { text: 'VU ! Retour en arrière.', t: 1.4, col: '#ffb3a8', y: 130 };
    a.t = Math.max(a.t, SPS.GRACE);
  },
  pos(a) { return { x: a.x, y: SPS.PIEDS - 50 }; },

  draw(a, ctx, sp) {
    spFond(ctx);
    // la piste : trois couloirs et la ligne de départ
    daR(ctx, 0, 372, SP.W, 92, '#c4603f');
    for (let y = 372; y <= 462; y += 30) daR(ctx, 0, y, SP.W, 2, '#f6efdc');
    daR(ctx, 0, 464, SP.W, 4, OUT);
    for (let y = 374; y < 462; y += 8) { daR(ctx, SPS.X0 + 24, y, 4, 4, '#f6efdc'); daR(ctx, SPS.FIN + 26, y, 8, 4, '#f6efdc'); daR(ctx, SPS.FIN + 34, y + 4, 8, 4, '#f6efdc'); }
    const regarde = a.etat === 'regarde', profil = a.etat === 'dos' && !a.feinte && a.t >= a.duree - a.alerte;
    spsProf(ctx, 724, 420, regarde ? 2 : (profil ? 1 : 0));
    for (const c of a.copains) {
      spPerso(ctx, c.id, c.x, c.pieds + 8, c.h, c.pris > 0 ? 'down' : 'right', Math.floor(c.x / 9), c.v > 6);
      if (c.pris > 0) daTexte(ctx, '!', c.x, c.pieds - c.h - 2, '#ff6b5a', 3);
    }
    spPerso(ctx, state.persoActif, a.x, SPS.PIEDS + 8, 100, a.vu > 0 ? 'down' : 'right', Math.floor(a.x / 9), a.v > 6);
    if (a.vu > 0) daTexte(ctx, '!', a.x, SPS.PIEDS - 104, '#ff6b5a', 4);
    // la bulle du prof
    const mot = spsMot(a);
    if (mot) {
      const alerte = mot !== '…' && !/^1/.test(mot), s = alerte ? 3 : 2;
      const w = Math.max(70, daMesure(mot, s) + 30), x = Math.min(SP.W - w - 8, 724 - w / 2), y = 236;
      daCadre(ctx, x, y, Math.round(w / 2) * 2, 48, regarde ? '#ffd0c8' : (alerte ? '#ffe38a' : '#fff6dd'), 4);
      daR(ctx, 712, y + 46, 16, 8, OUT); daR(ctx, 716, y + 44, 8, 8, regarde ? '#ffd0c8' : (alerte ? '#ffe38a' : '#fff6dd'));
      daTexte(ctx, mot, x + w / 2, y + 23, '#4a2c17', s, { contour: false });
    }
    if (regarde) { ctx.fillStyle = 'rgba(200,40,40,0.10)'; ctx.fillRect(0, 40, SP.W, SP.H - 40); }
    if (a.manche === 0 && a.x <= SPS.X0 + 1 && a.temps < 12 && !(a.banner && a.banner.t > 0)) daEtiquette(ctx, tnTactile() ? 'Maintiens le doigt pour courir' : 'Maintiens le clic (ou espace) pour courir', SP.W / 2, 130, '#fff6dd', 2, 'gym', 0.8 + 0.2 * Math.sin(sp.time * 4));
  },
  drawHud(a, ctx) {
    const f = a.chrono / SPS.TEMPS;
    daJauge(ctx, 250, 56, 300, 10, f, daColJauge(f));
  },
  hud(a) { return 'Manche ' + Math.min(SPS.MANCHES, a.manche + 1) + ' / ' + SPS.MANCHES; }
});

// le prof de sport : de dos (0), de profil (1), de face (2) — survêtement, casquette et sifflet, dessiné case par case
function spsProf(ctx, x, pieds, vue) {
  const c = daPixeliser('prof:' + vue, 40, 68, g => {
    const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const peau = '#eab58c', ombre = '#c98e68', veste = '#2f7d5a', vesteC = '#46a478', vesteO = '#1f5a40';
    R(11, 46, 8, 18, '#2b3550'); R(21, 46, 8, 18, '#2b3550'); R(13, 46, 2, 17, '#f6efdc'); R(25, 46, 2, 17, '#f6efdc');   // jambes
    R(8, 63, 12, 5, '#f6efdc'); R(20, 63, 12, 5, '#f6efdc');   // baskets
    R(9, 24, 22, 23, veste); R(9, 24, 22, 3, vesteC); R(27, 27, 4, 20, vesteO);   // veste
    R(4, 26, 6, 17, veste); R(30, 26, 6, 17, vesteO); R(4, 43, 6, 5, peau); R(30, 43, 6, 5, ombre);   // bras
    R(17, 21, 6, 4, ombre);
    R(11, 6, 18, 17, peau); R(25, 8, 4, 14, ombre);   // tête
    R(10, 4, 20, 6, '#c8462e'); R(12, 2, 16, 2, '#c8462e'); R(12, 4, 10, 2, '#e8705a');   // casquette
    if (vue === 0) { R(11, 10, 18, 9, '#5a3a22'); R(17, 9, 6, 2, '#e8705a'); R(19, 26, 2, 19, vesteO); R(12, 30, 16, 6, '#f6efdc'); R(15, 32, 2, 3, veste); R(19, 32, 2, 3, veste); R(23, 32, 2, 3, veste); }
    else {
      const d = vue === 1 ? 5 : 0;
      R(19, 26, 2, 19, '#f6efdc');
      R(13 + d, 13, 4, 4, '#2a1c14'); if (vue === 2) R(23, 13, 4, 4, '#2a1c14');
      R(12 + d, 11, 6, 2, '#5a3a22'); if (vue === 2) R(22, 11, 6, 2, '#5a3a22');
      R(15 + d, 19, 10 - d, 3, '#5a3a22');   // moustache
      R(9, 8, 3, 8, '#5a3a22'); if (vue === 2) R(28, 8, 3, 8, '#5a3a22');
      R(17 + d, 29, 6, 5, '#ffd23f'); R(15 + d, 24, 2, 6, '#d9951a'); if (vue === 2) R(23, 24, 2, 6, '#d9951a');   // sifflet
      if (vue === 1) R(29, 6, 8, 3, '#c8462e');
    }
  });
  daPose(ctx, c, x, pieds - 70, 2);
}
