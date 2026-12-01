# 🎨 Prompts d'images — les zones d'enquête

Ce fichier te donne, pour chaque zone, un prompt à coller dans ton générateur d'images (en anglais : ils comprennent mieux), avec les tailles exactes. **Les images sont facultatives** : sans fichier, le jeu dessine tout seul chaque zone (portail, école, maisons). Dès qu'un fichier existe dans `assets/lieux/`, il remplace le dessin.

## En 4 gestes

1. Colle le **BLOC STYLE** (ci-dessous) + le **prompt de la zone** dans le générateur. Demande un format **paysage 4:3** (par exemple 1024 × 768) pour un bâtiment, **3:1** (par exemple 1536 × 512) pour une bannière.
2. Récupère l'image telle quelle (png, jpg ou webp, peu importe sa taille).
3. Passe-la dans l'outil, qui la met **au format exact du jeu** (taille, fond transparent, gros pixels) :
   ```
   python3 outils/preparer-image.py mon-image.png tenebres             # bâtiment  -> assets/lieux/tenebres.png
   python3 outils/preparer-image.py mon-image.png tenebres banniere    # bannière  -> assets/lieux/tenebres-banniere.png
   ```
   (les identifiants de zone : `tenebres`, `ecole`, `amis`, `famille`). Pas d'ordinateur sous la main ? Envoie-moi l'image brute, je fais cette étape.
4. Mets le fichier sur GitHub (dossier `assets/lieux/`). Rien d'autre à toucher : le jeu le prend tout seul.

## Les tailles (ce que le jeu attend)

| Image | Fichier | Taille finale | Grille d'art | Fond |
|---|---|---|---|---|
| Bâtiment d'une zone (version **ouverte**) | `assets/lieux/<zone>.png` | **240 × 184 px** | 120 × 92 gros pixels (×2) | **transparent** |
| Bannière de la fiche de zone | `assets/lieux/<zone>-banniere.png` | **1040 × 312 px** (10:3) | 260 × 78 gros pixels (×4) | plein (pas de transparence) |

