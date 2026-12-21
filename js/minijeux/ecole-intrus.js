/* ============================================================
   js/minijeux/ecole-intrus.js — École, épreuve 3 « L'Intrus » : mémoriser des objets posés sur des pupitres, un rideau tombe, tout se mélange, puis trouver l'objet intrus.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 3 — L'INTRUS. Des objets sont posés sur des pupitres. On a un bon moment pour les mémoriser, puis un rideau d'ardoise tombe : pendant
   ce temps TOUS les objets changent de place (v21.3, demande de Coco : sinon il suffisait de repérer le pupitre qui avait bougé) et UN des objets
   est remplacé par un INTRUS, un objet qui n'était pas là. Le rideau se lève : on touche l'intrus (9 s pour répondre). 5 manches : 6, 8, 8, 9 puis
   10 objets. Une erreur (ou le temps écoulé) casse un crayon ; on voit la bonne réponse, puis la manche recommence avec de nouveaux objets.
   Réglages : EC_INTRUS (en haut). Souris / doigt uniquement.
   ===================================================================== */
const EC_INTRUS = {
  MANCHES: [ { n: 6, memo: 7.0 }, { n: 8, memo: 8.0 }, { n: 8, memo: 7.0 }, { n: 9, memo: 8.0 }, { n: 10, memo: 8.5 } ],   // n objets, secondes pour les mémoriser
  RIDEAU: 1.1, CHOIX_MAX: 10, VERDICT: 1.6,
  Y0: 92, Y1: 462, ECART: 14
};
function ecIntrusGrille(n) {   // colonnes, lignes et taille d'un pupitre selon le nombre d'objets
  const P = EC_INTRUS, cols = n === 8 ? 4 : (n === 10 ? 5 : 3), lignes = Math.ceil(n / cols);
  const taille = Math.min(130, Math.floor((P.Y1 - P.Y0 - (lignes - 1) * P.ECART) / lignes));
  return { cols, lignes, taille };
}

