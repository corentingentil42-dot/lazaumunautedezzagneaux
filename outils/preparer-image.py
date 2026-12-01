#!/usr/bin/env python3
"""
outils/preparer-image.py — Met une image fabriquée par un générateur au BON FORMAT pour le jeu (taille exacte, fond transparent, vrais gros pixels).

Utilisation (dans la racine du dépôt) :
    python3 outils/preparer-image.py mon-image.png tenebres            # bâtiment de la zone  -> assets/lieux/tenebres.png        (240 x 184)
    python3 outils/preparer-image.py mon-image.png tenebres banniere   # bannière de la fiche -> assets/lieux/tenebres-banniere.png (1040 x 312)
    python3 outils/preparer-image.py mon-image.png ecole --couleurs 40 # plus de couleurs (24 par défaut pour un bâtiment)

Ce que fait le script, dans l'ordre :
  1. fond : si l'image n'est pas déjà transparente, il repère la couleur du fond dans les coins (blanc, vert, magenta, noir…)
     et la rend transparente (uniquement ce qui touche les bords : l'intérieur du dessin n'est pas touché) ;
  2. bâtiment : il recadre au plus près du dessin, le met à l'échelle pour qu'il tienne dans le cadre, centré, le bas posé sur le bas ;
     bannière : il remplit tout le cadre (recadrage au centre) ;
  3. « gros pixels » : il réduit à la grille d'art du jeu (bâtiment 120 x 92, bannière 260 x 78), limite les couleurs, durcit les bords
     (un pixel est soit plein, soit vide), puis agrandit sans lissage (x2 pour le bâtiment, x4 pour la bannière) : c'est EXACTEMENT
     le rendu des maisons dessinées par le code ;
  4. il écrit le fichier dans assets/lieux/ et dit ce qu'il a fait.
Nécessite Pillow (déjà là sur la plupart des ordinateurs : pip install pillow). Le jeu marche très bien SANS ces images (il dessine tout seul).
"""
import re, sys, argparse
from pathlib import Path
from collections import deque

try:
    from PIL import Image, ImageFilter
except ImportError:
    sys.exit("Il faut Pillow : pip install pillow")

RACINE = Path(__file__).resolve().parent.parent
DOSSIER = RACINE / 'assets' / 'lieux'
# type -> (grille d'art L, H, agrandissement, nom de fichier, couleurs par défaut)
FORMATS = {
    'batiment': (120, 92, 2, '{id}.png', 24),     # = LIEU_SPR_W x LIEU_SPR_H de js/rendu/lieux.js, PX = 2  ->  240 x 184
    'banniere': (260, 78, 4, '{id}-banniere.png', 40),   # 1040 x 312 (10:3), affichée à 520 px de large dans la fiche
}

def ids_connus():
    f = RACINE / 'js' / 'enquete' / 'suspects-data.js'
    try:
        return set(re.findall(r'\{"id": "([a-z0-9-]+)", "nom"', f.read_text(encoding='utf-8')))
    except OSError:
        return set()

def distance(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]), abs(a[2] - b[2]))

