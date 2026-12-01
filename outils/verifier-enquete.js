#!/usr/bin/env node
/* ============================================================
   outils/verifier-enquete.js — Contrôle l'enquête SANS navigateur : le coupable est-il découvrable, chaque indice sert-il, qui reste à la fin ?
   Utilisation (racine du dépôt) : node outils/verifier-enquete.js     (code de sortie 1 s'il y a une ERREUR)
   Il lit js/enquete/suspects-data.js (généré depuis le tableau) et js/enquete/donnees.js (indices, textes), comme le jeu.
   ============================================================ */
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.resolve(__dirname, '..');
const lire = f => fs.readFileSync(path.join(R, f), 'utf8');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(lire('js/enquete/suspects-data.js') + '\n' + lire('js/enquete/donnees.js') +
  '\n;this.OUT={TABLEAU_TRAITS,TABLEAU_LIEUX,TABLEAU_SUSPECTS,CASE_INDICES,CASE_TRAITS,CASE_SUSPECTS,CASE_COUPABLE,CASE_TEMOIGNAGES};', ctx);
const { TABLEAU_TRAITS: TRAITS, TABLEAU_LIEUX: LIEUX, CASE_INDICES: INDICES, CASE_TRAITS: TXT, CASE_SUSPECTS: S, CASE_COUPABLE: ID_C, CASE_TEMOIGNAGES: TEM } = ctx.OUT;

const erreurs = [], avis = [];
const err = m => erreurs.push(m), note = m => avis.push(m);
const C = S.find(s => s.id === ID_C);

// ---- le coupable
if (S.filter(s => s.coupable).length !== 1 || !C) err("Il faut EXACTEMENT un coupable dans le tableau.");
if (!C) { console.log(erreurs.join('\n')); process.exit(1); }

// ---- la même logique que le journal : un suspect est éliminé par un indice trouvé si sa valeur est SÛRE et diffère de celle du coupable
const elimine = (s, trait) => s.traits[trait] !== null && s.traits[trait] !== C.traits[trait];
const reste = indices => S.filter(s => s === C || !indices.some(t => elimine(s, t)));
const ecart = s => TRAITS.filter(t => C.traits[t] !== null && elimine(s, t));

// ---- les indices
const vus = new Set(), ordre = [];
const idsLieux = new Set(LIEUX.filter(l => l.actif).map(l => l.id));
for (const ind of INDICES) {
  if (!TRAITS.includes(ind.trait)) { err(`Indice « ${ind.trait} » : ce n'est pas un trait du tableau.`); continue; }
  if (vus.has(ind.trait)) err(`Indice « ${ind.trait} » en double.`);
  vus.add(ind.trait);
  if (C.traits[ind.trait] === null) err(`Indice « ${ind.trait} » : le coupable est « Pas sûr » pour ce trait, on ne peut pas en faire un indice.`);
  if (!idsLieux.has(ind.lieu)) err(`Indice « ${ind.trait} » : la zone « ${ind.lieu} » n'existe pas ou n'est pas « Décidé ».`);
  if (!ind.quete || !ind.quete.nom || !ind.quete.desc) err(`Indice « ${ind.trait} » : il manque la quête (nom / desc).`);
  if (!ind.trouvaille) err(`Indice « ${ind.trait} » : il manque le texte de la trouvaille.`);
  if (!TXT[ind.trait]) err(`Indice « ${ind.trait} » : il manque la phrase du trait dans CASE_TRAITS.`);
  ordre.push(ind.trait);
}
for (const l of LIEUX.filter(l => l.actif)) {
  const n = INDICES.filter(i => i.lieu === l.id).length;
  if (n === 0) note(`Zone « ${l.nom} » : aucun indice n'y est caché (elle ne sert à rien pour l'instant).`);
}

