/* ============================================================
   js/interface/fiche-exploration.js — Fiche d'une zone d'exploration (v21, touche E devant son entrée) : rencontres sauvages, boss, tente de repos.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   Réutilise le panneau #zoneOverlay des fiches existantes : mêmes classes, mêmes boutons, donc
   mêmes réglages tactiles et « petits écrans ». Le combat reste OPTIONNEL : cette fiche ne bloque rien.
   ===================================================================== */

function cbEquipeResume() {
  const eq = (state.combat && state.combat.equipe) || [];
  if (!eq.length) return 'Aucune équipe de combat choisie : ouvre le menu (R) → ⚔ Combat.';
  return 'Équipe : ' + eq.map(id => {
    const p = PERSONNAGES.find(x => x.id === id);
    const s = cbStatsDe(id);
    const pv = (state.combat.pv[id] != null) ? state.combat.pv[id] : s.pvMax;
    return `${p.surnom} niv. ${cbNiveauDe(id)} (${Math.max(0, pv)}/${s.pvMax})`;
  }).join(' · ');
}
function cbButinResume() {
  return `🍪 ${state.butin.guimauves}   🪵 ${state.butin.bois}   ⭐ ${state.butin.etoiles}`;
}
// Tente de repos / feu de camp : l'équipe revient à fond (gratuit).
function cbSoignerEquipe() {
  (state.combat && state.combat.equipe || []).forEach(id => { state.combat.pv[id] = cbStatsDe(id).pvMax; });
  saveGame();
}

function openFicheExploration(l) {
  ficheLieuReset();
  gameState = 'zoneOverlay'; currentZone = null; currentLieu = l;
  const e = l.exploration;
  const bossFait = !!state.bossBattus[e.id];
  document.getElementById('zoneBadge').textContent = '🌫️ ZONE SAUVAGE';
  document.getElementById('zoneTitle').textContent = l.emoji + ' ' + l.nom;
  document.getElementById('zoneTheme').textContent = 'Zone d\'exploration — combats de créatures';
  document.getElementById('zoneDesc').textContent =
    l.ambiance + '\n\n' +
    `Des créatures de niveau ${e.nivMin} à ${e.nivMax} y rôdent. Chaque victoire rapporte de l'XP et du butin (🍪 guimauves, 🪵 bois, parfois ⭐ étoiles).\n\n` +
    (bossFait ? 'Le boss de la zone est déjà vaincu : tu peux le redéfier quand tu veux (plus de bonus la première fois).'
              : `Au fond de la zone guette un BOSS : ${creaturePar(e.boss).nom}, niveau ${e.bossNiv}. Impossible de lui échapper, mais la première victoire rapporte des étoiles ⭐ et ouvre la tente de repos.`) +
    '\n\n' + cbEquipeResume() + '\n\nLe combat est facultatif : on peut toujours passer son chemin. Mais c\'est le moyen le plus rapide de faire monter la bande de niveau.';
  const ban = document.getElementById('zoneBanner');
  ban.style.display = 'none'; ban.removeAttribute('src');
  // Les cartes = les actions de la zone
  const box = document.getElementById('zoneQuests');
  box.innerHTML = '';
  box.classList.add('show');
  const carte = (titre, desc, boutonTxt, fn, dis, fait) => {
    const card = document.createElement('div');
    card.className = 'questCard' + (fait ? ' done' : '');
    const t = document.createElement('div'); t.className = 'qNom'; t.textContent = titre; card.appendChild(t);
    if (desc) { const d = document.createElement('div'); d.className = 'qDesc'; d.textContent = desc; card.appendChild(d); }
    if (!fait && boutonTxt) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = boutonTxt;
      b.disabled = !!dis;
      b.addEventListener('click', fn);
      card.appendChild(b);
    }
    box.appendChild(card);
    return card;
  };
  carte('⚔ Explorer la zone', 'Une rencontre sauvage au hasard : niveau ' + e.nivMin + ' à ' + e.nivMax + '.',
    '▶ Chercher une créature', () => lancerCombat(e, 'sauvage'), !cbEquipeSilencieux());
  carte('👹 Défier le boss', `${creaturePar(e.boss).nom}, niveau ${e.bossNiv}. Fuite impossible !`,
    '▶ Défier ' + creaturePar(e.boss).nom, () => lancerCombat(e, 'boss'), !cbEquipeSilencieux(), bossFait);
  if (bossFait) {
    carte('⛺ Tente de repos', 'L\'équipe entière récupère TOUTES ses vies, gratuitement.', null, null, false, true)
      .appendChild((() => { const b = document.createElement('button'); b.type = 'button'; b.textContent = '⛺ Dormir (tout soigner)';
        b.addEventListener('click', () => { Snd.play('win'); cbSoignerEquipe(); showToast('⛺ L\'équipe a dormi comme des loirs : pleine forme !'); openFicheExploration(l); }); return b; })());
  }
  carte('⚔ Équipe de combat', 'Choisir qui se bat (1 à 4 potes), monter en niveau, acheter des améliorations avec les guimauves.',
    '⚔ Gérer l\'équipe', () => openCBEquipe());
  carte('🍪 Ton butin', cbButinResume() + '\nLes guimauves servent d\'objets en combat et d\'améliorations dans le menu ⚔ Combat (R).', null, null, false, false);
  document.getElementById('zoneStartBtn').style.display = 'none';
  Snd.play('open');
  document.getElementById('zoneOverlay').classList.add('active');
  document.getElementById('interactPrompt').style.display = 'none';
}
// Comme cbEquipeOk, mais sans message : pour griser les boutons de la fiche.
function cbEquipeSilencieux() {
  const eq = (state.combat && state.combat.equipe) || [];
  if (!eq.length) return false;
  return eq.some(id => (state.combat.pv[id] == null ? cbStatsDe(id).pvMax : state.combat.pv[id]) > 0);
}
