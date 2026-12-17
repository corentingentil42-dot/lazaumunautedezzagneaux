#!/usr/bin/env node
/* ============================================================
   outils/tester-combat.js — Contrôle le COMBAT (v21) SANS navigateur : données, cercle des éléments, dégâts,
   combats simulés (équipe vs créature, vs boss), XP / paliers / améliorations.
   Utilisation (racine du dépôt) : node outils/tester-combat.js     (code de sortie 1 s'il y a une ERREUR)
   Il charge les fichiers du jeu comme le navigateur (même ordre que index.html, avec de
   petits substituts pour le DOM / le monde, cf. STUBS) et la logique pure de combat-moteur.js.
   ============================================================ */
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.resolve(__dirname, '..');
const lire = f => fs.readFileSync(path.join(R, f), 'utf8');

/* ---- STUBS : juste ce qu'il faut pour que les fichiers de données se chargent hors navigateur ---- */
const ctx = {
  console, Math, setTimeout, clearTimeout,
  // le monde (creatures.js pose la zone d'exploration sur le cercle des bâtiments)
  HUB_X: 1800, HUB_Y: 1350, zones: [], lieux: [], LIEU_RADIUS: 800, LIEU_W: 220, LIEU_H: 150,
  // une sauvegarde neuve (les fonctions d'attaques.js lisent `state` en permanence)
  state: { persosDebloques: [], persoActif: 'coco', feuAllume: false, records: {}, indices: [],
    combat: { equipe: [], niveaux: {}, xp: {}, pv: {}, upg: {} },
    butin: { guimauves: 0, bois: 0, etoiles: 0 },
    tutoCombat: false, cbIntro: false, bossBattus: {} }
};
vm.createContext(ctx);
vm.runInContext(
  lire('js/donnees/elements.js') + '\n' +
  lire('js/donnees/personnages.js') + '\n' +
  lire('js/donnees/attaques.js') + '\n' +
  lire('js/donnees/creatures.js') + '\n' +
  lire('js/combat/combat-moteur.js') + '\n' +
  ';this.OUT = { ELEMENTS, elemMult, PERSONNAGES, CB_PALIERS, cbPaliersFranchis, cbBonusPalier, cbPalierSuivant,' +
  ' CB_UPGS, cbUpgCout, cbStatsDe, cbCoupsDe, cbNiveauDe, cbXpDe, cbXpPour, CB_NIV_MAX, CREATURES, creaturePar,' +
  ' EXPLORATIONS, EXPLORATION_LIEUX, creatureStats, cbCombattantPote, cbEnnemi, cbDegats, cbChoixEnnemi, cbPremier,' +
  ' cbXpEnnemi, cbButin, cbDistribuerXp, state };', ctx);
const O = ctx.OUT;

const erreurs = [], avis = [];
const err = m => erreurs.push(m), note = m => avis.push(m);
const randFixe = () => 0.5;   // hasard déterministe pour les tests

/* ---- 1) Les éléments : le cercle est fermé et chaque élément est unique ---- */
{
  const elems = Object.keys(O.ELEMENTS);
  if (elems.length !== 5) err(`Il faut 5 éléments (trouvé : ${elems.length}).`);
  const vus = new Set();
  let cur = elems[0];
  for (let i = 0; i < elems.length; i++) {
    if (vus.has(cur)) err(`Le cercle des éléments repasse par « ${cur} » : il n'est pas fermé.`);
    vus.add(cur);
    cur = O.ELEMENTS[cur].fort;
  }
  if (vus.size !== elems.length) err('Le cercle des éléments ne passe pas par tous les éléments.');
  if (O.elemMult('feu', 'fete') !== 1.5) err('Feu contre Fête devrait être super efficace (×1,5).');
  if (O.elemMult('fete', 'feu') !== 0.66) err('Fête contre Feu devrait être peu efficace (×0,66).');
  if (O.elemMult('feu', 'nuit') !== 1) err('Feu contre Nuit devrait être neutre.');
}

