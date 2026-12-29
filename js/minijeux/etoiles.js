/* ============================================================
   js/minijeux/etoiles.js — ÉTOILES : règles de chaque mini-jeu (seuils 2★ / 3★), étoiles bonus ⭐. C'est ICI qu'on règle la difficulté des étoiles.
   (script classique : partage les variables globales des autres fichiers js/ ; l'ordre de chargement est dans index.html)
   ============================================================ */

// ==================== v20.25 : ÉTOILES = qualité de la partie ====================
// Les étoiles ne dépendent JAMAIS du nombre d'essais : à la 50e partie on peut encore viser ★★★.
// 1★ = victoire. Chaque règle donne les objectifs affichés (2★, 3★), le calcul, et une ligne de bilan.
const STAR_BONUS_TOTAL = 2; // jeux « tout ou rien » : 2 étoiles bonus ⭐ à ramasser pendant la partie
// --- Petits outils pour les étoiles bonus (dessin, ramassage, HUD) ---
function bonusInit(s) { s.bonus = 0; s.bonusPops = []; }
function bonusCollect(s, x, y) { s.bonus = (s.bonus || 0) + 1; (s.bonusPops = s.bonusPops || []).push({ x, y, t: 0 }); Snd.play('coin'); }
function bonusStarPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = (i % 2 === 0) ? r : r * 0.45;
    if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}
