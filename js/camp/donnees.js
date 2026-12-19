/* ============================================================
   js/camp/donnees.js — Le mode « après le Grand Feu » (v21.0) : les cookies 🍪, les chantiers du Camp, les stats et attaques de combat des potes, les Ombres des Ténèbres.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

/* =====================================================================
   LE CAMP (v21.0) — après le Grand Feu, la bande reste réunie : elle rebâtit
   son camp, gagne des cookies et affronte les Ombres sorties du Portail des
   Ombres. Tout tourne sur UNE monnaie (le cookie 🍪, en souvenir du Cookie
   Sacré) et sur la même sauvegarde que le reste du jeu (state.camp, voir
   sauvegarde.js) : les anciennes sauvegardes se chargent toujours.
   Décisions de Coco : camp = panneau (rien de nouveau posé dans le hub),
   monnaie = cookies, ennemis = Ombres, combats tour par tour façon Pokémon,
   équipe de 4 potes au choix, chacun sa partie (aucun serveur).
   ===================================================================== */

/* ---------- Les chantiers du Camp ----------
   niveaux : 0 (pas construit) à 5. Coût du niveau suivant = base * CAMP_COUT_CROISSANCE^niveau,
   diminué par le Chantier Général. prod : cookies/s apportés par le chantier (la Cantine). */
const CAMP_NIVEAU_MAX = 5;
const CAMP_COUT_CROISSANCE = 1.9;
const CAMP_BONUS_ATK_PAR_NIV = 0.08;   // Fanal : +8 % d'attaque par niveau
const CAMP_BONUS_PV_PAR_NIV = 0.08;    // Rempart : +8 % de PV max par niveau
const CAMP_SOIN_DE_BASE = 0.25;        // sans Infirmerie : 25 % de PV récupérés entre deux vagues
const CAMP_SOIN_PAR_NIV = 0.12;        // +12 % par niveau d'Infirmerie
const CAMP_HORS_LIGNE_H_DEBASE = 4;    // Réserve à Miettes niveau 0 : 4 h de production comptées hors ligne
const CAMP_HORS_LIGNE_H_PAR_NIV = 2;   // +2 h par niveau de Réserve

const CHANTIERS = [
  { id: 'cantine',    emoji: '🍪', nom: 'La Cantine de Perline',
    desc: 'La cuisine centrale du camp. Chaque niveau sort des cookies, même quand le jeu est fermé.',
    base: 50, prodParNiv: 0.2,
    effet: n => n > 0 ? ((n * 0.2).toFixed(1).replace('.', ',') + ' cookie' + (n > 1 ? 's' : '') + '/s') : 'aucune production' },
  { id: 'fanal',      emoji: '🔦', nom: 'Le Fanal',
    desc: 'Une lanterne géante braquée sur le Portail des Ombres. La lumière aiguise les coups de la bande.',
    base: 80,
    effet: n => '+' + Math.round(n * CAMP_BONUS_ATK_PAR_NIV * 100) + " % d'attaque en combat" },
  { id: 'rempart',    emoji: '🛡️', nom: 'Le Rempart de Miettes',
    desc: 'Un mur de sacs de miettes autour du camp. La bande encaisse mieux.',
    base: 80,
    effet: n => '+' + Math.round(n * CAMP_BONUS_PV_PAR_NIV * 100) + ' % de PV max en combat' },
  { id: 'infirmerie', emoji: '⛑️', nom: "L'Infirmerie de Camille",
    desc: 'Plâtres, citronnade et pansements. Entre deux vagues, la bande récupère une partie de ses PV.',
    base: 120,
    effet: n => 'soigne ' + Math.round((CAMP_SOIN_DE_BASE + n * CAMP_SOIN_PAR_NIV) * 100) + ' % des PV entre les vagues' },
  { id: 'reserve',    emoji: '🗄️', nom: 'La Réserve à Miettes',
    desc: "Plus la réserve est grande, plus la production s'accumule loin quand le jeu est fermé.",
    base: 100,
    effet: n => "production hors ligne comptée jusqu'à " + (CAMP_HORS_LIGNE_H_DEBASE + n * CAMP_HORS_LIGNE_H_PAR_NIV) + ' h' },
  { id: 'chantier',   emoji: '🧱', nom: 'Le Chantier Général',
    desc: "L'atelier des potes bricoleurs. Chaque niveau rend TOUS les chantiers moins chers.",
    base: 150,
    effet: n => '-' + Math.round(n * 8) + ' % sur le prix des autres chantiers' }
];
/* (petite aide : le texte du prix s'affiche via campCout) */

