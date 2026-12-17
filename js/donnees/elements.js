/* ============================================================
   js/donnees/elements.js — Les 5 éléments du combat (v21) et le cercle des forces.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LES ÉLÉMENTS (v21, « L'Après-Feu ») — chacun est FORT contre le suivant du cercle
   et FAIBLE contre le précédent :
     Feu de Camp 🔥 → Fête 🎉 → Nuit 🌙 → Énergie ⚡ → Ténèbres 🌑 → Feu de Camp 🔥
   Super efficace ×1,5 · pas très efficace ×0,66 · neutre sinon.
   Les créatures et les potes ont chacun un élément (POT_ELEM est posé dans personnages.js).
   ===================================================================== */
const ELEMENTS = {
  feu:      { nom: 'Feu de Camp', emoji: '🔥', couleur: '#ff8a3c', fort: 'fete' },
  fete:     { nom: 'Fête',        emoji: '🎉', couleur: '#ff6b9d', fort: 'nuit' },
  nuit:     { nom: 'Nuit',        emoji: '🌙', couleur: '#8f9bff', fort: 'energie' },
  energie:  { nom: 'Énergie',     emoji: '⚡', couleur: '#ffd76b', fort: 'tenebres' },
  tenebres: { nom: 'Ténèbres',    emoji: '🌑', couleur: '#b07cff', fort: 'feu' }
};
const ELEM_MULT_SUPER = 1.5, ELEM_MULT_FAIBLE = 0.66;
// Multiplicateur d'une attaque d'élément `att` sur une cible d'élément `cible`.
function elemMult(att, cible) {
  if (!ELEMENTS[att] || !ELEMENTS[cible]) return 1;
  if (ELEMENTS[att].fort === cible) return ELEM_MULT_SUPER;
  if (ELEMENTS[cible].fort === att) return ELEM_MULT_FAIBLE;
  return 1;
}