// ---- progression : chaque indice doit éliminer quelqu'un de plus
console.log(`Coupable : ${C.nom} — ${S.length} suspects, ${INDICES.length} indices`);
let avant = S.length;
const courbe = [S.length];
ordre.forEach((t, i) => {
  const r = reste(ordre.slice(0, i + 1)).length;
  courbe.push(r);
  if (r === avant) note(`L'indice « ${t} » n'élimine personne de plus quand il est trouvé à cette place (ordre : ${ordre.slice(0, i + 1).join(', ')}).`);
  avant = r;
});
console.log('Suspects restants après chaque indice :', courbe.join(' → '));

// ---- la fin : qui reste quand TOUS les indices sont trouvés ?
const fin = reste(ordre).filter(s => s !== C);
const caches = TRAITS.filter(t => !ordre.includes(t));
console.log(`Traits NON donnés en indice (ils départagent la fin) : ${caches.join(', ') || '—'}`);
console.log(`À la fin il reste : le coupable + ${fin.length} suspect(s)`);
for (const s of fin) {
  const e = ecart(s);
  const qm = TRAITS.filter(t => s.traits[t] === null && C.traits[t] !== null);
  console.log(`   · #${s.n} ${s.nom} — ${e.length} différence(s) avec le coupable [${e.join(' + ') || '—'}]${qm.length ? ' ; « Pas sûr » sur ' + qm.join(', ') : ''}`);
  if (e.some(t => ordre.includes(t))) err(`#${s.n} ${s.nom} : un trait donné en indice le distingue pourtant du coupable (incohérence).`);
}
if (fin.length === 0) note("À la fin il ne reste que le coupable : plus de suspense, personne à départager. (Garde un ou deux traits cachés si tu veux un vrai final.)");
if (fin.length > 8) note(`À la fin il reste ${fin.length} suspects en plus du coupable : c'est beaucoup pour un final (ajoute des indices).`);
const minFin = fin.length ? Math.min(...fin.map(s => ecart(s).length)) : null;
if (minFin !== null && minFin > 1) {
  note(`Personne n'est à UNE seule différence du coupable à la fin (le plus proche est à ${minFin}). Pour avoir des « quasi-jumeaux » à 1 trait : modifie UNE case de ces suspects dans le tableau (si c'est vrai dans la vraie vie, bien sûr) :`);
  const nomTrait = t => (TXT[t] && TXT[t].nom) || t, val = v => v ? 'Oui' : 'Non';
  for (const s of fin.filter(s => ecart(s).length === minFin)) {
    note(`   → #${s.n} ${s.nom} : ` + ecart(s).map(t => `« ${nomTrait(t)} » = ${val(C.traits[t])} (au lieu de ${val(s.traits[t])})`).join('  OU  ') + ` → il ne différerait plus du coupable que par ${minFin - 1} trait${minFin - 1 > 1 ? 's' : ''}.`);
  }
}

// ---- distances dans tout le tableau (aide pour modifier le tableau)
const hist = {};
for (const s of S) if (s !== C) { const e = ecart(s).length; hist[e] = (hist[e] || 0) + 1; }
console.log('Écart avec le coupable (tous traits, hors « Pas sûr ») :', Object.keys(hist).sort((a, b) => a - b).map(k => `${k} → ${hist[k]}`).join(' | '));
for (const s of S) if (s !== C && ecart(s).length === 0) err(`#${s.n} ${s.nom} : écart 0 avec le coupable, impossible à éliminer.`);

// ---- les témoignages des potes : aucun indice dedans
for (const [id, t] of Object.entries(TEM)) {
  if (t.clue || t.blanchit) err(`Témoignage de ${id} : il contient un indice (clue / blanchit) — aucun pote ne doit en donner.`);
  if (!t.lines || !t.lines.length) err(`Témoignage de ${id} : pas de répliques.`);
}

console.log('');
if (avis.length) { console.log(`REMARQUES (${avis.length})`); avis.forEach(a => console.log('  · ' + a)); }
if (erreurs.length) { console.log(`\nERREURS (${erreurs.length})`); erreurs.forEach(e => console.log('  ✗ ' + e)); process.exit(1); }
console.log('Aucune erreur : le coupable peut être découvert.');