/* ---------- Stats et attaques de combat ----------
   Les traits du tableau des suspects décrivent les SUSPECTS ; pour la bande, chaque pote
   a ses stats fixées ici (pv, atk, def, spd) et une attaque tirée de SA quête (son mini-jeu).
   Max 4 membres d'équipe au choix (décision de Coco). Coco en fait partie. */
const CAMP_TAILLE_EQUIPE = 4;

const STATS_POTES = {
  coco:      { pv: 55, atk: 13, def: 8,  spd: 9,  attaque: 'Coup de Pédale',      desc: 'Un sprint de vélo en pleine figure.' },
  lawisse:   { pv: 60, atk: 12, def: 10, spd: 7,  attaque: "Pluie d'Or",         desc: 'Une avalanche de pièces bien comptées.' },
  mm:        { pv: 58, atk: 14, def: 7,  spd: 8,  attaque: 'Smash Magique',        desc: 'Un ballon de volley qui fume.' },
  callipyge: { pv: 50, atk: 12, def: 6,  spd: 12, attaque: 'Sprint Éclair',        desc: 'Elle fonce plus vite que son ombre.' },
  berline:   { pv: 52, atk: 15, def: 6,  spd: 8,  attaque: 'Blague Foudroyante',   desc: 'Le rire qui blesse (les Ombres, surtout).' },
  elais:     { pv: 54, atk: 13, def: 7,  spd: 9,  attaque: 'Ciseaux Célestes',     desc: 'Une frange nette, un coup net.' },
  camille:   { pv: 56, atk: 11, def: 9,  spd: 8,  attaque: 'Citron Ballon',        desc: "Elle renvoie le citron à l'envoyeur." },
  emma:      { pv: 50, atk: 16, def: 6,  spd: 7,  attaque: 'Vérité Piquante',      desc: 'Une réplique sarcasmée en plein museau.' },
  lilie:     { pv: 52, atk: 13, def: 7,  spd: 10, attaque: 'Paillettes Aveuglantes', desc: 'Ça brille, ça éblouit, ça pique.' },
  noe:       { pv: 57, atk: 14, def: 8,  spd: 6,  attaque: 'Meme HP',              desc: "Un gif si drôle que l'Ombre se déconcentre." },
  tristan:   { pv: 58, atk: 13, def: 9,  spd: 9,  attaque: 'Roue Avant',           desc: "La moto passe, l'Ombre tombe." },
  noah:      { pv: 55, atk: 12, def: 8,  spd: 8,  attaque: 'Tir de la Honte',      desc: "Un avis si mauvais qu'il fait mal." },
  naomi:     { pv: 51, atk: 15, def: 6,  spd: 9,  attaque: 'Note Grave',           desc: 'Une basse qui fait trembler les ténèbres.' },
  sinclair:  { pv: 62, atk: 11, def: 11, spd: 5,  attaque: 'Charme Étouffant',     desc: "Un sourire de trop, l'Ombre suffoque." },
  maeva:     { pv: 59, atk: 15, def: 8,  spd: 8,  attaque: 'Panier Perfide',       desc: 'Tir à trois points, zéro filet.' }
};

/* ---------- Les Ombres des Ténèbres ----------
   Une vague = 1 à 3 Ombres (toutes les 5 vagues : l'Écho de la Voix, plus costaud).
   Les stats montrent avec la vague : le mode est fait pour durer très longtemps. */
