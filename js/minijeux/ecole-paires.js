/* ============================================================
   js/minijeux/ecole-paires.js — École, épreuve 1 « Les Paires » : 12 cartes à retourner, 6 paires d'objets du cartable à retrouver (jeu de mémoire).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   ÉPREUVE 1 — LES PAIRES. 12 cartes (4 × 3) face cachée, 6 paires d'objets. On en retourne deux : identiques = elles restent, sinon elles se
   recachent. RÈGLE : les 7 premiers essais ratés sont GRATUITS (même un très bon joueur en rate 4 ou 5 pour découvrir les cartes) ; au-delà,
   chaque essai raté casse un crayon. Réglages : EC_PAIRES (en haut). Souris / doigt uniquement.
   ===================================================================== */
const EC_PAIRES = { COLS: 4, LIGNES: 3, L: 112, H: 112, ECART_X: 22, ECART_Y: 16, Y0: 90, PAIRES: 6, LIBRES: 7, FLIP: 0.2, VERIF_OK: 0.45, VERIF_RATE: 0.95 };

EC_ACTS.push({
  num: 1, nom: 'Les Paires', sous: 'Retrouve les paires du cartable',
  tips: ['Touche deux cartes pour les retourner : si ce sont les mêmes objets, elles restent face visible.',
         'Les 7 premiers essais ratés sont gratuits. Après, chaque essai raté casse un crayon.'],

  init(a, rnd) {
    const P = EC_PAIRES, objets = ecMelange(EC_OBJETS, rnd).slice(0, P.PAIRES);
    const jeu = ecMelange(objets.concat(objets), rnd);
    const largeur = P.COLS * P.L + (P.COLS - 1) * P.ECART_X, x0 = (EC.W - largeur) / 2;
    a.cartes = jeu.map((e, i) => {
      const c = i % P.COLS, l = Math.floor(i / P.COLS);
      return { e, i, x: x0 + c * (P.L + P.ECART_X), y: P.Y0 + l * (P.H + P.ECART_Y), etat: 'dos', f: 0, pulse: rnd() * 6 };
    });
    a.choix = [];     // les 1 ou 2 cartes retournées en ce moment
    a.verif = 0;      // temps restant avant de juger la paire (on laisse le temps de la voir)
    a.verdict = null; // 'ok' | 'rate' pendant la vérification
    a.rates = 0; a.trouvees = 0; a.ev = null; a.dernier = { x: EC.W / 2, y: EC.H / 2 }; a.t = 0;
  },
  click(a, x, y) {
    if (a.verif > 0 || a.ev) return;
    const c = a.cartes.find(k => k.etat === 'dos' && x >= k.x && x <= k.x + EC_PAIRES.L && y >= k.y && y <= k.y + EC_PAIRES.H);
    if (!c || a.choix.length >= 2) return;
    c.etat = 'face'; a.choix.push(c);
    a.dernier = { x: c.x + EC_PAIRES.L / 2, y: c.y + EC_PAIRES.H / 2 };
    Snd.play('carte');
    if (a.choix.length === 2) {
      const bon = a.choix[0].e === a.choix[1].e;
      a.verdict = bon ? 'ok' : 'rate';
      a.verif = bon ? EC_PAIRES.VERIF_OK : EC_PAIRES.VERIF_RATE;
    }
  },
  step(a, dt) {
    const P = EC_PAIRES;
    a.t += dt;
    for (const c of a.cartes) {   // animation de retournement
      const but = c.etat === 'dos' ? 0 : 1;
      c.f += Math.sign(but - c.f) * Math.min(Math.abs(but - c.f), dt / P.FLIP);
    }
    if (a.verif > 0) {
      a.verif -= dt;
      if (a.verif <= 0) {
        const [c1, c2] = a.choix;
        a.choix = [];
        if (a.verdict === 'ok') {
          c1.etat = c2.etat = 'paire'; a.trouvees++;
          Snd.play('paire');
          if (a.trouvees >= P.PAIRES) a.ev = 'win';
        } else {
          c1.etat = c2.etat = 'dos'; a.rates++;
          if (a.rates > P.LIBRES) { a.ev = 'hit'; a.banner = { text: 'Essai raté : un crayon casse !', t: 1.4, col: '#ffb3a8' }; }
        }
        a.verdict = null;
      }
    }
    const ev = a.ev; a.ev = null;
    return ev;
  },
  onHit() {},
  pos(a) { return a.dernier; },
  hud(a) { return 'Paires ' + a.trouvees + ' / ' + EC_PAIRES.PAIRES; },
  drawHud(a, ctx) {
    const P = EC_PAIRES, restants = P.LIBRES - a.rates;
    if (restants > 0) daTexte(ctx, 'Essais ratés gratuits : ' + restants + ' / ' + P.LIBRES, EC.W / 2, 60, '#cfe8d6', 2);
    else daTexte(ctx, 'Chaque essai raté casse un crayon !', EC.W / 2, 60, '#ffb3a8', 2);
  },
  draw(a, g, ec) {
    const P = EC_PAIRES;
    ecFond(g);
    for (const c of a.cartes) {
      const cx = c.x + P.L / 2, cy = c.y + P.H / 2, w = Math.abs(1 - 2 * c.f), visible = c.f >= 0.5;
      const lev = Math.sin(c.f * Math.PI) * 6 + (c.etat === 'paire' ? Math.sin(ec.time * 3 + c.pulse) * 2 : 0);
      const rx = Math.max(2, (P.L / 2) * w), ry = P.H / 2, y = cy - lev;
      tnRect(g, cx - rx + 4, y - ry + 8, rx * 2, ry * 2, 'rgba(0,0,0,0.28)');                    // ombre
      tnRect(g, cx - rx - 3, y - ry - 3, rx * 2 + 6, ry * 2 + 6, '#1e1612');                      // contour
      if (!visible) {                                                                              // dos : couverture de cahier
        tnRect(g, cx - rx, y - ry, rx * 2, ry * 2, '#3f63b8');
        tnRect(g, cx - rx + 6 * w, y - ry + 6, Math.max(0, rx * 2 - 12 * w), ry * 2 - 12, '#5b82d8');
        if (w > 0.35) {
          tnRect(g, cx - 30 * w, y - 24, 60 * w, 38, '#1e1612'); tnRect(g, cx - 28 * w, y - 22, 56 * w, 34, '#f6f1df'); tnRect(g, cx - 20 * w, y - 12, 40 * w, 4, '#9aa6c4'); tnRect(g, cx - 20 * w, y - 2, 28 * w, 4, '#9aa6c4');   // l'étiquette du cahier
          tnRect(g, cx - rx + 6, y - ry + 6, 4, ry * 2 - 12, '#2c468a');                          // la reliure
          for (let k = -ry + 14; k < ry - 6; k += 16) { tnRect(g, cx - rx - 6, y + k, 12, 6, '#1e1612'); tnRect(g, cx - rx - 4, y + k + 2, 8, 2, '#d7dbe2'); }   // les spirales
        }
      } else {                                                                                     // face : feuille + objet
        tnRect(g, cx - rx, y - ry, rx * 2, ry * 2, c.etat === 'paire' ? '#e4f6dc' : '#fff6dc');
        tnRect(g, cx - rx + 4, y - ry + 4, rx * 2 - 8, 4, c.etat === 'paire' ? '#7fd08c' : '#e6d9b4');
        if (w > 0.4) ecEmoji(g, c.e, cx, y + 4, 26);
        if (c.etat === 'paire') { tnRect(g, cx - rx - 3, y - ry - 3, rx * 2 + 6, 3, '#58c46a'); tnRect(g, cx - rx - 3, y + ry, rx * 2 + 6, 3, '#58c46a'); tnRect(g, cx - rx - 3, y - ry, 3, ry * 2, '#58c46a'); tnRect(g, cx + rx, y - ry, 3, ry * 2, '#58c46a'); }
      }
      if (a.verdict === 'rate' && a.choix.indexOf(c) >= 0 && a.verif < EC_PAIRES.VERIF_RATE - 0.3) tnRect(g, cx - rx, y + ry - 6, rx * 2, 6, '#e0504f');   // liseré rouge : raté
    }
  }
});
