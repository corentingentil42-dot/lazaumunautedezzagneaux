/* ============================================================
   js/minijeux/ecole-cloches.js — École, épreuve 2 « Les Cloches » : une mélodie de 5 cloches qui s'allonge (3 à 7 notes), à écouter puis rejouer (jeu de mémoire).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 2 — LES CLOCHES (genre « Simon »). Cinq cloches de couleurs et de notes différentes. Le Tableau en joue une mélodie, on la rejoue
   dans le même ordre. 5 manches : la mélodie fait 3, 4, 5, 6 puis 7 notes, et c'est toujours la MÊME mélodie qui s'allonge (on peut s'en
   souvenir). Une erreur casse un crayon et la manche REJOUE la mélodie depuis le début (la même). Chaque cloche a aussi un symbole (▲ ● ■ ◆ ★)
   et un chiffre (1 2 3 4 5 au clavier) : on peut jouer sans distinguer les couleurs. Réglages : EC_CLOCHES (en haut).
   ===================================================================== */
const EC_CLOCHES = {
  LONGUEURS: [3, 4, 5, 6, 7], ALLUME: 0.46, ALLUME_MIN: 0.34, ECART: 0.2, PAUSE: 1.0, BRAVO: 0.9, LUEUR: 0.3,
  Y: 262, L: 130, ECART_X: 18,
  PADS: [
    { sombre: '#8d2f35', vif: '#ff6b6b', sym: 'tri', touche: '1' },
    { sombre: '#9a7a1b', vif: '#ffd84a', sym: 'rond', touche: '2' },
    { sombre: '#2f7a46', vif: '#5be384', sym: 'carre', touche: '3' },
    { sombre: '#2d559a', vif: '#6fb0ff', sym: 'losange', touche: '4' },
    { sombre: '#6a3f9c', vif: '#c79bff', sym: 'etoile', touche: '5' }   // v21.3 : 5ᵉ cloche (demande de Coco : l'épreuve était trop facile)
  ]
};
function ecPadX(i) { const P = EC_CLOCHES, N = P.PADS.length, tot = N * P.L + (N - 1) * P.ECART_X; return (EC.W - tot) / 2 + i * (P.L + P.ECART_X) + P.L / 2; }
function ecSymbole(g, sym, x, y, r, col) {
  const c = daPixeliser('sym:' + sym + col, 28, 28, h => {
    h.fillStyle = col; h.beginPath(); const x = 14, y = 14, r = 11;
    if (sym === 'tri') { h.moveTo(x, y - r); h.lineTo(x + r * 1.05, y + r * 0.8); h.lineTo(x - r * 1.05, y + r * 0.8); }
    else if (sym === 'rond') h.arc(x, y, r, 0, 6.2832);
    else if (sym === 'carre') h.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    else if (sym === 'etoile') { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.5 : r * 1.2; if (k) h.lineTo(x + Math.cos(a) * rr, y + 1 + Math.sin(a) * rr); else h.moveTo(x + Math.cos(a) * rr, y + 1 + Math.sin(a) * rr); } }
    else { h.moveTo(x, y - r * 1.15); h.lineTo(x + r * 0.9, y); h.lineTo(x, y + r * 1.15); h.lineTo(x - r * 0.9, y); }
    h.fill();
  });
  daPose(g, c, x, y, 2);
}
// une cloche dessinée en pixel art (56×56), à la couleur demandée
function ecCloche(col) {
  return daPixeliser('cloche:' + col, 58, 58, h => {
    const corps = c => { h.fillStyle = c; h.beginPath(); h.moveTo(29, 6); h.bezierCurveTo(44, 6, 45, 22, 46, 32); h.bezierCurveTo(47, 40, 50, 42, 54, 45); h.lineTo(4, 45); h.bezierCurveTo(8, 42, 11, 40, 12, 32); h.bezierCurveTo(13, 22, 14, 6, 29, 6); h.fill(); };
    h.fillStyle = '#c58f52'; h.fillRect(24, 0, 10, 8);                                   // l'anse
    corps(col);
    h.save(); h.globalCompositeOperation = 'source-atop'; h.fillStyle = 'rgba(0,0,0,0.25)'; h.fillRect(38, 0, 20, 46); h.fillStyle = 'rgba(255,255,255,0.3)'; h.fillRect(17, 12, 5, 26); h.restore();
    h.fillStyle = col; h.fillRect(2, 45, 54, 6); h.fillStyle = 'rgba(255,255,255,0.3)'; h.fillRect(2, 45, 54, 2);
    h.fillStyle = '#c58f52'; h.beginPath(); h.arc(29, 54, 4.5, 0, 6.2832); h.fill();       // le battant
  });
}

