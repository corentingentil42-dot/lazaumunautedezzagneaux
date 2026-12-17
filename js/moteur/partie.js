/* ============================================================
   js/moteur/partie.js — Démarrer / recommencer une partie, intro de Coco, mise à jour du HUD.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

// Tuto de début : reste vrai tant que Coco n'a pas gagné SA course.
// La course se relance en boucle tant qu'elle n'est pas réussie.
let tutorialDone = false;
function newGameFromTitle() {
  if (!confirm('Effacer ta progression et recommencer à zéro ?')) return;
  startGame(true);
}
function startGame(fresh) {
  if (gameState !== 'title') return; // garde : Entrée + clic ne doivent pas lancer la partie deux fois
  // v20.40 : si le joueur lance sans avoir répondu à « Ordinateur ou Téléphone ? » (touche Entrée),
  // on retient l'appareil détecté automatiquement, comme s'il avait cliqué sur le bouton.
  if (!appareilChoisi) choisirAppareil(APPAREIL_AUTO, true);
  if (fresh === true) resetGame(); else loadGame();
  refreshWanderers();
  gameState = 'playing';
  document.body.classList.remove('onTitle');
  document.getElementById('titleScreen').style.display = 'none';
  updateHUD();
  Snd.ensure(); Snd.music('hub'); Snd.play('select');
  if (!loopStarted) { loopStarted = true; requestAnimationFrame(loop); } // une seule boucle, minicarte incluse
  // Partie reprise : Coco est déjà recruté (la course du tuto est gagnée), on ne rejoue pas l'intro.
  if (state.persosDebloques.includes('coco')) {
    showToast('💾 Partie reprise : ' + (state.persosDebloques.length - 1) + '/' + (PERSONNAGES.length - 1) + ' potes');
    annoncerApresFeu();
    return;
  }
  // TUTORIEL D'OUVERTURE : c'est COCO en personne qui parle, avec une
  // expression qui change à chaque réplique (assets/tuto-coco/, avec repli
  // sur son portrait assets/portraits/coco.jpg).
  openDialogue('Coco', [
    { text: "Salut ! Moi c'est Coco, le grand chef de la Z'aumunauté dez Z'Agneaux. Enfin... de ce qu'il en reste. 😎", expr: 'hello' },
    { text: "Six mois qu'un truc a tout cassé : le Vendredi 13, le Cookie Sacré de la Grande Surprise a disparu. À 22h13, pile. Depuis, plus personne ne se parle, chacun est retranché dans SA zone.", expr: 'explain' },
    { text: "Et devine qui écope ? Moi. Le gars qui a déjà avoué un cookie dans sa vie. Sauf que c'était l'AUTRE, le cookie de secours. Bref : je vais trouver le vrai coupable, et ce sera pas moi.", expr: 'determined' },
    { text: "Le plan : réveiller la bande en gagnant leurs défis. Chaque pote recruté verse SA version au dossier — et chaque version élimine des suspects de la liste. La vérité, elle se recoupe.", expr: 'explain' },
    { text: "Commandes : flèches ou ZQSD, E pour parler, R pour l'équipe, M pour la carte, J pour le dossier. Mais d'abord, prouve que t'es digne : MA course d'entraînement ! 🚴", expr: 'happy' }
  ], () => { launchMiniGame(zones.find(z => z.id === 'coco')); }, 'coco');
}
function updateHUD() {
  const p = PERSONNAGES.find(x => x.id === state.persoActif) || PERSONNAGES[0];
  document.getElementById('hudName').textContent = p.surnom;
}
// v21 (« L'Après-Feu ») : une seule fois, quand on joue avec Coco déjà recruté, Coco annonce la suite :
// les Ombres sont revenues à la Lisière, et l'équipe de combat se choisit dans le menu (R → ⚔ Combat).
function annoncerApresFeu() {
  if (state.cbIntro || !state.persosDebloques.includes('coco')) return;
  state.cbIntro = true; saveGame();
  cbApresIntroTimer = setTimeout(() => {
    openDialogue('Coco', [
      "Alors, on profite de la fête ? Sauf que... t'as vu la lisière, là, au bord du camp ? 🌫️",
      "Depuis que le Grand Feu s'est allumé, des OMBRES sont revenues rôder à sa lueur. Des créatures, des silhouettes... et une GROSSE avec une moustache que je n'oserais pas nommer.",
      "Bonne nouvelle : la bande est au complet et elle n'a plus peur de rien. Choisis ton équipe de combat (menu R, puis ⚔ Combat) et va les affronter à la Lisière des Ombres (E devant l'entrée).",
      "Chaque victoire fait monter les niveaux et rapporte du butin : guimauves 🍪, bois 🪵, étoiles ⭐. Et le feu de camp soigne gratuitement l'équipe. Règle d'or : fais TOURNER tout le monde, chaque palier d'équipe donne +10 % de stats à tous !"
    ], () => showToast('🌫️ La Lisière des Ombres t\'attend au bord du hub. Équipe de combat : R → ⚔ Combat'), 'coco');
  }, 700);
}
let cbApresIntroTimer = null;