def rendre_fond_transparent(im, tolerance):
    """Rend transparent le fond uni connecté aux bords de l'image (remplissage depuis les 4 coins)."""
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()
    # déjà transparente ? (au moins 2 % de pixels très transparents) : on ne touche à rien
    nb = sum(1 for y in range(0, h, max(1, h // 80)) for x in range(0, w, max(1, w // 80)) if px[x, y][3] < 20)
    if nb > 0.02 * ((h // max(1, h // 80) + 1) * (w // max(1, w // 80) + 1)):
        return im, 'déjà transparente'
    coins = [px[0, 0][:3], px[w - 1, 0][:3], px[0, h - 1][:3], px[w - 1, h - 1][:3]]
    fond = max(coins, key=lambda c: sum(1 for d in coins if distance(c, d) <= tolerance))
    if sum(1 for d in coins if distance(fond, d) <= tolerance) < 3:
        return im, 'fond non uni (les coins sont différents) : rien retiré'
    vu = bytearray(w * h)
    file = deque()
    for (x, y) in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        file.append((x, y)); vu[y * w + x] = 1
    retires = 0
    while file:
        x, y = file.popleft()
        if distance(px[x, y][:3], fond) > tolerance: continue
        px[x, y] = (0, 0, 0, 0); retires += 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not vu[ny * w + nx]:
                vu[ny * w + nx] = 1; file.append((nx, ny))
    return im, 'fond %s retiré (%d %% de l\'image)' % ('#%02x%02x%02x' % fond, round(100 * retires / (w * h)))

def quantifier(im, nb_couleurs):
    """Limite les couleurs ; l'alpha devient tout-ou-rien (un pixel est plein ou vide)."""
    a = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    rgb = Image.new('RGB', im.size, (0, 0, 0))
    rgb.paste(im.convert('RGB'), mask=a)
    q = rgb.quantize(colors=nb_couleurs, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGB')
    out = q.convert('RGBA')
    out.putalpha(a)
    return out

def main():
    p = argparse.ArgumentParser(description="Met une image au format du jeu (voir l'en-tête du fichier).")
    p.add_argument('image', help="l'image fabriquée par le générateur (png, jpg, webp)")
    p.add_argument('zone', help="identifiant de la zone : tenebres, ecole, amis, famille…")
    p.add_argument('type', nargs='?', default='batiment', choices=['batiment', 'banniere'], help="batiment (défaut) ou banniere")
    p.add_argument('--couleurs', type=int, default=None, help="nombre de couleurs conservées (défaut : 24 bâtiment, 40 bannière)")
    p.add_argument('--tolerance', type=int, default=40, help="tolérance pour détecter le fond (0-255, défaut 40)")
    p.add_argument('--sortie', default=None, help="dossier de sortie (défaut : assets/lieux)")
    a = p.parse_args()

    src = Path(a.image)
    if not src.exists(): sys.exit('Fichier introuvable : %s' % src)
    connus = ids_connus()
    if connus and a.zone not in connus:
        print("⚠️  « %s » n'est pas une zone du tableau (zones connues : %s). Je continue quand même." % (a.zone, ', '.join(sorted(connus))))
    gl, gh, k, modele, couleurs = FORMATS[a.type]
    if a.couleurs: couleurs = a.couleurs

    im = Image.open(src)
    print('Image lue : %s (%d x %d)' % (src.name, im.width, im.height))
    if a.type == 'batiment':
        im, msg = rendre_fond_transparent(im, a.tolerance)
        print('  fond : ' + msg)
        # on grignote le contour d'un petit cran : sans ça, le liseré mélangé au fond (rose, blanc…) resterait collé au dessin
        r = max(1, round(im.width / 600))
        im.putalpha(im.getchannel('A').point(lambda v: 255 if v >= 128 else 0).filter(ImageFilter.MinFilter(2 * r + 1)))
        bbox = im.getchannel('A').point(lambda v: 255 if v >= 128 else 0).getbbox()
        if not bbox: sys.exit("L'image est entièrement transparente : rien à garder.")
        im = im.crop(bbox)
        # tient dans la grille d'art (gl x gh) en gardant les proportions ; centré ; bas posé sur le bas (2 pixels d'art de marge pour l'ombre)
        marge_bas = 2
        zone_h = gh - marge_bas
        echelle = min(gl / im.width, zone_h / im.height)
        nw, nh = max(1, round(im.width * echelle)), max(1, round(im.height * echelle))
        petit = im.resize((nw, nh), Image.Resampling.BOX)
        grille = Image.new('RGBA', (gl, gh), (0, 0, 0, 0))
        grille.paste(petit, ((gl - nw) // 2, zone_h - nh), petit)
        ratio_src = bbox[2] - bbox[0], bbox[3] - bbox[1]
        print('  recadré %d x %d -> %d x %d pixels d\'art (grille %d x %d)' % (ratio_src[0], ratio_src[1], nw, nh, gl, gh))
        if nw < gl * 0.5: print("  ⚠️  le bâtiment est petit dans l'image (%d %% de la largeur) : prompt à resserrer ?" % round(100 * nw / gl))
    else:
        im = im.convert('RGBA')
        echelle = max(gl / im.width, gh / im.height)
        nw, nh = max(gl, round(im.width * echelle)), max(gh, round(im.height * echelle))
        im = im.resize((nw, nh), Image.Resampling.BOX)
        x0, y0 = (nw - gl) // 2, (nh - gh) // 2
        grille = im.crop((x0, y0, x0 + gl, y0 + gh))
        grille.putalpha(255)
        print('  rempli et recadré au centre : grille %d x %d' % (gl, gh))
    grille = quantifier(grille, couleurs)
    final = grille.resize((gl * k, gh * k), Image.Resampling.NEAREST)

    dossier = Path(a.sortie) if a.sortie else DOSSIER
    dossier.mkdir(parents=True, exist_ok=True)
    cible = dossier / modele.format(id=a.zone)
    final.save(cible, optimize=True)
    nb = len([c for n, c in grille.getcolors(1 << 24) if c[3]])
    print('✔ écrit : %s  (%d x %d, %d couleurs, fond transparent : %s)' % (cible.relative_to(RACINE) if RACINE in cible.parents else cible, final.width, final.height, nb, 'oui' if a.type == 'batiment' else 'non'))
    print('  Ensuite : git add assets/lieux && git commit && git push (ou donne-moi le fichier). Le jeu prend l\'image tout seul.')

if __name__ == '__main__':
    main()
