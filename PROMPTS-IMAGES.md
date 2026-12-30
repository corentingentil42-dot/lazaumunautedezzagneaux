# 🎨 Prompts d'images — tout le jeu

Ce fichier regroupe **tous les prompts** pour redonner un look cohérent à tes images, dans **le style du jeu** (pixel art chibi à gros pixels, contour sombre d'un pixel, aplats à 3-4 teintes, lumière en haut à gauche). Les prompts sont en anglais (les générateurs comprennent mieux) ; les explications sont en français.

> 📱 Sur téléphone, la **page « Prompts d'images »** (lien dans la conversation) donne chaque prompt déjà assemblé avec un bouton **Copier** : plus besoin de recoller les blocs à la main. Ce fichier est la version « source ».

## En 4 gestes

1. Choisis une image dans la liste. Copie son **prompt** (la ligne `[STYLE …]` en tête = le bloc de style de la section 1, à coller juste avant le texte).
2. Colle-le dans ton générateur d'images. Pour les **personnages**, donne-lui aussi l'image `assets/sprites/coco.png` comme **référence de style et de mise en page** : c'est le meilleur moyen d'avoir des feuilles de marche qui ressemblent à celles du jeu.
3. Récupère l'image **brute** (png/jpg/webp, peu importe la taille). Si ton générateur ne fait pas de fond transparent, laisse le fond uni : je m'occupe du détourage, du cadrage et de la taille.
4. Envoie-la-moi (ou mets-la dans le dossier indiqué sur GitHub). Pour les images « ✅ branchées », il suffit que le fichier existe : le jeu le prend tout seul.

## 0. Ce qui est déjà au bon style (rien à refaire) et ce qui ne se génère pas

| Quoi | Où | Verdict |
|---|---|---|
| 13 feuilles de marche des persos | `assets/sprites/*.png` | ✅ déjà dans le style (Naomi n'a **pas** de sprite : prompt en 2.1) |
| 4 grandes images de Coco (tuto) | `assets/tuto-coco/*.png` | ✅ déjà dans le style (prompts en 3 pour les refaire ou en ajouter) |
| Têtes du salon de coiffure (Lawisse, Noah, Magir) | `assets/minijeu-elais/tete-*.png` | ✅ déjà pixel art |
| 14 portraits de la bande | `assets/portraits/*.jpg` | 📷 vraies photos (voulu) : on ne les génère pas |
| Photos du quiz de Magir (q1 à q10), affiches du salon, portrait de Coco en icône | `assets/mini-jeu-magir/`, `assets/minijeu-elais/portrait*.png`, `assets/icones/` | 📷 vraies photos / mèmes : à garder tels quels (icône : prompt en 8 si tu veux la version pixel art) |
| Photos d'objets : cailloux de Léonie (pilotes F1), ballon de volley (marque visible), tenues de Lilie, bandit/piège/drapeau de Lawisse | `assets/mini-jeu-*/` | ⚠️ ce sont des photos ou des images « de banque » : elles détonnent à côté du pixel art. Prompts en 7 pour des versions pixel art **de même nom** |
| Décor du hub : maisons, fontaine, arbres, sol | dessiné par le code | 🎨 les maisons des 14 potes sont une même maison recolorée : prompts en 5 pour 14 maisons à thème |

## 1. Le style du jeu — les blocs à coller

Voilà comment le style du jeu se résume, d'après ce qu'on voit à l'écran : **pixel art chibi** (tête ≈ 40 % de la hauteur, grands yeux sombres brillants avec un point blanc, mains en moufles, baskets blanches), **gros pixels bien visibles**, **contour d'un pixel brun très foncé** `#1e1612`, **aplats à 3-4 teintes** par matière, **lumière en haut à gauche**, palette chaude et saturée (rose, bleu, brun), aucun dégradé, aucun flou.

### STYLE DE BASE

Le socle commun (les autres blocs le contiennent déjà : inutile de le coller en plus).

```
Chunky pixel art in the style of a modern indie 16-bit RPG (think Stardew Valley or Pokémon FireRed), cute and cheerful. Clearly visible square pixels (low-resolution look), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism, NO 3D render, NO painterly brush strokes. A 1-pixel near-black warm-brown outline (#1e1612) around every shape. Flat colors with 3 to 4 shades per material, light coming from the top-left (highlight pixels on the top-left edges, darker pixels on the bottom-right), a limited warm saturated palette of about 24 to 32 colors, tiny white specular highlight pixels on shiny things.
```

### STYLE PERSO

À coller en tête de chaque prompt de personnage.

```
Chunky pixel art in the style of a modern indie 16-bit RPG (think Stardew Valley or Pokémon FireRed), cute and cheerful. Clearly visible square pixels (low-resolution look), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism, NO 3D render, NO painterly brush strokes. A 1-pixel near-black warm-brown outline (#1e1612) around every shape. Flat colors with 3 to 4 shades per material, light coming from the top-left (highlight pixels on the top-left edges, darker pixels on the bottom-right), a limited warm saturated palette of about 24 to 32 colors, tiny white specular highlight pixels on shiny things. Cute chibi proportions: the head is about 40% of the character's total height, big glossy dark eyes with one white highlight pixel, tiny simple nose and mouth, short stubby arms and legs, hands drawn as simple rounded mitts, white sneakers with light blue-grey shading. The whole character is about 50 pixels tall on the art grid. Light warm peach skin.
```

### FEUILLE 4x5

La mise en page des feuilles de marche (4 lignes × 5 colonnes), à coller après STYLE PERSO.

```
Sprite sheet layout: exactly 4 rows x 5 columns of equal-size cells, no grid lines, no labels, no text, no numbers. Row 1: the character facing the camera (front view, walking down). Row 2: facing LEFT (side view). Row 3: facing RIGHT (side view). Row 4: back view (walking away, facing up). Each row is a 5-frame looping walk cycle (frame 1 standing, frame 2 left foot forward, frame 3 passing/standing, frame 4 right foot forward, frame 5 passing/standing) with a small arm swing. The SAME character, SAME size, SAME proportions and SAME colors in all 20 cells, feet on the same baseline in every cell, a little empty margin around the character, no overlap between cells, nothing cropped. Background: fully transparent (or, if impossible, one flat pure green #00FF00 with no shadow and no ground).
```

### STYLE BUSTE

Les grandes images de Coco (buste type visual novel).

```
Chunky pixel art in the style of a modern indie 16-bit RPG (think Stardew Valley or Pokémon FireRed), cute and cheerful. Clearly visible square pixels (low-resolution look), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism, NO 3D render, NO painterly brush strokes. A 1-pixel near-black warm-brown outline (#1e1612) around every shape. Flat colors with 3 to 4 shades per material, light coming from the top-left (highlight pixels on the top-left edges, darker pixels on the bottom-right), a limited warm saturated palette of about 24 to 32 colors, tiny white specular highlight pixels on shiny things. A big expressive character bust (head, shoulders and one hand), like a visual-novel dialogue portrait, centered in a square image, large chunky pixels (about a 62x62 pixel art grid), big glossy dark eyes with white highlights. Background: fully transparent (or one flat pure magenta #FF00FF, nothing else).
```

### STYLE BATIMENT

Les bâtiments des 4 zones d'enquête (240 × 184 px).

```
Pixel art game sprite of a single building, front view with a slight top-down 3/4 angle, like a village house in Stardew Valley or a classic 16-bit RPG. The whole building is visible, centered, nothing cropped. Chunky, clearly visible pixels (low-resolution look, about a 120x92 pixel grid), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism. A 1-pixel dark outline (near-black warm brown #1e1612) around the whole building and every major shape. Light comes from the top-left: lighter pixels on the top-left edges, darker pixels on the bottom-right. Flat colors with 3 to 4 shades per material, limited palette of about 24 colors. A small flat dark oval ground shadow directly under the building. The building is wide (landscape, about 4:3), fills about 90% of the image width, its door is exactly at the horizontal center, and its base touches the bottom of the image. Background: one single flat solid color, pure magenta #FF00FF, nothing else (no ground, no grass, no sky, no clouds, no text, no letters, no signs, no people, no animals).
```

### STYLE BANNIERE

Les bannières des fiches de zone (1040 × 312 px, plein cadre, sans transparence).

```
Wide panoramic pixel art landscape banner, ratio 3:1. Chunky pixel art in the style of a modern indie 16-bit RPG (think Stardew Valley or Pokémon FireRed), cute and cheerful. Clearly visible square pixels (low-resolution look), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism, NO 3D render, NO painterly brush strokes. A 1-pixel near-black warm-brown outline around the main shapes. Flat colors, light from the top-left, limited palette of about 28 colors. A full scene with a solid background (no transparency, no magenta). Put everything important in the horizontal middle band (the top and bottom quarters may be cropped). No text, no letters, no people.
```

### STYLE MAISON

Les maisons des potes (152 × 140 px).

```
Pixel art game sprite of a single small house, front view with a slight top-down 3/4 angle, like a village house in Stardew Valley or a classic 16-bit RPG. The whole house is visible, centered, nothing cropped, nearly as tall as it is wide (about 16:15), only a little roof overhang. Chunky, clearly visible pixels (low-resolution look, about a 76x70 pixel grid), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism. A 1-pixel near-black warm-brown outline (#1e1612) around the whole house and every major shape. Light comes from the top-left: lighter pixels on the top-left edges, darker pixels on the bottom-right. Flat colors with 3 to 4 shades per material, limited palette of about 24 colors. A small flat dark oval ground shadow directly under the house. The door is exactly at the horizontal center and the base touches the bottom of the image. Cozy, funny and a bit cartoonish, instantly readable at small size. Background: one single flat solid color, pure magenta #FF00FF, nothing else (no ground, no grass, no sky, no text, no readable letters, no people).
```

### STYLE OBJET

Les objets des mini-jeux et les petits sprites.

```
Chunky pixel art in the style of a modern indie 16-bit RPG (think Stardew Valley or Pokémon FireRed), cute and cheerful. Clearly visible square pixels (low-resolution look), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism, NO 3D render, NO painterly brush strokes. A 1-pixel near-black warm-brown outline (#1e1612) around every shape. Flat colors with 3 to 4 shades per material, light coming from the top-left (highlight pixels on the top-left edges, darker pixels on the bottom-right), a limited warm saturated palette of about 24 to 32 colors, tiny white specular highlight pixels on shiny things. A single game prop sprite, centered, the whole object visible and nothing cropped, thick readable shapes that stay recognizable when displayed small (about 64 pixels). No text, no letters, no logos, no brand names. Background: fully transparent (or one flat pure magenta #FF00FF, no ground, no shadow).
```

**Négatif** (si ton générateur a un champ « negative prompt », sinon ignore) :

`text, letters, watermark, signature, logo, brand name, anti-aliasing, gradient, blur, realistic, photo, 3d render, painting, vignette, border, frame, background scenery, ground, cast shadow`

> Fond transparent impossible ? Demande un fond uni **magenta #FF00FF** (ou vert pur #00FF00 si du rose apparaît sur les bords du dessin). Je détoure.

---

## 2. Personnages — feuilles de marche 4 × 5

**Format** : une seule image par perso, `assets/sprites/<id>.png`, **4 lignes × 5 colonnes** (face, gauche, droite, dos ; 5 images de marche par ligne), personnage identique dans les 20 cases. Taille libre : carré 1024 × 1024 ou portrait 1024 × 1536 marchent très bien (le jeu recadre case par case tout seul). **Donne `coco.png` en image de référence** pour le style.

### 2.1 Naomi — sprite manquant

`assets/sprites/naomi.png · feuille 4×5 · carré 1024² ou portrait 1024×1536` · ✅ branché tout de suite (aujourd'hui Naomi n'a pas de sprite)

> Seul perso qui n'a pas de sprite. Remplace la partie entre crochets par son vrai look (cheveux, tenue) : je n'invente pas son apparence.

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Naomi, a girl, the musician of the group (she studies at the conservatoire). [REMPLACE CETTE PARTIE par sa vraie apparence : couleur et longueur des cheveux, lunettes ou non, haut, bas, chaussures, accessoires.] Optional music detail: a small violin case worn on her back (clearly visible on the side and back views). White sneakers. Calm, focused look.
```

### 2.2 Les 13 sprites existants (facultatif : pour les refaire ou les changer de tenue)

Les descriptions ci-dessous sont lues sur tes sprites actuels : si tu les passes telles quelles, tu retrouves le même perso. Change une ligne pour changer de tenue.

#### Coco

`assets/sprites/coco.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights. Blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints). Bright pink t-shirt with a tiny black triangular logo on the chest. Black athletic shorts. Black wristbands on both wrists. White-and-grey sneakers. Energetic, cheerful look.
```

#### Noah

`assets/sprites/noah.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Noah, a boy. Messy medium-brown hair with a fringe over the forehead. Round dark-brown tinted glasses. Cornflower-blue hoodie and matching blue sweatpants, black over-ear headphones hanging around his neck, a black backpack (visible on the side and back views). White sneakers. Chill look.
```

#### Magir (fichier noe)

`assets/sprites/noe.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Magir, a boy. Big voluminous curly auburn / reddish-brown hair. Black rectangular glasses. Plain black t-shirt, light-grey (almost white) shorts. Black-and-white sneakers. Slightly goofy look.
```

#### M.M.

`assets/sprites/mm.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: M.M., a younger-looking, slightly smaller boy. Messy brown hair. Dark charcoal t-shirt, black backpack straps on the shoulders with small red-brown accents, black shorts, a dark wristband. White sneakers. Alert expression.
```

#### Lawisse

`assets/sprites/lawisse.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Lawisse, a boy. Dark-brown medium-length hair swept to the side. Black polo-style t-shirt with a small button collar, black trousers, a grey wristband on the left wrist. White sneakers. Serious, tidy look.
```

#### Callipyge

`assets/sprites/callipyge.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Callipyge, a girl. Long wavy-curly light-brown hair worn loose. Black crop top with a small white dot pattern, mid-blue jeans, white chunky sneakers, thin light bracelets. Sporty and confident.
```

#### Perline (fichier berline)

`assets/sprites/berline.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Perline, a girl. Very long straight honey-blonde hair parted in the middle. Plain white t-shirt, black trousers, white sneakers, a thin bracelet. Theatrical, friendly look.
```

#### Elaïs

`assets/sprites/elais.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Elaïs, a girl. Shoulder-length wavy chestnut-brown hair with a thick fringe (bangs) across the forehead, small gold hoop earrings. Red sleeveless tank top, black shorts, a black wristband. White-and-lilac sneakers.
```

#### Camille

`assets/sprites/camille.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Camille, a girl. Dark-brown hair slicked back into a high ponytail, small silver earrings. Loose taupe-brown t-shirt, black shorts, a bracelet on the left wrist. White sneakers.
```

#### Emma

`assets/sprites/emma.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Emma, a girl. Very long straight dark-brown hair with a center parting, round black glasses. White cropped t-shirt with a thin gold necklace, wide-leg light-blue jeans, small gold bracelets, white sneakers. Smart, a bit sarcastic look.
```

#### Lilie

`assets/sprites/lilie.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Lilie, a girl. Long wavy dark-brown hair worn loose. Beige short-sleeved button-up blouse, dark-blue jeans, a wristband, white sneakers. Stylish look.
```

#### Tristan

`assets/sprites/tristan.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Tristan, a younger-looking, slightly smaller boy. Short tousled brown hair. Black t-shirt, black backpack straps, grey-blue trousers, white sneakers.
```

#### Saint-Pierre (fichier sinclair)

`assets/sprites/sinclair.png · feuille 4×5` · ✅ branché tout de suite

```
[STYLE PERSO] [FEUILLE 4x5]
Character: Saint-Pierre, a boy with a stockier build. Very short buzz-cut brown hair. Light-blue t-shirt with a tiny logo, light-blue denim shorts, black wristbands on both wrists, blue-and-white sneakers. A cool, slightly smug look.
```

---

## 3. Coco — les grandes images du tuto

Image carrée (**1254 × 1254** aujourd'hui ; génère en 1024 × 1024, je mets à l'échelle), **buste de Coco**, **fond transparent**, `assets/tuto-coco/<nom>.png`. Elles s'affichent en grand pendant les dialogues de Coco. Ajoute `assets/tuto-coco/hello.png` comme image de référence.

### 3.1 Coco — Dire bonjour

`assets/tuto-coco/hello.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: waving hello with his right hand raised on the left side of the image, open palm, fingers spread. Big friendly open-mouth smile showing a little pink tongue, eyebrows relaxed. No effects around him.
```

### 3.2 Coco — Expliquer

`assets/tuto-coco/explain.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: index finger of his right hand raised next to his head as if explaining something ('listen up!'), one eyebrow slightly raised, confident smile with a small open mouth. No effects around him.
```

### 3.3 Coco — Déterminé

`assets/tuto-coco/determined.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: right fist clenched in front of his chest, determined angled eyebrows, a confident gritted-teeth grin. Around him: yellow-orange 'impact burst' lines with a thin red-orange outline (comic action lines) and a few 4-point white-yellow sparkles.
```

### 3.4 Coco — Content

`assets/tuto-coco/happy.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: thumbs-up with his right hand toward the viewer, eyes closed in joy (happy upside-down U shapes), a huge open-mouth smile, small pink blush marks on the cheeks, other fist raised a little. Around him: yellow-orange burst lines with a thin red-orange outline and a few 4-point sparkles.
```

### Bonus : 4 expressions de plus (pas encore utilisées dans les dialogues)

Le jeu sait déjà charger n'importe quelle expression par son nom (`expr: 'surprised'` dans une réplique) : si tu en génères, dis-moi dans quelles scènes les placer.

#### Coco — Surpris (bonus)

`assets/tuto-coco/surprised.png · carré 1:1` · ✅ chargeable dès que le fichier existe (rien ne l'utilise encore)

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: both hands raised near his face, eyes wide open with small pupils, mouth in a round 'O', eyebrows raised very high, one tiny cyan sweat drop beside the head, a few short 'shock' lines around the head.
```

#### Coco — Réfléchit (bonus)

`assets/tuto-coco/thinking.png · carré 1:1` · ✅ chargeable dès que le fichier existe (rien ne l'utilise encore)

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: one hand under his chin, eyes looking up and to the side, one eyebrow raised, mouth slightly to the side. A small cloud of three dots 'thinking' bubble floating next to the head (dots only, no letters).
```

#### Coco — Inquiet (bonus)

`assets/tuto-coco/worried.png · carré 1:1` · ✅ chargeable dès que le fichier existe (rien ne l'utilise encore)

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: both hands up in front of him, palms out, eyebrows tilted up in the middle, a wobbly little mouth, one big cyan sweat drop on the side of the head. Slightly bluish tint on the cheeks.
```

#### Coco — Mort de rire (bonus)

`assets/tuto-coco/laughing.png · carré 1:1` · ✅ chargeable dès que le fichier existe (rien ne l'utilise encore)

```
[STYLE BUSTE]
Character: Coco, a boy. Big voluminous messy spiky chestnut-brown hair with lighter highlights, blue mirrored sport goggles pushed up on top of his head (bright blue lenses with cyan glints), bright pink t-shirt with a tiny black triangular logo on the chest, a black wristband, big glossy dark eyes. Looking straight at the viewer. Pose: head slightly tilted back, eyes squeezed shut, a huge wide-open laughing mouth, a hand on his belly, two small tears of joy, a few little yellow burst lines.
```

---

## 4. Zones d'enquête — bâtiments (240 × 184) et bannières (1040 × 312)

Rien ne change par rapport à avant : **une image par zone** ; le jeu fabrique tout seul la version *fermée* (même image assombrie + chaînes + cadenas). Le bâtiment doit **remplir la largeur**, avoir sa **porte au centre en bas** et reposer sur le bas de l'image ; **rien au-dessus du toit**, **aucun texte**. Génère en **paysage 4:3** (1024 × 768) pour un bâtiment, **3:1** (1536 × 512) pour une bannière, puis :

```
python3 outils/preparer-image.py mon-image.png tenebres             # bâtiment -> assets/lieux/tenebres.png
python3 outils/preparer-image.py mon-image.png tenebres banniere    # bannière  -> assets/lieux/tenebres-banniere.png
```
(identifiants : `tenebres`, `ecole`, `amis`, `famille` ; pas d'ordinateur : envoie-moi l'image brute.)

### Zone des Ténèbres

Le portail des private jokes : réservé aux initiés (Noah, Magir, M.M., Lawisse). Pierre violet sombre, tourbillon violet lumineux. Pas effrayant : mystérieux et un peu drôle.

#### Bâtiment — Zone des Ténèbres

`assets/lieux/tenebres.png · 240 × 184 (génère 4:3)` · ✅ branché tout de suite

```
[STYLE BATIMENT]
Subject: a dark gothic stone archway portal gate. Two thick stone pillars (dark purple-grey stone, visible stone courses), each topped with a glowing lilac sphere. A semicircular stone arch joins them, with a small glowing keystone gem at the top. Inside the arch, a swirling magic vortex made of concentric rings in violet and lilac, with a bright white-lilac center, reaching down to the ground. On each side of the portal, one twisted dead tree without leaves. A low layer of purple mist at the base and 4 or 5 tiny floating glowing sparks. Palette: stone #4b3f6e with lighter #6e5f96 and darker #2c2347, glow #b07cff, deep violet #52269c, near-black outline. Mood: mysterious, magical, slightly eerie but cute, not scary.
```

#### Bannière — Zone des Ténèbres

`assets/lieux/tenebres-banniere.png · 1040 × 312 (génère 3:1)` · ✅ branché tout de suite

```
[STYLE BANNIERE]
Subject: a wide night scene in the Zone of Darkness: deep purple-black sky, a big pale moon, silhouettes of dead twisted trees, low violet mist, in the center a small glowing violet stone portal. Mysterious, slightly funny.
```

### École

Profs et personnel : couloirs, CDI, local à provisions (s'ouvre avec toute la bande sauf Tristan). Brique rouge, toit rouge sombre.

#### Bâtiment — École

`assets/lieux/ecole.png · 240 × 184 (génère 4:3)` · ✅ branché tout de suite

```
[STYLE BATIMENT]
Subject: a symmetrical French high-school building. A taller central block with a triangular pediment on top containing a round white clock, and a flagpole on the roof with a small blue-white-red flag. Two lower brick wings on the left and right with a flat dark-red roof edge. Red-brown brick walls (#b4553a, with lighter and darker brick rows), dark red roof (#7a3a2a), cream stone trim. Two floors of tall white-framed windows with pale blue glass in the central block, one row of windows on each wing. In the center, a large double wooden door (brown) under a small red awning, with two or three stone steps in front. A plain blank cream plaque band under the pediment (NO readable text). Warm, slightly nostalgic, a bit funny.
```

#### Bannière — École

`assets/lieux/ecole-banniere.png · 1040 × 312 (génère 3:1)` · ✅ branché tout de suite

```
[STYLE BANNIERE]
Subject: a wide morning scene of a French school courtyard: red brick school wall with tall windows, a few lockers and a bench, a large round clock, long warm shadows. Nostalgic.
```

### Amis

Les amis du groupe (s'ouvre quand toute la bande est réconciliée). Petite maison chaleureuse, couleurs turquoise, guirlande de fanions.

#### Bâtiment — Amis

`assets/lieux/amis.png · 240 × 184 (génère 4:3)` · ✅ branché tout de suite

```
[STYLE BATIMENT]
Subject: a cozy small friends' clubhouse cottage. Teal two-slope roof (#2f6a78, with lighter and darker shingle rows), a small round attic window in the roof glowing warm yellow, cream-colored stone walls with a faint teal tint. A string of colorful pennant bunting (pink, yellow, light blue, purple, green flags) hanging along the eaves. Two windows with warm yellow light (#ffcf6b) and small flower boxes under them (pink, yellow and purple flowers); through the left window a red-orange couch is visible. A wooden door in the center with a tiny glowing window, and one small stone step. Friendly, lively, party mood.
```

#### Bannière — Amis

`assets/lieux/amis-banniere.png · 1040 × 312 (génère 3:1)` · ✅ branché tout de suite

```
[STYLE BANNIERE]
Subject: a wide cozy living-room scene at a friends' hangout: a big couch with colorful cushions, a low table with snacks and board games, string lights and pennant bunting on the wall, warm evening light.
```

### Famille

Parents, grands-parents, cousins de la bande (s'ouvre quand toute la bande est réconciliée). Chaumière chaude, cheminée qui fume, barrière blanche.

#### Bâtiment — Famille

`assets/lieux/famille.png · 240 × 184 (génère 4:3)` · ✅ branché tout de suite

```
[STYLE BATIMENT]
Subject: a warm family cottage. Brown shingle two-slope roof (#8a4f2b, lighter and darker shingle rows), a red-brick chimney on the right of the roof with a few small puffs of light smoke, a round attic window glowing warm. Cream stone walls with warm lit windows (#ffb86b), a green houseplant visible through the right window. A wooden door in the center. On each side of the door a short white picket fence, flower beds at the foot of the walls (pink, yellow and purple flowers), and a small red mailbox on a wooden post at the right. Comfortable, warm, homey, a bit old-fashioned.
```

#### Bannière — Famille

`assets/lieux/famille-banniere.png · 1040 × 312 (génère 3:1)` · ✅ branché tout de suite

```
[STYLE BANNIERE]
Subject: a wide warm dining-room scene for a family gathering: a long table with plates and a big cake, framed photos on the wall, a window with a garden outside, warm golden light.
```

---

## 5. Maisons des 14 potes (à thème)

Aujourd'hui toutes les maisons sont **la même maison recolorée** (dessinée par le code, 76 × 70 « pixels d'art » ×2 = **152 × 140 px** dans le jeu). Ces 14 prompts donnent à chacun une maison qui lui ressemble (le thème vient du nom de sa zone). **Une seule image par pote** : je fabrique la version *fermée* (volets clos + cadenas) comme pour les zones. Génère en **carré 1024 × 1024** (porte au centre en bas, base touchant le bas de l'image), je recadre. Fichier visé : `assets/maisons/<id>.png`.

> 🔜 Pas encore branché : dès que tu m'envoies une ou plusieurs images, je les mets (chaque maison sans image garde le dessin actuel).

### Coco — Le Circuit

`assets/maisons/coco.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a small racing garage house. Dark-red tiled roof, a wide garage door half open showing a blue bicycle inside, a black-and-white checkered flag on a short pole at the roof corner, a miniature winners' podium (three blocks 1-2-3, no numbers) next to the door, a stack of three tires on the left.
```

### Lawisse — La Pyramide d'Or

`assets/maisons/lawisse.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a small golden pyramid-shaped house made of sandstone bricks with a glowing gold tip, a dark doorway in the center, a pile of gold coins on each side of the door, a tiny blue-and-white pennant on top, and a small palm tree at one corner.
```

### M.M. — Le Volley Dôme

`assets/maisons/mm.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a round white-and-orange dome hall like a tiny arena, with an arched door, a big volleyball painted on the front wall, a short volleyball net with two posts on the left, orange trim and a small flag on top.
```

### Callipyge — La Piste Infinie

`assets/maisons/callipyge.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a small stadium-entrance house with a pink roof, a curved red running-track lane looping in front of it like an infinity sign, a finish-line arch with a checkered strip over the door, and a pair of running shoes hanging from the door handle.
```

### Perline — Le Théâtre des Mots

`assets/maisons/berline.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a small old theatre with a purple roof and gold trim, red velvet curtains drawn open in the doorway, a big smiling comedy-mask emblem above the door, two lamp posts with warm lights, and little speech-bubble shaped pennants (empty bubbles, no letters).
```

### Elaïs — Le Salon de Coiffure

`assets/maisons/elais.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a cozy hair salon with a warm brown roof, a big shop window showing a mirror and a salon chair, a red-white-blue barber pole beside the door, a big scissors-shaped hanging sign (no text), and two small plant pots.
```

### Camille — La Cuisine Maudite

`assets/maisons/camille.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a quirky cottage kitchen with a yellow roof, a tall chimney puffing greenish smoke, windows with a slightly eerie green glow and lemons and oranges on the sill, and a red prohibition sign (red circle with a diagonal bar) over a lemon painted on the door (no text). Cursed but cute.
```

### Emma — La Grande Bibliothèque

`assets/maisons/emma.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a grand little library with a purple-slate roof, two stone columns and a triangular pediment, tall arched windows showing full bookshelves, a stack of books and an owl statue on the steps, and a tiny round-glasses emblem above the door.
```

### Lilie — Le Défilé Éclair

`assets/maisons/lilie.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a fashion boutique with a pink-and-white striped awning, a glass door, two mannequins in the window wearing colorful outfits, a short red-carpet runway leading to the door, and a camera-flash starburst sparkle on the roof (no text).
```

### Magir — Le Studio Meme

`assets/maisons/noe.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a quirky TV and meme studio with a green roof, a big laughing-face sign on the roof, a large window glowing like a screen with a funny laughing face, a ring light and a camera on a tripod near the door, and a round red 'on air' light bulb above the door (no letters).
```

### Tristan — L'Autoroute Folle

`assets/maisons/tristan.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a motorbike garage with highway vibes: a red roof, a roll-up door open showing a red motorbike inside, a small round road sign with a speed arrow (no numbers, no text), black tire marks on the ground in front, two traffic cones, a small flame decal on the wall.
```

### Noah — Le Terrain Maudit

`assets/maisons/noah.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a small wooden football clubhouse with a green roof, a football goal with a net beside it, a football with a faint dark-purple aura and a crack in the ground beneath it, a corner flag, and one tiny cute purple ghost wisp (cursed but funny, not scary).
```

### Naomi — Le Conservatoire

`assets/maisons/naomi.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a small conservatoire music hall with a warm tan roof, two columns, a round window shaped like a treble clef, a grand piano visible through the front window, a giant violin leaning against the wall and a few small floating music notes.
```

### Saint-Pierre — Le Bar Mondain

`assets/maisons/sinclair.png · 152 × 140 (génère 1024²)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE MAISON]
Subject: a classy small bar with a black roof with gold trim, a dark glass door, a glowing neon-pink cocktail-glass sign (no letters), a velvet rope between two brass posts at the entrance, a wisp of smoke rising from the chimney, and two tiny round tables with candles.
```

---

## 6. Mini-jeu « La Descente des Ténèbres » — sprites (facultatif)

Tout est **déjà dessiné par le code** (ça marche tel quel). Ces sprites sont là si tu veux un rendu plus riche : la Voix en boss (acte III) surtout. **Palette du jeu** : noir-violet `#0b0519` / `#1b1534`, indigo `#2b2050` / `#4a3a86`, lilas `#b07cff` / `#e4d4ff`, jaune lanterne `#ffd76b`, bleu lune `#bfe9ff`.

> 🔜 Pas encore branchés : dis-moi lesquels tu as générés, je les intègre (repli sur le dessin actuel si l'image manque).

### La Voix des Ténèbres (le boss)

`assets/mini-jeu-tenebres/voix.png · 1024 × 1024 · fond transparent` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE OBJET]
Subject: the 'Voice of Darkness', a tall hooded phantom boss seen from the front, floating. A huge dark cloak (near-black violet #0b0519 with deep indigo #150a2c folds) that widens toward the bottom with a jagged, ragged hem fading into wisps of violet mist, with a purple rim glow (#5a37b8) along the outside of the cloak. The hood is a pure black void (#020108) with two glowing oval eyes (pale lilac-white #e4d4ff, tiny dark pupils) and a thin jagged zigzag mouth with the same pale glow. Two ghostly floating hands at the sides, a little away from the body, palms up, softly glowing lilac. Cute-creepy rather than scary: he is a theatrical boss who loves making deals. Centered, nothing cropped, about 80% of the image height.
```

### La Voix en colère (variante)

`assets/mini-jeu-tenebres/voix-colere.png · 1024 × 1024 · fond transparent` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE OBJET]
Subject: the same hooded phantom boss 'Voice of Darkness' as before, but ANGRY: same shape, the cloak's rim glow is magenta-crimson (#a8305f), the eyes and the zigzag mouth glow hot pink-red (#ff5a78), the eyes are narrowed, the floating hands are raised up toward the top as if about to cast a spell. Keep exactly the same size, pose and proportions so the two images can be swapped in the game.
```

### Les Ombres (calme + en chasse)

`assets/mini-jeu-tenebres/ombre.png · 1024 × 512 · fond transparent · 2 images côte à côte` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE OBJET]
Subject: a small shadow creature called an 'Ombre', shown twice side by side (same creature, same size). A rounded blob-ghost made of black-violet shadow (#1b1534 with #3a2e68 highlights), a ragged wavy bottom edge that melts into wisps, two big round glowing eyes. LEFT: calm version, eyes pure white. RIGHT: hunting version, the eyes glowing red (#ff4a4a), slightly angry eyebrows, body leaning forward. Cute-creepy, not scary.
```

### Chauve-souris (2 positions d'ailes)

`assets/mini-jeu-tenebres/chauve-souris.png · 1024 × 512 · fond transparent · 2 images côte à côte` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE OBJET]
Subject: a small dark-violet bat (#2b2050 body, #4a3a86 highlights) seen from the front, shown twice side by side: LEFT with the wings raised up, RIGHT with the wings lowered. Two big pale-lilac eyes, two tiny fangs, scalloped wing edges. Same size in both frames.
```

### Luciole (2 images)

`assets/mini-jeu-tenebres/luciole.png · 512 × 256 · fond transparent · 2 images côte à côte` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE OBJET]
Subject: a firefly shown twice side by side as an animation (two frames). A tiny glowing pale-yellow orb (#fff6c8 core, #ffe27a ring) with two very small see-through wings and a small glow built from concentric pixel rings (no smooth gradient). Frame 1: wings up, 4 little sparkle pixels around it. Frame 2: wings down, 2 sparkle pixels.
```

### Éclat de lune (le bouclier)

`assets/mini-jeu-tenebres/eclat-lune.png · 512 × 512 · fond transparent` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE OBJET]
Subject: a floating moon shard: a crescent-moon-shaped crystal glowing pale cyan (#bfe9ff with white core), a few sparkles around it, and a thin round shield bubble ring (light cyan, pixel dotted outline) around the whole thing.
```

### La lanterne (icône de vie)

`assets/mini-jeu-tenebres/lanterne.png · 256 × 256 · fond transparent` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

```
[STYLE OBJET]
Subject: a small old hand lantern with a black iron frame, a warm yellow-orange flame inside (#ffd76b / #ff8a5a) behind glass, a small ring handle on top, a tiny glow halo built from pixel rings. Front view.
```

---

## 7. Objets des mini-jeux — versions pixel art (nom de fichier identique)

Même nom de fichier = tu remplaces le fichier (ou tu me l'envoies) et le jeu le prend tout seul. Fond **transparent** (ou magenta). Aucun texte, aucune marque.

### 7.1 Léonie / Callipyge — les obstacles

> Aujourd'hui ces 4 fichiers sont des PHOTOS (pilotes de F1, lunettes). Le jeu les étire sur l'empreinte de collision, pieds au sol : garde exactement le ratio indiqué et colle l'objet au BAS de l'image. Si tu préfères garder les photos, ne remplace rien : ces prompts donnent la version « caillou » pixel art (c'était le sens des noms de fichiers : caillou pointu, gros bloc, amas, deux cailloux).

#### Caillou pointu

`assets/mini-jeu-leonie/spike.png · ratio 0,72:1 (ex. 720 × 1000)` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: one tall pointed rock spike, grey-brown stone (#8a8378 with #aaa396 highlights and #5a544a shadows), a few cracks, sharp tip, flat base sitting at the very bottom edge of the image.
```

#### Gros bloc rond

`assets/mini-jeu-leonie/boulder.png · ratio 1,25:1 (ex. 1000 × 800)` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: one big round boulder, grey-brown stone, a few cracks and tiny moss tufts, flat bottom touching the bottom edge of the image.
```

#### Amas de 3 pierres

`assets/mini-jeu-leonie/cluster.png · ratio 2,6:1 (ex. 1040 × 400)` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a low wide row of three small rocks of slightly different sizes touching each other, grey-brown stone, sitting on the bottom edge of the image.
```

#### Deux cailloux collés

`assets/mini-jeu-leonie/double.png · ratio 1,8:1 (ex. 1000 × 560)` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: two medium rocks stuck side by side forming one wide obstacle, one slightly taller than the other, grey-brown stone, sitting on the bottom edge of the image.
```

### 7.2 Lawisse — le Trésor Maudit

#### Bandit

`assets/mini-jeu-lawisse/bandit.png · carré 1:1 (ex. 1024 × 1024)` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a bandit head seen from the front: a wide black cowboy hat, a black mask over the eyes and a black bandana over the nose and mouth, only the eyes visible (sly white eyes). Dark grey and black with white highlights. Comic and funny.
```

#### Piège

`assets/mini-jeu-lawisse/piege.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: the classic cartoon pile of brown poop, three stacked swirls with a curly tip, shiny highlight pixels, two small wavy stink lines above it. Funny, the 'trap' of the treasure game.
```

#### Drapeau

`assets/mini-jeu-lawisse/drapeau.png · carré 1:1 (le drapeau remplit la largeur)` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a small flag on a short wooden pole, waving slightly: a white flag with two horizontal blue stripes and a blue six-pointed star in the middle. Pixel-art cloth folds with 3 shades. Flag fills most of the width.
```

### 7.3 M.M. — le volley

#### Ballon de volley

`assets/mini-jeu-maxime-michel/ballon.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a volleyball with yellow and blue panels (bright yellow #ffd23a, royal blue #2a56c6), white seam lines, a small white highlight. No letters, no brand text.
```

#### Filet de volley

`assets/mini-jeu-maxime-michel/filet.png · ratio 2,6:1 (ex. 1560 × 600)` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a volleyball net seen from the front: two thin vertical posts at the far left and far right, a white tape band across the top, a dark mesh grid with small diamond holes between the posts. Wide and flat, no ground.
```

### 7.4 Lilie — le défilé (12 pièces)

> Les tenues sont posées sur un mannequin invisible, de face, **carré 1:1**, fond transparent. Garde les noms des pièces (ils sont dans le jeu) ; les points ne changent pas.

#### Kimono doré

`assets/mini-jeu-Lily/haut-1.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a golden kimono jacket with wide sleeves, a dark sash belt, gold dragon-like embroidery pattern, gold highlights (#ffd23a, #d9a21b, #8a5a0c). Front view, laid flat or on an invisible mannequin.
```

#### T-shirt 6-7

`assets/mini-jeu-Lily/haut-2.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a black t-shirt with a big cartoon blue number six and seven on the chest, each number with little cartoon arms and shoes like funny characters (numbers only, no other text). Front view.
```

#### Top à pois

`assets/mini-jeu-Lily/haut-3.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a black sleeveless crop top covered in small white polka dots, small side ties. Front view.
```

#### Pantalon de survêtement

`assets/mini-jeu-Lily/bas-1.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: light-grey sweatpants with elastic ankle cuffs and two side pockets. Front view, straight.
```

#### Jupe à volants

`assets/mini-jeu-Lily/bas-2.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a white mini skirt with three layers of ruffles and a wide white waistband. Front view.
```

#### Jogging troué (authentique)

`assets/mini-jeu-Lily/bas-3.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: black joggers clearly worn out, with big torn holes at both knees and frayed edges, small thread pixels hanging. Front view.
```

#### Claquettes de Lilie (légendaires)

`assets/mini-jeu-Lily/chaussures-1.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a pair of slides (sandals) seen from a 3/4 top view, white with a golden paint-drip pattern running over them, legendary and a bit ridiculous, no logo, no stripes.
```

#### Baskets blanches impeccables

`assets/mini-jeu-Lily/chaussures-2.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: one pair of clean low-top white sneakers, 3/4 side view, white laces, a thick white sole, very shiny and spotless. No logo.
```

#### Tongs de piscine

`assets/mini-jeu-Lily/chaussures-3.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a pair of black flip-flops with thin straps, a tiny gold star charm on each strap, seen from above. No logo.
```

#### Frange d'Elaïs (réplique certifiée)

`assets/mini-jeu-Lily/accessoire-1.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a clip-on black hair fringe (bangs) hairpiece: straight thick dark bangs with a small bit of side hair on each side, a couple of lighter highlight pixels, shown alone on a transparent background.
```

#### Lunettes de Coco

`assets/mini-jeu-Lily/accessoire-2.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: sporty wraparound sunglasses with mirrored red-to-purple lenses (#d23a5a to #6a2a9a, cyan glint pixels), a thin dark frame. Front view.
```

#### Bob de Noah

`assets/mini-jeu-Lily/accessoire-3.png · carré 1:1` · ✅ branché tout de suite

```
[STYLE OBJET]
Subject: a white bucket hat covered in a pattern of yellow bananas, slightly turned 3/4 view.
```

---

## 8. Écran-titre et icône

### 8.1 Illustration de l'écran-titre

`assets/titre/fond.png · 1920 × 1080 (16:9, génère 1536 × 864)` · 🔜 à brancher (je le fais dès que tu m'envoies l'image ; repli sur le dessin actuel)

> Aujourd'hui le titre est un simple dégradé nuit → herbe. Cette illustration irait derrière, en gardant le titre lisible.

```
[STYLE DE BASE]
Subject: a wide cozy village square at dusk, seen straight on with a slight top-down angle. Deep blue starry sky at the top fading into dark green grass at the bottom (top color #1b2a3a, bottom color #3b6a49), a big soft cream full moon at the upper right, a round stone fountain with glowing blue water in the middle-bottom, two wooden benches left and right, warm yellow lanterns on posts, small leafy trees and round bushes at the two sides, tiny fireflies. The middle-top part of the image (about 40% of the height, centered) must stay calm and fairly dark because the game title will be written there. No text, no letters, no people.
```

### 8.2 Icône de l'appli (écran d'accueil du téléphone)

`assets/icones/icone-512.png (+ 192, 180, maskable) · carré 1024²` · ✅ je fabrique les 4 tailles à partir de ton image

> Aujourd'hui l'icône est une vraie photo de Coco. Version pixel art si tu préfères.

```
[STYLE BUSTE]
Subject: a square app icon showing the face of Coco, a cheerful boy with big voluminous messy spiky chestnut-brown hair, blue mirrored sport goggles pushed up on his head, a wide friendly smile, pink t-shirt collar visible at the bottom. Head and shoulders, front view, perfectly centered, filling about 70% of the image so nothing important is near the edges (the icon may be cropped to a circle). Background: a flat dark green (#2f5a3c) square with a thin lighter-green pixel border pattern. No text.
```

---

## 9. Par où commencer (le plus de beauté pour le moins d'efforts)

1. **Naomi** (2.1) : c'est le seul vrai trou, elle n'a pas de sprite.
2. **Les 4 bâtiments de zones** (4) : ils sont sur la carte dès maintenant.
3. **Les 14 maisons** (5) : c'est ce qu'on voit le plus dans le hub, et c'est le plus gros gain de personnalité.
4. **Les objets des mini-jeux** (7) : surtout Léonie, M.M. et Lawisse, pour en finir avec les photos qui détonnent.
5. **La Voix** (6), l'illustration du titre (8.1), l'icône (8.2), les expressions bonus de Coco (3) : le glaçage.

## 10. La fin du jeu (le Procès du Cookie Sacré)

Trois images, toutes **facultatives** : sans elles, le jeu dessine Grizonnet tout seul et affiche un mur de polaroïds à la place de la photo. Pas besoin de toucher au code : le jeu les prend dès qu'elles sont dans `assets/finale/`.

Les passages entre crochets `[...]` sont à remplacer par ce qui le rend reconnaissable (coiffure, lunettes, barbe, sa tenue habituelle). Envoie-les-moi brutes : je fais le détourage et le cadrage.

### 10.1 Grizonnet en pied → `assets/finale/grizonnet.png`

```
Chunky pixel art in the style of a modern indie 16-bit RPG (think Stardew Valley or Pokémon FireRed), cute and cheerful. Clearly visible square pixels (low-resolution look), strict hard-edged pixel art: NO anti-aliasing, NO gradients, NO blur, NO soft shadows, NO photo-realism, NO 3D render, NO painterly brush strokes. A 1-pixel near-black warm-brown outline (#1e1612) around every shape. Flat colors with 3 to 4 shades per material, light coming from the top-left, a limited warm saturated palette of about 24 to 32 colors. Cute chibi proportions: the head is about 40% of the total height, big glossy dark eyes with one white highlight pixel, stubby arms and legs, hands drawn as simple rounded mitts. One single full-body character, standing, facing the camera, centered, nothing cropped: an eccentric and lovable high-school advanced maths teacher, [short dark brown hair], [rectangular glasses], [short dark beard], not tall, [olive green jacket, cream shirt, brick red tie, beige trousers, brown shoes], holding a piece of white chalk, one finger raised as if starting an incomprehensible proof, a mysterious half smile. Background: fully transparent (or one flat pure magenta #FF00FF, nothing else, no ground, no shadow, no text).
```

### 10.2 Son portrait (dialogues) → `assets/finale/grizonnet-portrait.png`

```
Same character and exactly the same pixel art style as the previous image. A square head-and-shoulders portrait, like a visual-novel dialogue icon: the face fills most of the square, looking at the camera with a mysterious half smile, one eyebrow raised. Large chunky pixels (about a 62x62 pixel art grid). Background: one flat dark purple #5a4a7a, no text.
```

### 10.3 La photo de la bande → `assets/finale/photo.jpg`

Pas de prompt : c'est ta vraie photo, la toute dernière image du jeu. Format paysage de préférence. ⚠️ Le dépôt GitHub est public : tout ce qu'on y met est visible par n'importe qui tombant dessus, même sans le lien du jeu.

## ✅ Avant de me l'envoyer
- Personnage : les 20 cases montrent **le même perso, même taille, mêmes couleurs** ? Pieds alignés ? Rien de coupé ?
- Bâtiments et maisons : **entiers, centrés, porte au milieu en bas**, aucune lettre ?
- Pixels **gros et nets** (pas de flou) ? Pas grave si ce n'est pas parfait : je nettoie (fond, taille, cadrage, bords durs).
- Pas de texte, pas de logo, pas de marque dans l'image.