EC_ACTS.push({
  num: 2, nom: 'Les Cloches', sous: 'Écoute la mélodie, puis rejoue-la',
  tips: ['Le Tableau joue une mélodie avec cinq cloches. Quand c\'est à toi, rejoue-la dans le même ordre.',
         'Elle s\'allonge à chaque manche (3 notes, puis 4, 5, 6 et 7). Une erreur casse un crayon et la manche recommence. Clavier : 1 2 3 4 5.'],

  init(a, rnd) {
    const P = EC_CLOCHES, max = P.LONGUEURS[P.LONGUEURS.length - 1];
    a.seq = [];
    while (a.seq.length < max) {   // pas trois fois la même cloche d'affilée (frustrant, et dur à compter)
      const p = Math.floor(rnd() * P.PADS.length), n = a.seq.length;
      if (n >= 2 && a.seq[n - 1] === p && a.seq[n - 2] === p) continue;
      a.seq.push(p);
    }
    a.manche = 0; a.etat = 'pret'; a.t = P.PAUSE; a.i = 0; a.pos = 0; a.lueur = P.PADS.map(() => 0); a.dernier = 1; a.ev = null; a.tt = 0;
  },
  longueur(a) { return EC_CLOCHES.LONGUEURS[a.manche]; },
  vitesse(a) { const P = EC_CLOCHES; return P.ALLUME - (P.ALLUME - P.ALLUME_MIN) * (a.manche / (P.LONGUEURS.length - 1)); },
  sonner(a, p) { a.lueur[p] = EC_CLOCHES.LUEUR; a.dernier = p; Snd.play('cloche' + p); },
  appuyer(a, p) {
    if (a.etat !== 'joue') return;
    this.sonner(a, p);
    if (p === a.seq[a.pos]) {
      a.pos++;
      if (a.pos >= this.longueur(a)) { a.etat = 'bravo'; a.t = EC_CLOCHES.BRAVO; Snd.play('paire'); }
    } else {
      a.ev = 'hit'; a.etat = 'pret'; a.t = EC_CLOCHES.PAUSE; a.pos = 0; a.i = 0;
      a.banner = { text: 'Raté ! On rejoue la manche.', t: 1.6, col: '#ffb3a8' };
    }
  },
  click(a, x, y) {
    for (let i = 0; i < EC_CLOCHES.PADS.length; i++) {
      const cx = ecPadX(i), P = EC_CLOCHES;
      if (x >= cx - P.L / 2 && x <= cx + P.L / 2 && y >= P.Y - P.L / 2 && y <= P.Y + P.L / 2) { this.appuyer(a, i); return; }
    }
  },
  key(a, k) { const i = '12345'.indexOf(k); if (i >= 0 && k.length === 1) this.appuyer(a, i); },
  step(a, dt) {
    const P = EC_CLOCHES;
    a.tt += dt;
    for (let i = 0; i < P.PADS.length; i++) a.lueur[i] = Math.max(0, a.lueur[i] - dt);
    if (a.etat === 'pret') {   // petite pause, puis on joue la mélodie
      a.t -= dt;
      if (a.t <= 0) { a.etat = 'montre'; a.i = 0; a.t = 0; a.phase = 'on'; this.sonner(a, a.seq[0]); a.t = this.vitesse(a); }
    } else if (a.etat === 'montre') {
      a.t -= dt;
      if (a.t <= 0) {
        if (a.phase === 'on') {
          a.i++;
          if (a.i >= this.longueur(a)) { a.etat = 'joue'; a.pos = 0; }
          else { a.phase = 'off'; a.t = P.ECART; }
        } else { a.phase = 'on'; this.sonner(a, a.seq[a.i]); a.t = this.vitesse(a); }
      }
    } else if (a.etat === 'bravo') {
      a.t -= dt;
      if (a.t <= 0) {
        a.manche++;
        if (a.manche >= P.LONGUEURS.length) { a.etat = 'fini'; a.ev = 'win'; }
        else { a.etat = 'pret'; a.t = P.PAUSE; a.pos = 0; a.i = 0; a.banner = { text: 'Manche ' + (a.manche + 1) + ' : une note de plus !', t: 1.3, col: '#cfe8d6' }; }
      }
    }
    const ev = a.ev; a.ev = null;
    return ev;
  },
  onHit() {},
  pos(a) { return { x: ecPadX(a.dernier), y: EC_CLOCHES.Y }; },
  hud(a) { return 'Manche ' + Math.min(a.manche + 1, EC_CLOCHES.LONGUEURS.length) + ' / ' + EC_CLOCHES.LONGUEURS.length; },
  drawHud(a, ctx) {
    const txt = a.etat === 'joue' ? (tnTactile() ? 'À toi : rejoue la mélodie !' : 'À toi : rejoue la mélodie (clic, ou 1 2 3 4 5)') : (a.etat === 'bravo' ? 'Bien joué !' : 'Regarde et écoute…');
    daTexte(ctx, txt, EC.W / 2, 68, a.etat === 'joue' ? '#ffe38a' : '#cfe8d6', 2);
    for (let i = 0; i < EC_CLOCHES.PADS.length; i++) daTexte(ctx, EC_CLOCHES.PADS[i].touche, ecPadX(i), EC_CLOCHES.Y + EC_CLOCHES.L / 2 - 16, '#fff6dd', 2);   // le chiffre sous la cloche
  },
  draw(a, g, ec) {
    const P = EC_CLOCHES, n = P.LONGUEURS[Math.min(a.manche, P.LONGUEURS.length - 1)];
    ecFond(g);
    // la poutre où pendent les cloches
    daCadre(g, 44, P.Y - P.L / 2 - 34, EC.W - 88, 22, '#a8723a', 4); daR(g, 48, P.Y - P.L / 2 - 30, EC.W - 96, 4, '#d39b55');
    for (let i = 0; i < P.PADS.length; i++) {
      const pad = P.PADS[i], cx = ecPadX(i), allume = a.lueur[i] > 0;
      const bal = allume ? Math.sin(a.tt * 28) * 4 : 0, x = Math.round((cx + bal) / 2) * 2, cy = P.Y - 12 + (allume ? 4 : 0);
      daR(g, cx - 2, P.Y - P.L / 2 - 14, 4, 26, OUT); daR(g, cx - 1, P.Y - P.L / 2 - 14, 2, 26, '#8a8f9a');   // la corde
      if (allume) tnHalo(g, cx, cy, P.L * 0.95, '255,240,170', 0.6);
      daPose(g, ecCloche(allume ? pad.vif : cMix(pad.sombre, pad.vif, 0.22)), x, cy, 2);
      ecSymbole(g, pad.sym, x, cy - 6, 22, allume ? '#fffbe8' : '#f3e6c8');
      if (allume) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) daR(g, cx + s * (66 + k * 2), cy - 26 + k * 24, 10, 4, '#fff0a8');   // les ondes du son
      daCadre(g, cx - 18, P.Y + P.L / 2 - 30, 36, 28, pad.sombre, 2);   // la plaque du numéro
    }
    // les points de progression : tous les points de la mélodie, remplis quand on les a bien joués (ou quand on les entend)
    const prog = a.etat === 'joue' ? a.pos : (a.etat === 'montre' ? a.i + (a.phase === 'on' ? 1 : 0) : (a.etat === 'bravo' ? n : 0));
    const x0 = EC.W / 2 - (n - 1) * 22;
    for (let i = 0; i < n; i++) { tnRect(g, x0 + i * 44 - 8, 440 - 8, 16, 16, '#1e1612'); tnRect(g, x0 + i * 44 - 6, 440 - 6, 12, 12, i < prog ? '#ffe38a' : '#2f5a4a'); }
  }
});