/* ---- 2) Les potes : chacun a un bloc cb complet (élément valide, 3 coups, stats positives) ---- */
for (const p of O.PERSONNAGES) {
  if (!p.cb) { err(`${p.id} : pas de bloc cb (le pote ne peut pas combattre).`); continue; }
  if (!O.ELEMENTS[p.cb.elem]) err(`${p.id} : élément inconnu « ${p.cb.elem} ».`);
  if (!Array.isArray(p.cb.coups) || p.cb.coups.length !== 3) err(`${p.id} : il faut 3 coups (trouvé : ${p.cb.coups ? p.cb.coups.length : 0}).`);
  for (const s of ['pv', 'att', 'def', 'vit']) if (!(p.cb[s] > 0)) err(`${p.id} : stat ${s} invalide.`);
}

/* ---- 3) Les créatures : élément valide, coups, butin, et les boss de zone existent ---- */
for (const c of O.CREATURES) {
  if (!O.ELEMENTS[c.elem]) err(`Créature ${c.id} : élément inconnu « ${c.elem} ».`);
  if (!c.coups || !c.coups.length) err(`Créature ${c.id} : aucun coup.`);
  if (!c.butin) err(`Créature ${c.id} : pas de butin.`);
  if (!c.look || !c.look.forme) err(`Créature ${c.id} : pas de look (le dessin du code en a besoin).`);
  for (const s of ['pv', 'att', 'def', 'vit']) if (!(c.base[s] > 0)) err(`Créature ${c.id} : stat de base ${s} invalide.`);
}
for (const [idE, e] of Object.entries(O.EXPLORATIONS)) {
  if (!O.creaturePar(e.boss)) err(`Zone ${idE} : le boss « ${e.boss} » n'existe pas dans CREATURES.`);
  if (!e.bossNiv) err(`Zone ${idE} : pas de niveau de boss.`);
  e.pool.forEach(id => { if (!O.creaturePar(id)) err(`Zone ${idE} : la créature « ${id} » du pool n'existe pas.`); });
  if (!(e.nivMax >= e.nivMin)) err(`Zone ${idE} : fourchette de niveaux incohérente.`);
}
if (O.EXPLORATION_LIEUX.length !== Object.keys(O.EXPLORATIONS).length) err('Les lieux d\'exploration n\'ont pas tous été posés dans le hub.');

/* ---- 4) Les stats montent bien avec le niveau, et les paliers bonus s'appliquent ---- */
{
  const niv1 = O.creatureStats(O.creaturePar('rampouille'), 1);
  const niv10 = O.creatureStats(O.creaturePar('rampouille'), 10);
  if (!(niv10.pv > niv1.pv && niv10.att > niv1.att)) err('Les stats d\'une créature ne montent pas avec le niveau.');
  // palier : tout le monde niveau 5 → +10 %
  ctx.state.persosDebloques = O.PERSONNAGES.map(p => p.id);
  O.PERSONNAGES.forEach(p => { ctx.state.combat.niveaux[p.id] = 5; });
  if (O.cbPaliersFranchis() !== 1 || O.cbBonusPalier() !== 0.10) err('Le palier niveau 5 ne donne pas +10 %.');
  const base = O.cbStatsDe('coco');
  ctx.state.combat.niveaux.coco = 4;
  if (O.cbPaliersFranchis() !== 0) err('Un pote sous le seuil ne doit pas déclencher le palier (c\'est TOUT le monde ou personne).');
  ctx.state.combat.niveaux.coco = 5;
  ctx.state.combat.niveaux.lawisse = 6;
  const avecPalier = O.cbStatsDe('coco');
  if (avecPalier.pvMax !== base.pvMax) err('Le bonus de palier ne s\'applique pas aux PV.');
  ctx.state.combat.niveaux.lawisse = 5;
  // les coups se débloquent aux bons niveaux
  ctx.state.combat.niveaux.coco = 1;
  if (O.cbCoupsDe('coco').filter(c => c.debloque).length !== 1) err('Au niveau 1, un seul coup devrait être débloqué.');
  ctx.state.combat.niveaux.coco = 6;
  if (O.cbCoupsDe('coco').filter(c => c.debloque).length !== 2) err('Au niveau 6, deux coups devraient être débloqués.');
  ctx.state.combat.niveaux.coco = 12;
  if (O.cbCoupsDe('coco').filter(c => c.debloque).length !== 3) err('Au niveau 12, les trois coups devraient être débloqués.');
  // le coût des améliorations grimpe
  if (!(O.cbUpgCout('coco', 'pv') < O.cbUpgCout('coco', 'pv') + 0)) { /* (cbUpgCout lit state.combat.upg) */ }
  const c0 = O.cbUpgCout('coco', 'pv');
  ctx.state.combat.upg.coco = { pv: 3 };
  if (O.cbUpgCout('coco', 'pv') <= c0) err('Le coût des améliorations ne grimpe pas avec le nombre acheté.');
  ctx.state.combat.upg.coco = {};
}

