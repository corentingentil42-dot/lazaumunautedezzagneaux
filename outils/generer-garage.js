#!/usr/bin/env node
/* ==== outils/generer-garage.js — génère la banque de casse-têtes du « Garage de Papy » (Rush Hour 6×6) : js/minijeux/famille-garage.js ==== */
// Usage : node outils/generer-garage.js   -> affiche le tableau JS à coller entre les marqueurs BANQUE du fichier famille-garage.js.
// Chaque puzzle = chaîne de 36 caractères ('.' = vide, une lettre par voiture, 'A' = la voiture de Coco, horizontale, ligne 3 ; la sortie est à droite de la ligne 3)
// avec son nombre MINIMAL de coups (un coup = glisser une voiture d'autant de cases qu'on veut, calculé par recherche en largeur).
let graine = 20261222; const rnd = () => { graine = (graine * 1664525 + 1013904223) >>> 0; return graine / 4294967296; };
const N = 6;
function lire(s) {   // chaîne -> voitures [{id, h, len, r, c}]
  const v = {}; for (let i = 0; i < 36; i++) { const ch = s[i]; if (ch === '.') continue; (v[ch] = v[ch] || []).push(i); }
  return Object.keys(v).sort().map(id => { const cs = v[id]; const h = cs.length < 2 || cs[1] === cs[0] + 1; return { id, h, len: cs.length, r: Math.floor(cs[0] / 6), c: cs[0] % 6 }; });
}
function resoudre(cars) {   // BFS : nombre minimal de coups pour que A atteigne la colonne 4, ou -1
  const iA = cars.findIndex(c => c.id === 'A'), pos0 = cars.map(c => c.h ? c.c : c.r), cle = p => p.join(',');
  const grille = p => { const g = Array(36).fill(-1); cars.forEach((c, i) => { for (let k = 0; k < c.len; k++) g[c.h ? c.r * 6 + p[i] + k : (p[i] + k) * 6 + c.c] = i; }); return g; };
  const vus = new Set([cle(pos0)]); let niv = [pos0], d = 0;
  while (niv.length) {
    const sui = [];
    for (const p of niv) {
      if (p[iA] === 4) return d;
      const g = grille(p);
      cars.forEach((c, i) => {
        for (const sens of [-1, 1]) for (let k = 1; k < 6; k++) {
          const np = p[i] + sens * k; if (np < 0 || np + c.len > 6) break;
          const front = sens > 0 ? np + c.len - 1 : np, cell = c.h ? c.r * 6 + front : front * 6 + c.c;
          if (g[cell] !== -1 && g[cell] !== i) break;
          const q = p.slice(); q[i] = np; const kk = cle(q); if (vus.has(kk)) continue; vus.add(kk); sui.push(q);
        }
      });
    }
    niv = sui; d++; if (d > 60) return -1;
  }
  return -1;
}
function tirer() {
  const g = Array(36).fill('.'); const ids = 'BCDEFGHIJKLMNOP'; let nb = 0;
  const poser = (id, h, len, r, c) => { for (let k = 0; k < len; k++) { const i = h ? r * 6 + c + k : (r + k) * 6 + c; if (g[i] !== '.') return false; } for (let k = 0; k < len; k++) g[h ? r * 6 + c + k : (r + k) * 6 + c] = id; return true; };
  poser('A', true, 2, 2, Math.floor(rnd() * 3));
  const n = 7 + Math.floor(rnd() * 6);
  for (let essai = 0; essai < 80 && nb < n; essai++) {
    const h = rnd() < 0.5, len = rnd() < 0.7 ? 2 : 3, r = Math.floor(rnd() * (h ? 6 : 7 - len)), c = Math.floor(rnd() * (h ? 7 - len : 6));
    if (h && r === 2) continue;
    if (poser(ids[nb], h, len, r, c)) nb++;
  }
  return g.join('');
}
const bandes = { facile: [6, 9], moyen: [11, 15], dur: [17, 21] }, banque = { facile: [], moyen: [], dur: [] }, deja = new Set();
for (let i = 0; i < 400000 && Object.values(banque).some(b => b.length < 10); i++) {
  const s = tirer(); if (deja.has(s)) continue; deja.add(s);
  const cars = lire(s); if (cars.length < 6) continue;
  const m = resoudre(cars); if (m < 0) continue;
  for (const [nom, [a, b]] of Object.entries(bandes)) if (m >= a && m <= b && banque[nom].length < 10) banque[nom].push([s, m]);
}
console.log('const GA_BANQUE = ' + JSON.stringify(banque, null, 1).replace(/\n\s+/g, ' ').replace(/ \]\s*\}/, ' ] }') + ';');