EC_ACTS.push({
  num: 3, nom: 'L\'Intrus', sous: 'Un objet est un intrus. Lequel ?',
  tips: ['Mémorise les objets posés sur les pupitres. Un rideau tombe : tout se MÉLANGE, et un objet est remplacé par un intrus qui n\'était pas là.',
         'Quand le rideau se lève, touche l\'intrus. 5 manches, de plus en plus d\'objets. Une erreur casse un crayon.'],

  init(a, rnd) {
    a.rnd = rnd; a.manche = 0; a.ev = null; a.dernier = { x: EC.W / 2, y: EC.H / 2 }; a.t = 0; a.tt = 0;
    this.nouvelleManche(a);
  },
  nouvelleManche(a) {
    const P = EC_INTRUS, m = P.MANCHES[a.manche], gr = ecIntrusGrille(m.n), rnd = a.rnd;
    const objets = ecMelange(EC_OBJETS, rnd);
    a.avant = objets.slice(0, m.n);
    a.retire = a.avant[Math.floor(rnd() * m.n)];   // l'objet qui va disparaître
    a.intrus = objets[m.n];                         // celui qui prend sa place (jamais déjà présent)
    const nouveau = a.avant.map(e => e === a.retire ? a.intrus : e);
    // tout change de place : on mélange jusqu'à ce qu'au plus un objet reste sur son pupitre
    let melange, essais = 0;
    do { melange = ecMelange(nouveau, rnd); essais++; } while (essais < 50 && melange.filter((e, i) => e === a.avant[i] || (e === a.intrus && a.avant[i] === a.retire)).length > 1);
    a.apres = melange;
    a.cible = a.apres.indexOf(a.intrus);
    a.grille = gr;
    const largeur = gr.cols * gr.taille + (gr.cols - 1) * P.ECART, x0 = (EC.W - largeur) / 2;
    const hauteur = gr.lignes * gr.taille + (gr.lignes - 1) * P.ECART, y0 = P.Y0 + (P.Y1 - P.Y0 - hauteur) / 2;
    a.cases = a.avant.map((e, i) => ({ x: x0 + (i % gr.cols) * (gr.taille + P.ECART), y: y0 + Math.floor(i / gr.cols) * (gr.taille + P.ECART) }));
    a.etat = 'memo'; a.t = m.memo; a.tMax = m.memo; a.choisi = -1; a.rideau = 0;
  },
  click(a, x, y) {
    if (a.etat !== 'choix') return;
    const T = a.grille.taille, i = a.cases.findIndex(c => x >= c.x && x <= c.x + T && y >= c.y && y <= c.y + T);
    if (i < 0) return;
    this.repondre(a, i);
  },
  repondre(a, i) {
    const T = a.grille.taille;
    a.choisi = i; a.dernier = { x: a.cases[i].x + T / 2, y: a.cases[i].y + T / 2 };
    a.etat = 'verdict'; a.t = EC_INTRUS.VERDICT;
    if (i === a.cible) { a.juste = true; Snd.play('paire'); a.banner = { text: 'Bien vu !', t: 1.2, col: '#9ff0b0' }; }
    else { a.juste = false; a.ev = 'hit'; if (i >= 0) a.banner = { text: 'Raté : l\'intrus, c\'était celui-là.', t: 1.6, col: '#ffb3a8' }; }
  },
  step(a, dt) {
    const P = EC_INTRUS;
    a.tt += dt;
    a.t -= dt;
    if (a.etat === 'memo' && a.t <= 0) { a.etat = 'rideau'; a.t = P.RIDEAU; Snd.play('rideau'); }
    else if (a.etat === 'rideau') {
      a.rideau = Math.min(1, 1 - a.t / P.RIDEAU);
      if (a.t <= 0) { a.etat = 'choix'; a.t = P.CHOIX_MAX; a.rideau = 0; }
    } else if (a.etat === 'choix' && a.t <= 0) {   // temps écoulé = une erreur, on montre la réponse
      a.choisi = -1; a.juste = false; a.etat = 'verdict'; a.t = P.VERDICT; a.ev = 'hit';
      a.dernier = { x: a.cases[a.cible].x + a.grille.taille / 2, y: a.cases[a.cible].y + a.grille.taille / 2 };
      a.banner = { text: 'Trop tard ! Regarde la réponse.', t: 1.6, col: '#ffb3a8' };
    } else if (a.etat === 'verdict' && a.t <= 0) {
      if (a.juste) {
        a.manche++;
        if (a.manche >= P.MANCHES.length) { a.etat = 'fini'; a.ev = 'win'; }
        else this.nouvelleManche(a);
      } else this.nouvelleManche(a);   // erreur : même manche, de nouveaux objets
    }
    const ev = a.ev; a.ev = null;
    return ev;
  },
  onHit() {},
  pos(a) { return a.dernier; },
  hud(a) { return 'Manche ' + Math.min(a.manche + 1, EC_INTRUS.MANCHES.length) + ' / ' + EC_INTRUS.MANCHES.length; },
  drawHud(a, ctx) {
    const P = EC_INTRUS;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 20px sans-serif';
    let txt = '', col = '#cfe8d6';
    if (a.etat === 'memo') txt = 'Mémorise les objets !';
    else if (a.etat === 'rideau') txt = 'Chut… tout se mélange…';
    else if (a.etat === 'choix') { txt = 'Quel objet est l\'intrus ? Touche-le !'; col = '#ffe38a'; }
    else if (a.etat === 'verdict') txt = a.juste ? 'Bien vu !' : 'Voilà l\'intrus (il a pris la place de l\'objet en haut à droite)';
    tnTexte(ctx, txt, EC.W / 2, 64, col, '#0c1d18');
    // barre de temps (mémorisation : se vide ; réponse : se vide aussi)
    const max = a.etat === 'memo' ? a.tMax : (a.etat === 'choix' ? P.CHOIX_MAX : 0);
    if (max) {
      const w = 360, x = (EC.W - w) / 2, f = Math.max(0, a.t / max);
      ctx.fillStyle = 'rgba(8,20,16,0.7)'; ctx.fillRect(x - 3, 76, w + 6, 14);
      ctx.fillStyle = f > 0.3 ? '#8fe0a8' : '#ff8a7a'; ctx.fillRect(x, 79, w * f, 8);
    }
    ctx.restore();
  },
  draw(a, g, ec) {
    const T = a.grille.taille, montrerApres = a.etat === 'choix' || a.etat === 'verdict';
    ecFond(g);
    const objets = montrerApres ? a.apres : a.avant;
    for (let i = 0; i < a.cases.length; i++) {
      const c = a.cases[i], cx = c.x + T / 2, cy = c.y + T / 2;
      const bon = a.etat === 'verdict' && i === a.cible, faux = a.etat === 'verdict' && !a.juste && i === a.choisi;
      tnRect(g, c.x + 5, c.y + 8, T, T, 'rgba(0,0,0,0.3)');
      tnRect(g, c.x - 3, c.y - 3, T + 6, T + 6, bon ? '#58c46a' : (faux ? '#e0504f' : '#1e1612'));
      tnRect(g, c.x, c.y, T, T, '#c58f52');
      tnRect(g, c.x + 6, c.y + 6, T - 12, T - 12, '#e2b67a');
      tnRect(g, c.x + 6, c.y + T - 12, T - 12, 6, '#b27b42');
      if (objets[i]) ecEmoji(g, objets[i], cx, cy + 2, Math.round(T / 4.6));
      else if (montrerApres) tnRect(g, cx - 14, cy - 2, 28, 4, 'rgba(120,80,40,0.5)');   // pupitre vide
      if (a.etat === 'verdict' && i === a.cible) {   // rappel de l'objet qui a disparu (petite pastille en coin)
        tnRect(g, c.x + T - 36, c.y + 2, 34, 34, '#fff6dc'); tnRect(g, c.x + T - 36, c.y + 32, 34, 3, '#e0504f'); ecEmoji(g, a.retire, c.x + T - 19, c.y + 18, 10);
      }
    }
    if (a.etat === 'rideau') {   // le rideau d'ardoise qui tombe, avec sa frange de craie
      const h = (EC.H - 36) * a.rideau;
      tnRect(g, 16, 16, EC.W - 32, h, '#1a3a30'); tnRect(g, 16, 16 + h - 6, EC.W - 32, 6, '#cfe8d6');
      for (let x = 20; x < EC.W - 20; x += 32) tnRect(g, x, 16 + h - 14, 14, 8, '#2c5546');
    }
  }
});
