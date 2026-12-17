/* ============================================================
   js/donnees/attaques.js — Les règles de combat côté potes (v21) : attaques, XP, paliers d'équipe, améliorations à la guimauve.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LES ATTAQUES DES POTES (v21) — chaque pote a 3 coups (champ `cb.coups` dans personnages.js),
   débloqués par niveau. Tout est dérivé de l'élément du pote : pas de table d'attaques à maintenir.
     coup 0 : dès le niveau 1, puissance 44, PP 30
     coup 1 : dès le niveau 5, puissance 56, PP 16
     coup 2 : dès le niveau 12, puissance 70, PP 8
   PP = utilisations PAR combat (remis à zéro après chaque combat, comme dans une rencontre sauvage).
   ===================================================================== */
const COUPS_REGLES = [
  { niv: 1,  puiss: 44, pp: 30 },
  { niv: 5,  puiss: 56, pp: 16 },
  { niv: 12, puiss: 70, pp: 8 }
];
const CB_NIV_MAX = 50;
// XP nécessaire pour passer du niveau n au n+1.
function cbXpPour(n) { return 18 + 9 * n; }

/* ---- Les paliers d'équipe : quand TOUS les potes débloqués atteignent le seuil, +10 % de stats pour tout le monde ---- */
const CB_PALIERS = [5, 10, 15, 20, 25, 30, 40, 50];
function cbPaliersFranchis() {
  const deb = (state.persosDebloques || []).filter(id => id !== 'coco');
  if (!deb.length) return 0;                    // Coco seul : pas de palier (il faut AUSSI faire tourner les potes)
  let min = CB_NIV_MAX;
  const ids = ['coco'].concat(deb);
  for (const id of ids) { const n = cbNiveauDe(id); if (n < min) min = n; }
  let k = 0;
  while (k < CB_PALIERS.length && min >= CB_PALIERS[k]) k++;
  return k;
}
function cbBonusPalier() { return cbPaliersFranchis() * 0.10; }   // +10 % par palier
function cbPalierSuivant() {
  const k = cbPaliersFranchis();
  return k < CB_PALIERS.length ? CB_PALIERS[k] : null;
}

/* ---- Les améliorations achetées avec les guimauves (permanentes, pote par pote) ---- */
const CB_UPGS = {
  pv:   { nom: 'PV max',      pas: 10, cout: n => 8 + 6 * n,  texte: '+10 PV max' },
  att:  { nom: 'Attaque',     pas: 2,  cout: n => 10 + 8 * n, texte: '+2 Attaque' },
  def:  { nom: 'Défense',     pas: 2,  cout: n => 10 + 8 * n, texte: '+2 Défense' }
};
function cbUpgCout(id, type) {
  const u = (state.combat && state.combat.upg && state.combat.upg[id]) || {};
  return CB_UPGS[type].cout(u[type] || 0);
}

/* ---- Stats d'un pote ---- */
function cbNiveauDe(id) { return (state.combat && state.combat.niveaux && state.combat.niveaux[id]) || 1; }
function cbXpDe(id) { return (state.combat && state.combat.xp && state.combat.xp[id]) || 0; }
function cbUpgDe(id) { return (state.combat && state.combat.upg && state.combat.upg[id]) || {}; }
// Stats FINALES d'un pote (base du perso + niveau + améliorations, le tout multiplié par le bonus de palier).
function cbStatsDe(id) {
  const p = PERSONNAGES.find(x => x.id === id);
  const n = cbNiveauDe(id), up = cbUpgDe(id), b = (p && p.cb) || { pv: 46, att: 13, def: 10, vit: 11 };
  const pal = 1 + cbBonusPalier();
  const s = {
    pv: Math.round((b.pv + 4 * (n - 1) + (up.pv || 0) * CB_UPGS.pv.pas) * pal),
    att: Math.round((b.att + 1.6 * (n - 1) + (up.att || 0) * CB_UPGS.att.pas) * pal),
    def: Math.round((b.def + 1.3 * (n - 1) + (up.def || 0) * CB_UPGS.def.pas) * pal),
    vit: Math.round((b.vit + 1.1 * (n - 1)) * pal)
  };
  s.pvMax = s.pv;
  return s;
}
// Les coups disponibles d'un pote à son niveau : [{ nom, puiss, pp, niv }]
function cbCoupsDe(id) {
  const p = PERSONNAGES.find(x => x.id === id);
  if (!p || !p.cb) return [];
  const n = cbNiveauDe(id);
  return (p.cb.coups || []).map((nom, i) => {
    const r = COUPS_REGLES[i] || COUPS_REGLES[COUPS_REGLES.length - 1];
    return { nom, puiss: r.puiss, pp: r.pp, niv: r.niv, debloque: n >= r.niv };
  });
}