- **Une seule image par zone** : le jeu fabrique tout seul la version *fermée* (même image assombrie + chaînes + cadenas).
- Le bâtiment doit **remplir la largeur**, avoir sa **porte au centre en bas** (c'est là que le joueur se tient pour appuyer sur E) et reposer sur le **bas de l'image** (une petite ombre ovale dessous). **Rien au-dessus du toit** : le jeu pose lui-même le nom de la zone et le « ! » doré au-dessus.
- **Aucun texte ni lettre** dans l'image (pas de panneau lisible) : le jeu écrit les noms.
- La bannière est rognée par le haut et le bas sur petit écran : mets tout ce qui compte dans la **bande du milieu** (la moitié centrale de la hauteur).

## BLOC STYLE (à coller en tête de CHAQUE prompt de bâtiment)

```
Pixel art game sprite of a single building, front view with a slight top-down 3/4 angle, like a village house in Stardew Valley or a classic 16-bit RPG. The whole building is visible, centered, nothing cropped. Chunky, clearly visible pixels (low-resolution look, about a 120x92 pixel grid), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism. A 1-pixel dark outline (near-black warm brown #1e1612) around the whole building and every major shape. Light comes from the top-left: lighter pixels on the top-left edges, darker pixels on the bottom-right. Flat colors with 3 to 4 shades per material, limited palette of about 24 colors. A small flat dark oval ground shadow directly under the building. The building is wide (landscape, about 4:3), fills about 90% of the image width, its door is exactly at the horizontal center, and its base touches the bottom of the image. Background: one single flat solid color, pure magenta #FF00FF, nothing else (no ground, no grass, no sky, no clouds, no text, no letters, no signs, no people, no animals).
```

**Négatif** (si ton générateur a un champ « negative prompt », sinon ignore) :
`text, letters, watermark, signature, characters, people, animals, ground, grass, sky, clouds, cropped, blurry, anti-aliasing, gradient, realistic, 3d render, photo, border, frame, vignette`

> Si ton générateur sait faire un **fond transparent**, demande-le à la place du magenta. S'il met quand même du rose/violet sur les bords du dessin, change le fond en **vert pur #00FF00** : l'outil détecte tout seul la couleur du fond.

---

## 🌑 Zone des Ténèbres — `tenebres`

Le portail des private jokes : réservé aux initiés (Noah, Magir, M.M., Lawisse). Pierre violet sombre, tourbillon violet lumineux. Pas effrayant : mystérieux et un peu drôle.

```
[BLOC STYLE]
Subject: a dark gothic stone archway portal gate. Two thick stone pillars (dark purple-grey stone, visible stone courses), each topped with a glowing lilac sphere. A semicircular stone arch joins them, with a small glowing keystone gem at the top. Inside the arch, a swirling magic vortex made of concentric rings in violet and lilac, with a bright white-lilac center, reaching down to the ground. On each side of the portal, one twisted dead tree without leaves. A low layer of purple mist at the base and 4 or 5 tiny floating glowing sparks. Palette: stone #4b3f6e with lighter #6e5f96 and darker #2c2347, glow #b07cff, deep violet #52269c, near-black outline. Mood: mysterious, magical, slightly eerie but cute, not scary.
```

## 🏫 École — `ecole`

Profs et personnel : couloirs, CDI, local à provisions (s'ouvre avec toute la bande sauf Tristan). Brique rouge, toit rouge sombre.

```
[BLOC STYLE]
Subject: a symmetrical French high-school building. A taller central block with a triangular pediment on top containing a round white clock, and a flagpole on the roof with a small blue-white-red flag. Two lower brick wings on the left and right with a flat dark-red roof edge. Red-brown brick walls (#b4553a, with lighter and darker brick rows), dark red roof (#7a3a2a), cream stone trim. Two floors of tall white-framed windows with pale blue glass in the central block, one row of windows on each wing. In the center, a large double wooden door (brown) under a small red awning, with two or three stone steps in front. A plain blank cream plaque band under the pediment (NO readable text). Warm, slightly nostalgic, a bit funny.
```

## 🤝 Amis — `amis`

Les amis du groupe (s'ouvre quand toute la bande est réconciliée). Petite maison chaleureuse, couleurs turquoise, guirlande de fanions.

```
[BLOC STYLE]
Subject: a cozy small friends' clubhouse cottage. Teal two-slope roof (#2f6a78, with lighter and darker shingle rows), a small round attic window in the roof glowing warm yellow, cream-colored stone walls with a faint teal tint. A string of colorful pennant bunting (pink, yellow, light blue, purple, green flags) hanging along the eaves. Two windows with warm yellow light (#ffcf6b) and small flower boxes under them (pink, yellow and purple flowers); through the left window a red-orange couch is visible. A wooden door in the center with a tiny glowing window, and one small stone step. Friendly, lively, party mood.
```

## 🏡 Famille — `famille`

Parents, grands-parents, cousins de la bande (s'ouvre quand toute la bande est réconciliée). Chaumière chaude, cheminée qui fume, barrière blanche.

```
[BLOC STYLE]
Subject: a warm family cottage. Brown shingle two-slope roof (#8a4f2b, lighter and darker shingle rows), a red-brick chimney on the right of the roof with a few small puffs of light smoke, a round attic window glowing warm. Cream stone walls with warm lit windows (#ffb86b), a green houseplant visible through the right window. A wooden door in the center. On each side of the door a short white picket fence, flower beds at the foot of the walls (pink, yellow and purple flowers), and a small red mailbox on a wooden post at the right. Comfortable, warm, homey, a bit old-fashioned.
```

---

## 🖼️ Bannières de la fiche de zone (facultatif, 1040 × 312)

S'affichent en haut de la fiche quand on appuie sur E devant une zone. Même **BLOC STYLE**, avec ces deux changements : *« wide panoramic landscape banner, ratio 3:1 »* au lieu de « single building », et **fond plein** (une vraie scène, pas de magenta). Mets le sujet important au centre de la hauteur. Après génération : `python3 outils/preparer-image.py ... <zone> banniere`.

| Zone | Prompt (à ajouter après le bloc style adapté) |
|---|---|
| `tenebres` | `Subject: a wide night scene in the Zone of Darkness: deep purple-black sky, a big pale moon, silhouettes of dead twisted trees, low violet mist, in the center a small glowing violet stone portal. Mysterious, slightly funny.` |
| `ecole` | `Subject: a wide morning scene of a French school courtyard: red brick school wall with tall windows, a few lockers and a bench, a large round clock, long warm shadows. Nostalgic.` |
| `amis` | `Subject: a wide cozy living-room scene at a friends' hangout: a big couch with colorful cushions, a low table with snacks and board games, string lights and pennant bunting on the wall, warm evening light.` |
| `famille` | `Subject: a wide warm dining-room scene for a family gathering: a long table with plates and a big cake, framed photos on the wall, a window with a garden outside, warm golden light.` |

---

## ✅ Avant de me l'envoyer / de le publier

- Le bâtiment est **entier**, **centré**, **porte au milieu en bas**, rien au-dessus du toit ?
- **Aucune lettre** ni panneau lisible dans l'image ?
- Les pixels sont **gros et nets** (pas de flou) ? Pas grave si ton générateur n'est pas parfait : l'outil `preparer-image.py` réduit à la grille d'art du jeu, limite les couleurs et durcit les bords.
- L'outil affiche `✔ écrit : assets/lieux/<zone>.png (240 x 184 …)` : c'est bon.

## 🔜 Plus tard (pas besoin maintenant)

Quand les vraies **mini-quêtes de zone** existeront, il me faudra pour chacune des **décors intérieurs** et des **objets à fouiller**. Je te ferai alors les prompts au même format (tailles exactes, noms de fichiers), un lot par zone. Les deux « zones à inventer » du tableau n'ont encore aucun suspect : on les ajoutera quand tu les auras remplies.