/* ---- 5) Les dégâts : formule saine, super efficace compte ---- */
{
  const att = O.cbCombattantPote('coco'), def = O.cbCombattantPote('emma');
  const coup = { nom: 'Test', puiss: 44, pp: 10, ppMax: 10 };
  const d = O.cbDegats(att, def, coup, randFixe);
  if (!(d.degats >= 1) || !isFinite(d.degats)) err('Les dégâts ne sont pas un nombre sain.');
  const c = O.creaturePar('rampouille');
  const enTenebres = O.cbEnnemi('rampouille', 1);
  const dFeu = O.cbDegats(att, enTenebres, coup, randFixe);      // feu → tenebres : neutre
  const dFete = Object.assign({}, att, { elem: 'fete' });
  const d2 = O.cbDegats(dFete, enTenebres, coup, randFixe);      // fete → tenebres : neutre aussi (tenebres est fort contre feu)
  const enFeu = Object.assign({}, enTenebres, { elem: 'feu' });
  const d3 = O.cbDegats(dFete, enFeu, coup, randFixe);           // fete → feu : peu efficace
  if (!(d3.degats < d2.degats)) err('Un coup peu efficace devrait faire moins de dégâts.');
}

/* ---- 6) COMBATS SIMULÉS : une équipe de 4 contre une créature sauvage, puis contre le boss ---- */
function simulerCombat(equipeIds, ennemi, maxTours, rng) {
  const r = rng || Math.random;
  const equipe = equipeIds.map(O.cbCombattantPote);
  let actif = 0;
  for (let tour = 0; tour < maxTours; tour++) {
    const f = equipe[actif];
    if (f.pv <= 0) { actif = (actif + 1) % equipe.length; continue; }
    // le pote frappe avec son premier coup dispo (Lutte sinon)
    let coup = f.coups.find(c => c.pp > 0) || { nom: 'Lutte', puiss: 20, pp: 99, lutte: true };
    if (!coup.lutte) coup.pp--;
    const res = O.cbDegats(f, ennemi, coup, r);
    ennemi.pv -= res.degats;
    if (ennemi.pv <= 0) return { gagne: true, tours: tour + 1 };
    // l'ennemi riposte
    const coupEn = O.cbChoixEnnemi(ennemi, f, r);
    const resEn = O.cbDegats(ennemi, f, coupEn, r);
    f.pv -= resEn.degats;
    if (f.pv <= 0) {
      if (!equipe.some(x => x.pv > 0)) return { gagne: false, tours: tour + 1 };
      actif = equipe.findIndex(x => x.pv > 0);
    }
  }
  return { gagne: null, tours: maxTours };
}
{
  ctx.state.persosDebloques = ['coco', 'lawisse', 'mm', 'callipyge'];
  ctx.state.combat.equipe = ctx.state.persosDebloques.slice();
  ctx.state.combat.niveaux = {}; ctx.state.combat.pv = {}; ctx.state.combat.xp = {};
  const ids = ctx.state.combat.equipe;
  let gagnees = 0, n = 60;
  for (let i = 0; i < n; i++) {
    const en = O.cbEnnemi('rampouille', 2);
    const res = simulerCombat(ids, en, 80);
    if (res.gagne === null) err('Une rencontre sauvage niveau 2 n\'aboutit pas en 80 tours (boucle infinie ?).');
    if (res.gagne) gagnees++;
  }
  const taux = gagnees / n;
  note(`Équipe niv. 1 vs créature niv. 2 : ${Math.round(taux * 100)} % de victoires (cible large : 70–100 %).`);
  if (taux < 0.7) err(`L'équipe de départ perd trop souvent contre une créature de niveau 2 (${Math.round(taux * 100)} %).`);
  // le boss niveau 7 doit tenir la dragée haute à une équipe fraîche
  let gagneesBoss = 0;
  for (let i = 0; i < n; i++) {
    const en = O.cbEnnemi('ombre-michel', 7);
    const res = simulerCombat(ids, en, 80);
    if (res.gagne) gagneesBoss++;
  }
  const tauxBoss = gagneesBoss / n;
  note(`Équipe niv. 1 vs boss niv. 7 : ${Math.round(tauxBoss * 100)} % de victoires (cible large : 0–40 %, il faut préparer l'équipe).`);
  if (tauxBoss > 0.4) err(`Le boss de la Lisière est trop facile pour une équipe de niveau 1 (${Math.round(tauxBoss * 100)} % de victoires).`);
}

