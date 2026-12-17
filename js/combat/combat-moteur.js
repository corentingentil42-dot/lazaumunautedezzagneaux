/* ============================================================
   js/combat/combat-moteur.js — La LOGIQUE du combat (v21), sans aucun DOM : stats, dégâts, IA, XP.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   Séparé du dessin et de l'interface (combat.js) pour être testable sans navigateur,
   comme les `*Step` des Ténèbres (tenebres*.js). Le hasard est passé en paramètre (rng) quand
   il doit l'être : par défaut Math.random, en test une suite fixe.
   ============================================================ */

/* =====================================================================
   COMBAT AU TOUR PAR TOUR (v21) — une équipe de 4 potes (choisis librement) contre
   UNE créature sauvage. Pas de capture : la progression, c'est les niveaux, les
   attaques débloquées, les améliorations (guimauves) et le bonus de palier d'équipe.
   Dégâts : (attaque × puissance / (défense + 30)) × élément × hasard ±15 % · coup critique 6 % (×1,5).
   ===================================================================== */

// Les stats d'une créature à un niveau donné (base × progression par niveau).
function creatureStats(c, niv) {
  const k = 1 + 0.18 * (niv - 1);
  return {
    pv: Math.round(c.base.pv * k), att: Math.round(c.base.att * k),
    def: Math.round(c.base.def * k), vit: Math.round(c.base.vit * k), pvMax: Math.round(c.base.pv * k)
  };
}
// Un combattant POTE prêt pour le combat (stats finales de attaques.js + PV actuels de la sauvegarde).
function cbCombattantPote(id) {
  const p = PERSONNAGES.find(x => x.id === id);
  const s = cbStatsDe(id);
  const pvSauve = (state.combat && state.combat.pv && state.combat.pv[id] != null) ? state.combat.pv[id] : s.pvMax;
  return {
    pote: true, id, nom: p ? p.surnom : id, elem: (p && p.cb && p.cb.elem) ? p.cb.elem : 'fete', emoji: p ? p.emoji : '🐑',
    stats: s, pv: Math.max(0, Math.min(s.pvMax, pvSauve)),
    coups: cbCoupsDe(id).filter(c => c.debloque).map(c => ({ nom: c.nom, puiss: c.puiss, ppMax: c.pp, pp: c.pp })),
    ko: false
  };
}
// Une créature sauvage prête pour le combat.
function cbEnnemi(creatureId, niv) {
  const c = creaturePar(creatureId);
  const s = creatureStats(c, niv);
  return {
    pote: false, creatureId, nom: c.nom, elem: c.elem, niv,
    stats: s, pv: s.pvMax,
    coups: c.coups.map(cp => ({ nom: cp.nom, puiss: cp.puiss, ppMax: 99, pp: 99 })),
    boss: !!c.boss
  };
}
// Dégâts d'un coup. rng = fonction hasard (0..1), injectable pour les tests.
function cbDegats(att, def, coup, rng) {
  const r = rng || Math.random;
  const base = (att.stats.att * coup.puiss) / (def.stats.def + 30);
  const mult = elemMult(att.elem, def.elem);
  const vari = 0.85 + r() * 0.30;
  const crit = r() < 0.06;
  const d = Math.floor(base * mult * vari * (crit ? 1.5 : 1));
  return { degats: Math.max(1, d), mult, crit };
}
// L'IA sauvage : le coup le plus rentable contre la cible (dégâts attendus), avec un peu d'aléa.
function cbChoixEnnemi(ennemi, cible, rng) {
  const r = rng || Math.random;
  const dispos = ennemi.coups.filter(c => c.pp > 0);
  if (!dispos.length) return { nom: 'Lutte', puiss: 20, pp: 99, ppMax: 99, lutte: true };
  let best = dispos[0], bestScore = -1;
  for (const c of dispos) {
    const score = c.puiss * elemMult(ennemi.elem, cible.elem) * (0.75 + r() * 0.5);
    if (score > bestScore) { bestScore = score; best = c; }
  }
  return best;
}
// Ordre du tour : le plus rapide frappe d'abord.
function cbPremier(a, b) { return a.stats.vit >= b.stats.vit ? a : b; }
// XP gagnée par combattant après une victoire (le boss rapporte plus).
function cbXpEnnemi(ennemi) {
  const base = 14 + 7 * ennemi.niv;
  return ennemi.boss ? Math.round(base * 1.8) : base;
}
// Le butin d'une victoire (bornes du fichier creatures.js).
function cbButin(ennemi, rng) {
  const r = rng || Math.random;
  const c = creaturePar(ennemi.creatureId);
  const b = c.butin || {};
  const dans = (t) => t ? t[0] + Math.floor(r() * (t[1] - t[0] + 1)) : 0;
  const res = { guimauves: dans(b.guimauves), bois: dans(b.bois), etoiles: b.etoiles || 0 };
  if (!b.etoiles && r() < 0.05) res.etoiles = 1;   // petite chance d'étoile bonus sur une créature normale
  return res;
}
// Applique les XP à TOUTE la bande : plein tarif pour l'équipe de combat, 30 % pour les potes au repos
// (comme ça, faire tourner tout le monde reste la meilleure façon de grimper les paliers, mais personne n'est laissé de côté).
// Renvoie la liste des montées de niveau [{ id, nom, niv, coupsDebloques: [noms] }].
function cbDistribuerXp(equipeIds, xpUnitaire) {
  const montees = [];
  const appliquer = (id, xp) => {
    if (!PERSONNAGES.some(p => p.id === id)) return;
    state.combat.niveaux[id] = cbNiveauDe(id);
    state.combat.xp[id] = cbXpDe(id) + xp;
    let niv = cbNiveauDe(id);
    const coups = [];
    while (niv < CB_NIV_MAX && state.combat.xp[id] >= cbXpPour(niv)) {
      state.combat.xp[id] -= cbXpPour(niv);
      niv++;
      state.combat.niveaux[id] = niv;
      cbCoupsDe(id).filter(c => c.niv === niv).forEach(c => coups.push(c.nom));
    }
    if (niv > 1) {
      const p = PERSONNAGES.find(x => x.id === id);
      // Monter de niveau augmente les PV max : les PV actuels (stockés en valeur absolue) ne bougent pas,
      // l'écart se comble à la tente de repos ou autour du feu.
      const s = cbStatsDe(id);
      if (state.combat.pv[id] != null) state.combat.pv[id] = Math.min(state.combat.pv[id], s.pvMax);
      montees.push({ id, nom: p.surnom, niv, coupsDebloques: coups, pvMax: s.pvMax });
    }
  };
  (equipeIds || []).forEach(id => { if (id) appliquer(id, xpUnitaire); });
  (state.persosDebloques || []).forEach(id => {
    if (id !== 'coco' && !(equipeIds || []).includes(id)) appliquer(id, Math.round(xpUnitaire * 0.3));
  });
  return montees;
}