function bonusDraw(ctx, x, y, r, blink) {
  const k = 1 + 0.12 * Math.sin(performance.now() / 120);
  if (blink && Math.floor(performance.now() / 110) % 2 === 0) return; // clignote quand elle va disparaître
  ctx.save();
  ctx.shadowColor = '#ffe27a'; ctx.shadowBlur = 14;
  bonusStarPath(ctx, x, y, r * k);
  ctx.fillStyle = '#ffd23f'; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#a8740a'; ctx.stroke();
  bonusStarPath(ctx, x - r * 0.12, y - r * 0.14, r * 0.38 * k);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.restore();
}
function bonusDrawPops(ctx, s, dt) {
  if (!s.bonusPops) return;
  for (let i = s.bonusPops.length - 1; i >= 0; i--) {
    const p = s.bonusPops[i]; p.t += dt;
    if (p.t > 0.6) { s.bonusPops.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = 1 - p.t / 0.6;
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, 14 + p.t * 70, 0, Math.PI * 2); ctx.stroke();
    ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff3b0'; ctx.fillText('+⭐', p.x, p.y - 18 - p.t * 40);
    ctx.restore();
  }
}
function bonusHud(ctx, s, x, y) {
  ctx.save();
  ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'top';
  const n = s.bonus || 0;
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 96, y, 96, 30);
  ctx.fillStyle = n >= STAR_BONUS_TOTAL ? '#ffe27a' : '#ffd76b';
  ctx.fillText('⭐ ' + n + ' / ' + STAR_BONUS_TOTAL, x - 10, y + 6);
  ctx.restore();
}
const fmtS = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',') + ' s';
const errTxt = (n) => n <= 0 ? 'aucune erreur' : (n === 1 ? '1 erreur' : n + ' erreurs');
const starsByMin = (v, two, three) => v >= three ? 3 : (v >= two ? 2 : 1);  // plus c'est grand, mieux c'est
const starsByMax = (v, three, two) => v <= three ? 3 : (v <= two ? 2 : 1);  // plus c'est petit, mieux c'est
const starsByLives3 = (s) => { const e = 3 - s.lives; return e <= 0 ? 3 : (e === 1 ? 2 : 1); }; // 3 vies : 0 / 1 / 2 erreurs
const livesRule = (nom) => ({
  goals: ['Une seule erreur au maximum', 'Aucune erreur'],
  calc: starsByLives3,
  detail: s => nom + ' : ' + errTxt(3 - s.lives)
});
const bonusRule = (ou) => ({
  goals: ['Ramasser 1 étoile bonus ⭐ ' + ou, 'Ramasser les ' + STAR_BONUS_TOTAL + ' étoiles bonus ⭐ ' + ou],
  calc: s => Math.min(3, 1 + (s.bonus || 0)),
  detail: s => 'Étoiles bonus : ' + (s.bonus || 0) + ' / ' + STAR_BONUS_TOTAL
});
const STAR_RULES = {
  // Course de Coco (v20.27) : les étoiles = la place à l'arrivée. 1er ★★★ · 2ᵉ ★★ · 3ᵉ ★ · au-delà du podium : défaite (voir coco-course.js)
  course:    { goals: ['Finir 2ᵉ ou mieux', 'Finir 1er'], calc: s => s.place === 1 ? 3 : (s.place === 2 ? 2 : 1),
               detail: s => 'Tu finis ' + courseOrdinal(s.place) + ' sur ' + s.racers.length + (s.place > 1 && s.winnerName ? ' · 1er : ' + s.winnerName : '') + (s.falls ? ' · ' + s.falls + (s.falls > 1 ? ' chutes' : ' chute') : ' · aucune chute') },
  collecte:  { goals: ['Finir avec 15 s d\'avance', 'Finir avec 25 s d\'avance'], calc: s => starsByMin(s.timeLeft, 15, 25), detail: s => 'Il te restait ' + fmtS(s.timeLeft) },
  blagues:   { goals: ['Finir avec 10 s d\'avance', 'Finir avec 20 s d\'avance'], calc: s => starsByMin(s.timeLeft, 10, 20), detail: s => 'Il te restait ' + fmtS(s.timeLeft) },
  coiffure:  { goals: ['Finir en 30 s ou moins', 'Finir en 20 s ou moins'], calc: s => starsByMax(s.playTime, 20, 30), detail: s => 'Temps de coupe : ' + fmtS(s.playTime) },
  enigmes:   livesRule('Emma'),
  meme:      livesRule('Quiz'),
  avis:      livesRule('Avis'),
  mode:      { goals: ['Un style de 28 / 35 ou plus', 'Un style de 32 / 35 ou plus'], calc: s => starsByMin(s.score, 28, 32), detail: s => 'Style : ' + s.score + ' / 35' },
  rythme:    { goals: ['40 notes réussies', '55 notes réussies'], calc: s => starsByMin(s.hits, 40, 55), detail: s => 'Notes réussies : ' + s.hits + ' / ' + s.notes.length },
  charme:    { goals: ['2 jauges sur 3 remplies à 100 %', 'Les 3 jauges remplies à 100 %'], calc: s => Math.max(1, Math.min(3, s.filled)), detail: s => 'Jauges pleines : ' + s.filled + ' / ' + CHARME_PERSONNES.length },
  // La Descente des Ténèbres (v20.37) : étoiles = lanternes perdues sur les 3 actes (celles perdues avant une défaite comptent, voir minijeux/tenebres.js)
  tenebres:  { goals: ['Perdre 4 lanternes au maximum sur les 3 actes', 'Perdre 1 lanterne au maximum sur les 3 actes'], calc: s => { const e = s.tnLost || 0; return e <= 1 ? 3 : (e <= 4 ? 2 : 1); },
               detail: s => 'Lanternes perdues : ' + (s.tnLost || 0) },
  // L'Interro de la salle 211 (v21.2) : étoiles = crayons cassés sur les 3 épreuves (ceux perdus avant une défaite comptent, voir minijeux/ecole.js)
  ecole:     { goals: ['Casser 4 crayons au maximum sur les 3 épreuves', 'Casser 1 crayon au maximum sur les 3 épreuves'], calc: s => { const e = s.ecLost || 0; return e <= 1 ? 3 : (e <= 4 ? 2 : 1); },
               detail: s => 'Crayons cassés : ' + (s.ecLost || 0) },
  // Le Canapé de la bande (v21.5) : étoiles = coussins dégonflés sur les 3 épreuves (ceux perdus avant une défaite comptent, voir minijeux/amis.js)
  amis:      { goals: ['Perdre 4 coussins au maximum sur les 3 épreuves', 'Perdre 1 coussin au maximum sur les 3 épreuves'], calc: s => { const e = s.amLost || 0; return e <= 1 ? 3 : (e <= 4 ? 2 : 1); },
               detail: s => 'Coussins perdus : ' + (s.amLost || 0) },
  // La Maison de Mamie (v21.8) : étoiles = pelotes de laine défaites sur les 3 épreuves (celles perdues avant une défaite comptent, voir minijeux/famille.js)
  famille:   { goals: ['Défaire 4 pelotes au maximum sur les 3 épreuves', 'Défaire 1 pelote au maximum sur les 3 épreuves'], calc: s => { const e = s.fmLost || 0; return e <= 1 ? 3 : (e <= 4 ? 2 : 1); },
               detail: s => 'Pelotes défaites : ' + (s.fmLost || 0) },
  // La Kermesse (v21.16) : étoiles = barbes à papa tombées sur les 3 stands (celles perdues avant une défaite comptent, voir minijeux/kermesse.js)
  kermesse:  { goals: ['Faire tomber 4 barbes à papa au maximum sur les 3 stands', 'Faire tomber 1 barbe à papa au maximum sur les 3 stands'], calc: s => { const e = s.kmLost || 0; return e <= 1 ? 3 : (e <= 4 ? 2 : 1); },
               detail: s => 'Barbes à papa tombées : ' + (s.kmLost || 0) },
  // Le Cours d'EPS (v21.15) : étoiles = gourdes vidées sur les 3 épreuves (celles perdues avant une défaite comptent, voir minijeux/sport.js)
  sport:     { goals: ['Vider 4 gourdes au maximum sur les 3 épreuves', 'Vider 1 gourde au maximum sur les 3 épreuves'], calc: s => { const e = s.spLost || 0; return e <= 1 ? 3 : (e <= 4 ? 2 : 1); },
               detail: s => 'Gourdes vidées : ' + (s.spLost || 0) },
  esquive:   bonusRule('qui flotte dans l\'arène'),
  moto:      bonusRule('posée sur la route'),
  endurance: bonusRule('au-dessus des obstacles'),
  volley:    bonusRule('qui tombe du ciel')
};
function starGoalsText(type) {
  const r = STAR_RULES[type];
  return r ? '★★ : ' + r.goals[0] + '  ·  ★★★ : ' + r.goals[1] : '';
}
function starsFor(type, s) {
  const r = STAR_RULES[type];
  if (!r) return 1;
  try { const n = Math.round(r.calc(s)); return Math.max(1, Math.min(3, n)); } catch (e) { return 1; }
}
function starDetailFor(type, s) {
  const r = STAR_RULES[type];
  if (!r) return '';
  try { return r.detail(s); } catch (e) { return ''; }
}
