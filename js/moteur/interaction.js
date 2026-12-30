/* ============================================================
   js/moteur/interaction.js — Touche E : parler à un perso, entrer dans une zone, fouiller une zone d'enquête, allumer le Grand Feu (vraie fin).
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

function tryInteract() {
  if (!nearbyTarget) return;
  if (nearbyTarget.type === 'campfire') { campfireInteract(); return; }
  // v21.0 : le Portail des Ombres, entrée des combats (mode après le Grand Feu)
  if (nearbyTarget.type === 'portail') {
    if (!campDispo()) {
      Snd.play('sign');
      openDialogue('Portail des Ombres', [
        "Un portail de pierre, scellé par des chaînes, au milieu des arbres. Derrière la dalle, quelque chose bouge. Quelque chose de sombre.",
        "Il ne s'ouvrira qu'une fois le Grand Feu allumé : les Ombres n'attaquent pas une bande dispersée."
      ], null);
      return;
    }
    Snd.play('sign');
    openCampPanel();
    return;
  }
  if (nearbyTarget.type === 'lieu') { Snd.play('sign'); openLieuOverlay(nearbyTarget.ref); return; }
  if (nearbyTarget.type === 'zone') {
    const z = nearbyTarget.ref;
    // v20.23 : devant la maison d'un pote recruté il y a une PANCARTE (le pote, lui, se balade dans le hub) :
    // l'utiliser ouvre la fiche de sa quête pour la rejouer. Pas de double du personnage.
    if (z.id === 'coco' || state.persosDebloques.includes(z.id)) { Snd.play('sign'); openZoneOverlay(z); return; }
    // La zone de Coco (le Circuit) : terrain d'entraînement pour Coco,
    // mais si on joue un autre perso et que Coco est recruté, on peut
    // d'abord discuter avec lui (dialogue d'affinité), puis le menu zone.
    if (z.id === 'coco' && state.persoActif !== 'coco' && state.persosDebloques.includes('coco')) {
      const aff = affinLines('coco', state.persoActif, true);
      openDialogue(z.surnom, aff || pickCasualChat('coco'), () => openZoneOverlay(z), 'coco');
      return;
    }
    // La zone de Coco quand c'est Coco qui joue : entraînement direct.
    if (z.id === 'coco') { openZoneOverlay(z); return; }
    if (state.persosDebloques.includes(z.id) && z.id !== state.persoActif) {
      // DIALOGUE D'AFFINITÉ : dépend de QUI joue, de QUI on parle, et
      // du LIEU (devant sa maison → répliques de zone en plus).
      const aff = affinLines(z.id, state.persoActif, true);
      openDialogue(z.surnom, aff || pickCasualChat(z.id), null, z.id);
    } else {
      const lines = [
        PRIVATE_JOKES[z.id] || "« ... »",
        `« Pour ma quête : ${z.quete.desc} »`,
        `Appuie sur E pour lancer la quête !`
      ];
      openDialogue(z.surnom, lines, () => {
        openZoneOverlay(z);
      }, z.id);
    }
  } else if (nearbyTarget.type === 'wanderer') {
    const w = nearbyTarget.ref;
    // Même chose pour les persos qui errent sur le hub (pas de
    // répliques de zone ici : ils ne sont pas chez eux).
    const aff = affinLines(w.perso.id, state.persoActif, false);
    openDialogue(w.perso.surnom, aff || pickCasualChat(w.perso.id), null, w.perso.id);
  }
}

// ---- LA VRAIE FIN : le Grand Feu de la Z'aumunauté ----
// Réunir toute la bande n'est qu'un succès : la vraie fin, c'est d'allumer le Grand
// Feu, au sud de la fontaine. Il ne s'allume que si la bande est AU COMPLET et l'enquête bouclée : c'est là que se tient le procès.
function campfireInteract() {
  const complete = state.persosDebloques.length >= PERSONNAGES.length;
  // v21.17 : bande au complet + tous les indices = le procès (js/finale/). C'est lui qui allume le Grand Feu.
  // (une partie d'avant la v21.17, au feu déjà allumé, y a droit aussi : E au feu lance le procès, le Camp reste sur C / son bouton)
  if (finProcesPret()) { finProposer(); return; }
  if (state.feuAllume) {
    // v21.0 : le Grand Feu allumé, le feu EST le camp — E ouvre le panneau du Camp.
    openCampPanel();
    return;
  }
  // v21.9 : il faut aussi avoir trouvé TOUS les indices (sinon on pouvait sauter toute l'enquête).
  const nbIndices = CASE_INDICES.filter(i => indiceTrouve(i.trait)).length;
  if (complete && caseTousIndices()) {   // affaire déjà classée mais feu éteint (bouton développeur) : on le rallume
    state.feuAllume = true;
    if (!state.camp) state.camp = campFusionner(null);
    saveGame(); showToast('🔥 Le Grand Feu est allumé !');
    return;
  }
  if (complete) {
    openDialogue('Grand Feu 🔥', [
      "La bande est au complet... mais on ne fête rien tant que l'enquête n'est pas bouclée.",
      `Indices trouvés : ${nbIndices}/${CASE_INDICES.length}. Fouille les zones d'enquête (la carte, touche M, les montre).`
    ], null);
    return;
  }
  openDialogue('Grand Feu 🔥', [
    "C'est ici que la Z'aumunauté célèbre ses grandes occasions. Il ne s'allume que si la bande est réunie AU COMPLET et que tous les indices sont trouvés.",
    `Potes recrutés : ${state.persosDebloques.length}/${PERSONNAGES.length}. Continue de gagner leurs défis !`
  ], null);
}
// La porte d'entrée du procès : une phrase, puis c'est parti.
function finProposer() {
  const reprise = !!state.finaleEtape;
  openDialogue('Grand Feu 🔥', [reprise
    ? "Le procès n'est pas fini. La bande t'attend là où tu l'as laissée."
    : (state.feuAllume
      ? "La bande est RÉUNIE autour du feu, les six indices sont dans le dossier. Il reste une chose à régler... savoir QUI."
      : "Tout est prêt : la bande est RÉUNIE au complet, les six indices sont dans le dossier. Il est temps d'allumer le Grand Feu... et de savoir QUI.")
  ], () => finLancer({ etape: state.finaleEtape }), 'coco');
}
