/* ============================================================
   js/interface/equipe-combat.js — Panneau ⚔ Équipe de combat (v21) : choisir les 4 combattants, suivre niveaux et XP, acheter des améliorations avec les guimauves.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   Ouvre depuis le menu équipe (R) ou la fiche d'une zone d'exploration. S'ajoute au menu équipe
   existant : ce panneau NE choisit pas le perso qu'on incarne, il gère l'équipe qui COMBAT.
   ===================================================================== */

const CB_TAILLE_EQUIPE = 4;
function cbEquipeListe() { return (state.combat && state.combat.equipe) || []; }

function openCBEquipe() {
  if (gameState !== 'playing' && gameState !== 'teamMenu' && gameState !== 'zoneOverlay') return;
  gameState = 'cbEquipe';
  document.getElementById('teamMenu').classList.remove('active');
  document.getElementById('zoneOverlay').classList.remove('active');
  document.getElementById('cbEquipePanel').classList.add('active');
  try { renderCBEquipe(); } catch (err) { console.error('Erreur du panneau équipe de combat :', err); }
}
function closeCBEquipe() {
  document.getElementById('cbEquipePanel').classList.remove('active');
  gameState = 'playing';
}

function renderCBEquipe() {
  const grid = document.getElementById('cbEquipeGrid');
  grid.innerHTML = '';
  const eq = cbEquipeListe();
  const pal = cbPalierSuivant();
  document.getElementById('cbEquipeButin').textContent =
    `Butin : ${cbButinResume()} · Équipe ${eq.length}/${CB_TAILLE_EQUIPE}`;
  document.getElementById('cbEquipePalier').textContent =
    `Bonus d'équipe : +${Math.round(cbBonusPalier() * 100)} % de stats pour tout le monde` +
    (pal ? ` · palier suivant : TOUS les potes niveau ${pal} → +10 % de plus` : ' · tous les paliers sont franchis !');

  for (const p of PERSONNAGES) {
    if (!state.persosDebloques.includes(p.id)) continue;
    const id = p.id, s = cbStatsDe(id), niv = cbNiveauDe(id);
    const pv = (state.combat.pv[id] != null) ? state.combat.pv[id] : s.pvMax;
    const dans = eq.includes(id);
    const xp = cbXpDe(id), xpPour = cbXpPour(niv);
    const elem = ELEMENTS[p.elem] || ELEMENTS.fete;
    const card = document.createElement('div');
    card.className = 'cbCard' + (dans ? ' dans' : '');
    const head = document.createElement('div'); head.className = 'cbCardHead';
    const nm = document.createElement('div'); nm.className = 'cbCardNom';
    nm.innerHTML = `<b>${p.surnom}</b> <span class="cbElem" style="background:${elem.couleur}">${elem.emoji} ${elem.nom}</span>`;
    head.appendChild(nm);
    const tg = document.createElement('button');
    tg.type = 'button'; tg.className = 'cbToggle' + (dans ? ' on' : '');
    tg.textContent = dans ? '⚔ Dans l\'équipe' : '+ Ajouter';
    tg.disabled = !dans && eq.length >= CB_TAILLE_EQUIPE;
    tg.addEventListener('click', () => {
      Snd.play('select');
      const liste = cbEquipeListe();
      if (dans) state.combat.equipe = liste.filter(x => x !== id);
      else { if (liste.length >= CB_TAILLE_EQUIPE) return; state.combat.equipe = liste.concat([id]); }
      if (state.combat.pv[id] == null) state.combat.pv[id] = cbStatsDe(id).pvMax;
      saveGame();
      renderCBEquipe();
    });
    head.appendChild(tg);
    card.appendChild(head);
    const info = document.createElement('div'); info.className = 'cbCardInfo';
    info.innerHTML =
      `Niveau <b>${niv}</b> · PV ${Math.max(0, pv)}/${s.pvMax} · ATQ ${s.att} · DÉF ${s.def} · VIT ${s.vit}<br>` +
      `<span class="cbXpBar"><span style="width:${Math.min(100, Math.round(xp / xpPour * 100))}%"></span></span> ` +
      `<small>XP ${xp}/${xpPour}</small><br>` +
      `Coups : ${cbCoupsDe(id).map(c => c.debloque ? cbEsc(c.nom) : `<span class="cbCoupFerme">${cbEsc(c.nom)} (niv. ${c.niv})</span>`).join(' · ')}`;
    card.appendChild(info);
    const ups = document.createElement('div'); ups.className = 'cbUpgs';
    ['pv', 'att', 'def'].forEach(type => {
      const u = CB_UPGS[type];
      const cout = cbUpgCout(id, type);
      const nb = (state.combat.upg[id] && state.combat.upg[id][type]) || 0;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cbUpg';
      b.innerHTML = `${u.texte} <small>(×${nb}) · 🍪 ${cout}</small>`;
      b.disabled = state.butin.guimauves < cout || niv >= CB_NIV_MAX;
      b.title = `Amélioration permanente, payée en guimauves`;
      b.addEventListener('click', () => {
        const coutActuel = cbUpgCout(id, type);
        if (state.butin.guimauves < coutActuel) return;
        state.butin.guimauves -= coutActuel;
        state.combat.upg[id] = state.combat.upg[id] || {};
        state.combat.upg[id][type] = ((state.combat.upg[id][type] || 0) + 1);
        if (type === 'pv') state.combat.pv[id] = Math.min(cbStatsDe(id).pvMax, ((state.combat.pv[id] != null) ? state.combat.pv[id] : cbStatsDe(id).pvMax) + u.pas);
        Snd.play('coin');
        saveGame();
        renderCBEquipe();
      });
      ups.appendChild(b);
    });
    card.appendChild(ups);
    grid.appendChild(card);
  }
}

document.getElementById('btnCloseCBEquipe').addEventListener('click', () => { if (gameState === 'cbEquipe') closeCBEquipe(); });