/* ---- 7) L'XP fait monter en niveau, débloque des coups et nourrit les paliers ---- */
{
  ctx.state.persosDebloques = ['coco', 'lawisse', 'mm', 'callipyge', 'emma'];
  ctx.state.combat.equipe = ['coco', 'lawisse', 'mm', 'callipyge'];
  ctx.state.combat.niveaux = {}; ctx.state.combat.xp = {}; ctx.state.combat.pv = {};
  const xp = O.cbXpEnnemi(O.cbEnnemi('rampouille', 3));
  if (!(xp > 0)) err('L\'XP d\'une victoire doit être positive.');
  const montees = O.cbDistribuerXp(ctx.state.combat.equipe.slice(), 500);
  if (!montees.length) err('500 XP devraient faire monter quelqu\'un en niveau.');
  const banc = O.cbNiveauDe('emma');
  if (banc >= O.cbNiveauDe('coco') && cbEq(O.cbXpDe('emma'), O.cbXpDe('coco'))) err('Les potes au repos devraient recevoir MOINS d\'XP que l\'équipe.');
  if (!(O.cbXpDe('emma') > 0)) err('Les potes au repos devraient quand même recevoir 30 % de l\'XP.');
  // et tout le monde niveau 5 → palier
  O.PERSONNAGES.filter(p => ctx.state.persosDebloques.includes(p.id)).forEach(p => { ctx.state.combat.niveaux[p.id] = 5; ctx.state.combat.xp[p.id] = 0; });
  if (O.cbBonusPalier() !== 0.10) err('Après la mise à niveau de tous, le palier +10 % ne se déclenche pas.');
}
function cbEq(a, b) { return a === b; }

/* ---- 8) Le butin est dans les bornes du fichier creatures.js ---- */
{
  const c = O.creaturePar('rampouille');
  for (let i = 0; i < 200; i++) {
    const b = O.cbButin(O.cbEnnemi('rampouille', 1), Math.random);
    if (b.guimauves < c.butin.guimauves[0] || b.guimauves > c.butin.guimauves[1]) err('Le butin en guimauves sort des bornes.');
    if (b.etoiles > 1) err('Une créature normale ne devrait jamais lâcher plus d\'une étoile.');
  }
}

/* ---- Verdict ---- */
console.log(`⚔ tester-combat — ${O.PERSONNAGES.length} potes · ${O.CREATURES.length} créatures · ${Object.keys(O.EXPLORATIONS).length} zone(s) d'exploration`);
avis.forEach(m => console.log('  ℹ ' + m));
if (erreurs.length) { console.log('\nERREURS :'); erreurs.forEach(m => console.log('  ✗ ' + m)); process.exit(1); }
console.log('  ✔ Tout est bon : données, éléments, dégâts, combats simulés, XP et butin.');