function ombreNom(vague, i) {
  if (vague % 5 === 0) return 'Écho de la Voix 🌑';
  const noms = vague < 3 ? ['Ombre Timide', 'Ombre Hésitante']
    : vague < 6 ? ['Ombre Grognonne', 'Ombre Ruse', 'Ombre Hurlante']
    : vague < 10 ? ['Ombre des Ténèbres', 'Ombre Vorace', 'Ombre Rampante']
    : ['Ombre Ancienne', 'Ombre Colossale', 'Ombre Grinçante'];
  return noms[(vague + i) % noms.length];
}
// Les caractéristiques d'une vague (pure : testable sans navigateur). Renvoie la liste des ennemis.
// Équilibre (v21.0) : une bande de 4 potes tout juste réunie enchaîne les vagues 1 à 4 sans trop de dégâts,
// la 5e (boss) demande déjà un Fanal ou un Rempart, et au-delà la difficulté grimpe sans fin.
function ombreVague(n) {
  const boss = n % 5 === 0;
  const nb = boss ? 3 : (n < 3 ? 1 : (n < 5 ? 2 : 3));
  const liste = [];
  for (let i = 0; i < nb; i++) {
    const estBoss = boss && i === 0;
    const k = estBoss ? 2.4 : 1;
    const pv = Math.round((24 + 10 * (n - 1)) * k);
    liste.push({
      cote: 'ennemi',
      nom: estBoss ? 'Écho de la Voix 🌑' : ombreNom(n, i),
      boss: estBoss,
      pvMax: pv,
      pv: pv,
      atk: Math.min(26, Math.round((6 + 1.6 * (n - 1)) * (estBoss ? 1.8 : 1))),
      def: Math.min(18, Math.round(3 + 1.1 * (n - 1)) + (estBoss ? 3 : 0)),
      spd: Math.round(5 + Math.min(8, 1 + n * 0.5)) + (estBoss ? 2 : 0),
      vivant: true,
      defend: false
    });
  }
  return liste;
}
// Cookies gagnés pour avoir nettoyé la vague n (pure).
function ombreButin(n, nbEnnemis) { return 12 + 6 * n + 2 * nbEnnemis; }

/* ---------- L'état du camp dans la sauvegarde ----------
   campParDefaut : un camp tout neuf. campFusionner : lit le champ `camp` d'une
   sauvegarde (ancienne ou récente) et renvoie un état complet, sans jamais
   faire planter une vieille sauvegarde (champ absent = valeurs par défaut). */
function campParDefaut() {
  return { cookies: 0, chantiers: {}, vague: 0, equipe: [], prodT: 0, introVue: false };
}
function campFusionner(camp) {
  const d = campParDefaut();
  if (!camp || typeof camp !== 'object') {
    // Première fois que ce joueur voit le Camp :
    // si le Grand Feu est déjà allumé, la bande met en commun 40 cookies de bienvenue.
    if (state.feuAllume) d.cookies = 40;
    return d;
  }
  d.cookies = Number.isFinite(camp.cookies) ? Math.max(0, Math.floor(camp.cookies)) : d.cookies;
  if (camp.chantiers && typeof camp.chantiers === 'object') {
    for (const ch of CHANTIERS) {
      const n = camp.chantiers[ch.id];
      if (Number.isFinite(n)) d.chantiers[ch.id] = Math.max(0, Math.min(CAMP_NIVEAU_MAX, Math.floor(n)));
    }
  }
  d.vague = Number.isFinite(camp.vague) ? Math.max(0, Math.floor(camp.vague)) : 0;
  if (Array.isArray(camp.equipe)) d.equipe = camp.equipe.filter(id => STATS_POTES[id] && state.persosDebloques.includes(id));
  d.equipe = d.equipe.slice(0, CAMP_TAILLE_EQUIPE);
  d.prodT = Number.isFinite(camp.prodT) ? Math.max(0, Math.floor(camp.prodT)) : 0;
  d.introVue = !!camp.introVue;
  return d;
}
// Les niveaux : chantierNiv('cantine') → 0..5 (0 = pas construit).
function campNiv(id) { return (state.camp && state.camp.chantiers[id]) || 0; }
// Production du camp, en cookies par seconde.
function campProdParSec() {
  return campNiv('cantine') * 0.2;
}
// Combien d'heures de production on compte quand le jeu reste fermé.
function campHorsLigneH() { return CAMP_HORS_LIGNE_H_DEBASE + campNiv('reserve') * CAMP_HORS_LIGNE_H_PAR_NIV; }
// Le soin entre deux vagues (0..1).
function campSoinEntreVagues() { return CAMP_SOIN_DE_BASE + campNiv('infirmerie') * CAMP_SOIN_PAR_NIV; }
// Coût du chantier au niveau suivant (n = niveau actuel), Chantier Général inclus.
function campCout(id) {
  const ch = CHANTIERS.find(c => c.id === id);
  if (!ch) return Infinity;
  const n = campNiv(id);
  const remise = 1 - 0.08 * campNiv('chantier');
  return Math.max(1, Math.round(ch.base * Math.pow(CAMP_COUT_CROISSANCE, n) * Math.max(0.6, remise)));
}
// Le camp est-il disponible ? (il s'ouvre après le Grand Feu)
function campDispo() { return !!(state.feuAllume && state.camp); }
