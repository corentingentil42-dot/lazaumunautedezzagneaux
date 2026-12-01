#!/usr/bin/env python3
"""
outils/importer-tableau.py — Lit tableau-des-100-suspects.ods et fabrique js/enquete/suspects-data.js (le fichier que le jeu charge).

Utilisation (dans la racine du dépôt) :
    python3 outils/importer-tableau.py                 # lit tableau-des-100-suspects.ods
    python3 outils/importer-tableau.py autre-fichier.ods

Le tableau est la SOURCE DE VÉRITÉ : on le modifie, on relance ce script, et le jeu suit.
Rien à installer (bibliothèque standard Python seulement). Le script écrit aussi un rapport
de contrôle à l'écran : erreurs (rouge = à corriger) et remarques (à lire).
"""
import json, re, sys, unicodedata, zipfile
import xml.etree.ElementTree as ET
from collections import Counter, OrderedDict
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
ODS_DEFAUT = RACINE / 'tableau-des-100-suspects.ods'
SORTIE = RACINE / 'js' / 'enquete' / 'suspects-data.js'
PERSOS_JS = RACINE / 'js' / 'donnees' / 'personnages.js'

NS = {
    'office': 'urn:oasis:names:tc:opendocument:xmlns:office:1.0',
    'table': 'urn:oasis:names:tc:opendocument:xmlns:table:1.0',
    'text': 'urn:oasis:names:tc:opendocument:xmlns:text:1.0',
}
def q(prefixe, nom): return '{%s}%s' % (NS[prefixe], nom)

# ---------------------------------------------------------------- lecture de l'ODS
def texte_cellule(cell):
    """Texte affiché d'une cellule (les paragraphes sont séparés par un retour à la ligne)."""
    paragraphes = []
    for p in cell.findall(q('text', 'p')):
        morceaux = []
        for el in p.iter():
            if el.tag == q('text', 's'):                       # <text:s text:c="3"/> = 3 espaces
                morceaux.append(' ' * int(el.get(q('text', 'c'), '1')))
            elif el.tag == q('text', 'tab'):
                morceaux.append('\t')
            elif el.tag == q('text', 'line-break'):
                morceaux.append('\n')
            if el.text and el.tag != q('text', 'p') or (el.tag == q('text', 'p') and el.text):
                morceaux.append(el.text)
            if el.tail and el is not p:
                morceaux.append(el.tail)
        paragraphes.append(''.join(morceaux))
    return '\n'.join(paragraphes).strip()

def lire_feuilles(chemin):
    with zipfile.ZipFile(chemin) as z:
        racine = ET.fromstring(z.read('content.xml'))
    feuilles = OrderedDict()
    for t in racine.iter(q('table', 'table')):
        lignes = []
        for tr in t.iter(q('table', 'table-row')):
            rep_l = int(tr.get(q('table', 'number-rows-repeated'), '1'))
            cellules = []
            for c in tr:
                if c.tag not in (q('table', 'table-cell'), q('table', 'covered-table-cell')): continue
                rep_c = int(c.get(q('table', 'number-columns-repeated'), '1'))
                val = texte_cellule(c)
                cellules.extend([val] * min(rep_c, 60))
            if rep_l > 200: rep_l = 1
            for _ in range(rep_l): lignes.append(list(cellules))
        feuilles[t.get(q('table', 'name'))] = lignes
    return feuilles

# ---------------------------------------------------------------- petits outils
def norm(s):
    s = unicodedata.normalize('NFD', s or '')
    s = ''.join(ch for ch in s if unicodedata.category(ch) != 'Mn')
    return re.sub(r'\s+', ' ', s.lower()).strip()

def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', norm(s)).strip('-') or 'x'

def oui_non(v):
    v = norm(v)
    if v == 'oui': return True
    if v == 'non': return False
    if v in ('pas sur', 'pas sure', '?'): return None
    return 'VIDE' if v == '' else 'BIZARRE'

# en-tête de colonne (sans accents, minuscules) -> identifiant de trait
TRAITS_PAR_ENTETE = [
    ('adulte', 'adulte'), ('chauve', 'chauve'), ('lunettes', 'lunettes'), ('barbe', 'barbe'),
    ('grand', 'grand'), ('cheveux longs', 'cheveux_longs'), ('cheveux clair', 'cheveux_clairs'),
    ('sportif', 'sportif'), ('entourage', 'entourage'), ('sourire', 'sourire'), ('habite pres', 'proche_ecole'),
]
def trait_de_entete(entete):
    n = norm(entete)
    for debut, ident in TRAITS_PAR_ENTETE:
        if n.startswith(debut): return ident
    return None

# Identifiants des lieux (zones) : on garde des identifiants stables, même si on renomme une zone.
LIEUX_IDS = {'zone des tenebres': 'tenebres', 'ecole': 'ecole', 'amis': 'amis', 'famille': 'famille',
            'zone a inventer 1': 'a-inventer-1', 'zone a inventer 2': 'a-inventer-2'}

def charger_persos():
    """id -> noms (nom, surnom) lus dans personnages.js, pour comprendre « Noah, Magir, M.M. et Lawisse »."""
    src = PERSOS_JS.read_text(encoding='utf-8')
    persos = {}
    for m in re.finditer(r"\{\s*id:'([a-z0-9]+)',\s*nom:'([^']*)',\s*surnom:'([^']*)'", src):
        persos[m.group(1)] = {m.group(2), m.group(3)}
    return persos

def lire_regle_entree(texte, persos, erreurs):
    """« Tous le monde » / « Tous les personnages sauf Tristan » / « Noah, Magir, M.M. et Lawisse (…) » -> règle JSON."""
    brut = re.sub(r'\([^)]*\)', '', texte or '')
    n = norm(brut)
    sans_point = lambda x: norm(x).replace('.', '')       # « M.M. » = « MM » = « m.m »
    ids_par_nom = {}
    for pid, noms in persos.items():
        for nom in noms: ids_par_nom[sans_point(nom)] = pid
    def vers_ids(liste_txt):
        ids = []
        for morceau in re.split(r',|;|\bet\b', liste_txt):
            m = sans_point(morceau).strip()
            if not m: continue
            if m not in ids_par_nom:
                erreurs.append("Règle d'entrée : je ne connais pas le perso « %s » (dans « %s »)." % (morceau.strip(), texte))
                continue
            ids.append(ids_par_nom[m])
        return ids
    if re.search(r'\btou[st] le monde\b|\btoute la bande\b|\btous les personnages\s*$', n):
        return {'type': 'tous'}
    m = re.search(r'tous les personnages sauf (.+)', n)
    if m: return {'type': 'tous-sauf', 'ids': vers_ids(m.group(1))}
    if n:
        return {'type': 'liste', 'ids': vers_ids(n)}
    return {'type': 'aucun'}

def separer_nom(nom_complet):
    m = re.match(r'^(.*?)\s*\(\s*(.*?)\s*\)?\s*$', nom_complet)
    if m and '(' in nom_complet:
        return m.group(1).strip(), m.group(2).strip().rstrip(')').strip()
    return nom_complet.strip(), ''

# ---------------------------------------------------------------- programme principal
def main():
    chemin = Path(sys.argv[1]) if len(sys.argv) > 1 else ODS_DEFAUT
    if not chemin.exists():
        sys.exit('Fichier introuvable : %s' % chemin)
    erreurs, remarques = [], []
    feuilles = lire_feuilles(chemin)
    for besoin in ('Suspects', 'Zones'):
        if besoin not in feuilles: sys.exit("Il manque l'onglet « %s » dans %s" % (besoin, chemin.name))
    persos = charger_persos()

    # ---- onglet Suspects
    lignes = feuilles['Suspects']
    i_ent = next((i for i, l in enumerate(lignes) if l and norm(l[0]) in ('n°', 'no', 'n')), None)
    if i_ent is None: sys.exit("Onglet « Suspects » : je ne trouve pas la ligne d'en-têtes (colonne « N° »).")
    entetes = lignes[i_ent]
    col = {}
    colonnes_traits = []        # (index, id)
    colonnes_vides = []
    for i, e in enumerate(entetes):
        n = norm(e)
        if n.startswith('surnom'): col['nom'] = i
        elif n.startswith('description'): col['desc'] = i
        elif n == 'zone': col['zone'] = i
        elif n.startswith('coupable'): col['coupable'] = i
        elif n.startswith('autre indice'): col['autre'] = i
        elif n.startswith('ecart'): pass
        elif n == 'n°': col['n'] = i
        else:
            t = trait_de_entete(e)
            if t: colonnes_traits.append((i, t))
            elif n: remarques.append("Colonne « %s » : je ne sais pas ce que c'est, je l'ignore." % e)
            elif i > 4 and i < len(entetes) - 2: colonnes_vides.append(i)
    for besoin in ('nom', 'desc', 'zone', 'coupable'):
        if besoin not in col: sys.exit("Onglet « Suspects » : colonne « %s » introuvable." % besoin)
    ids_traits = [t for _, t in colonnes_traits]
    for t in ('adulte', 'chauve', 'lunettes', 'barbe', 'grand', 'cheveux_longs', 'cheveux_clairs', 'sportif', 'entourage', 'sourire', 'proche_ecole'):
        if t not in ids_traits: erreurs.append("Trait manquant dans le tableau : %s." % t)

    suspects, vus = [], set()
    for l in lignes[i_ent + 1:]:
        if len(l) <= col['nom'] or not l[col['nom']].strip(): continue
        nom_complet = l[col['nom']].strip()
        nom, relation = separer_nom(nom_complet)
        n_ligne = l[col.get('n', 0)] if l and l[0] else str(len(suspects) + 1)
        traits = OrderedDict()
        for idx, t in colonnes_traits:
            v = oui_non(l[idx] if idx < len(l) else '')
            if v == 'VIDE':
                erreurs.append("#%s %s : le trait « %s » est vide." % (n_ligne, nom, t)); v = None
            elif v == 'BIZARRE':
                erreurs.append("#%s %s : valeur inconnue « %s » pour « %s » (attendu Oui / Non / Pas sûr)." % (n_ligne, nom, l[idx], t)); v = None
            traits[t] = v
        for idx in colonnes_vides:
            if idx < len(l) and l[idx].strip():
                remarques.append("#%s %s : une valeur dans une colonne sans titre (« %s »), je l'ignore." % (n_ligne, nom, l[idx]))
        sid = slug(nom_complet); base = sid; k = 2
        while sid in vus: sid = '%s-%d' % (base, k); k += 1
        vus.add(sid)
        lieu_txt = l[col['zone']].strip() if col['zone'] < len(l) else ''
        suspects.append({
            'id': sid, 'n': int(n_ligne) if str(n_ligne).isdigit() else len(suspects) + 1,
            'nom': nom, 'relation': relation, 'desc': (l[col['desc']] if col['desc'] < len(l) else '').strip(),
            'lieuTxt': lieu_txt,
            'coupable': norm(l[col['coupable']] if col['coupable'] < len(l) else '') == 'oui',
            'autre': (l[col['autre']].strip() if 'autre' in col and col['autre'] < len(l) else ''),
            'traits': traits,
        })

    # ---- onglet Zones
    lieux, vues = [], set()
    for l in feuilles['Zones']:
        if len(l) < 5 or not l[0].strip(): continue
        if norm(l[0]) in ('zone',) or norm(l[0]).startswith(('les zones', 'chaque zone', 'la colonne')): continue
        nom = l[0].strip()
        if nom in vues: continue
        vues.add(nom)
        lid = LIEUX_IDS.get(norm(nom))
        if not lid:
            lid = slug(nom)
            remarques.append("Zone « %s » : pas d'identifiant réservé, j'utilise « %s »." % (nom, lid))
        statut = l[3].strip()
        # Faute de frappe courante dans le tableau (« Tous le monde ») : on affiche la bonne version dans le jeu, sans toucher au tableau.
        req_txt = l[2].strip()
        if norm(req_txt) == 'tous le monde':
            req_txt = 'Tout le monde'
            remarques.append("Zone « %s » : « Tous le monde » dans le tableau, le jeu affiche « Tout le monde »." % nom)
        lieux.append({
            'id': lid, 'nom': nom, 'ambiance': l[1].strip(), 'requisTxt': req_txt,
            'requis': lire_regle_entree(l[2], persos, erreurs) if l[2].strip() else {'type': 'aucun'},
            'statut': statut, 'actif': norm(statut).startswith('decide'),
            'nbAnnonce': int(l[4]) if str(l[4]).strip().isdigit() else None,
        })
    par_nom = {norm(z['nom']): z for z in lieux}
    for s in suspects:
        z = par_nom.get(norm(s['lieuTxt']))
        if z is None and norm(s['lieuTxt']).startswith('zone des'):
            z = par_nom.get('zone des tenebres')
        if z is None:
            erreurs.append("#%d %s : zone « %s » inconnue (voir l'onglet Zones)." % (s['n'], s['nom'], s['lieuTxt']))
            s['lieu'] = None
        else:
            s['lieu'] = z['id']
        del s['lieuTxt']
    for z in lieux:
        reel = sum(1 for s in suspects if s['lieu'] == z['id'])
        z['nbSuspects'] = reel
        if z['nbAnnonce'] is not None and z['nbAnnonce'] != reel:
            remarques.append("Zone « %s » : l'onglet Zones annonce %d suspects, il y en a %d dans l'onglet Suspects." % (z['nom'], z['nbAnnonce'], reel))
        if z['actif'] and reel == 0: erreurs.append("Zone « %s » (décidée) sans aucun suspect." % z['nom'])

    # ---- contrôles de cohérence
    coupables = [s for s in suspects if s['coupable']]
    if len(coupables) != 1:
        erreurs.append("Il faut EXACTEMENT un coupable (OUI) : il y en a %d." % len(coupables))
    coupable = coupables[0] if coupables else None
    incoh = []
    for s in suspects:
        t = s['traits']
        if t.get('chauve') is True and t.get('cheveux_longs') is True: incoh.append((s, 'chauve ET cheveux longs/attachés'))
        if t.get('chauve') is True and t.get('cheveux_clairs') is True: incoh.append((s, 'chauve ET cheveux clairs'))
        if t.get('adulte') is False and t.get('barbe') is True: incoh.append((s, 'pas adulte mais barbe/moustache (à vérifier)'))
        if t.get('adulte') is False and t.get('chauve') is True: incoh.append((s, 'pas adulte mais chauve (à vérifier)'))
    for s, msg in incoh:
        remarques.append("#%d %s : %s." % (s['n'], s['nom'], msg))
    profils = Counter(tuple(s['traits'].items()) for s in suspects)
    for s in suspects:
        if profils[tuple(s['traits'].items())] > 1 and not s['coupable']:
            pass
    doublons = [ [s['nom'] for s in suspects if tuple(s['traits'].items()) == p] for p, c in profils.items() if c > 1]
    for d in doublons:
        remarques.append("Profils identiques (%d suspects éliminés par les mêmes indices) : %s." % (len(d), ' / '.join(d)))
    if coupable:
        for t, v in coupable['traits'].items():
            if v is None: remarques.append("Le coupable a « Pas sûr » pour « %s » : ce trait ne pourra jamais servir d'indice." % t)
        for s in suspects:
            if s is coupable: continue
            diffs = [t for t, v in s['traits'].items() if v is not None and coupable['traits'].get(t) is not None and v != coupable['traits'][t]]
            s['ecart'] = len(diffs)
            if not diffs: erreurs.append("#%d %s : écart 0 avec le coupable (impossible à éliminer)." % (s['n'], s['nom']))
        ec = Counter(s.get('ecart') for s in suspects if s is not coupable)
        remarques.append("Écart avec le coupable (nombre de traits qui les distinguent à coup sûr) : " + ', '.join('%d trait(s) → %d suspect(s)' % (k, ec[k]) for k in sorted(k for k in ec if k is not None)) + '.')
        if min((k for k in ec if k is not None), default=9) >= 2:
            remarques.append("Personne n'est à UNE seule différence du coupable (le plus proche est à %d)." % min(k for k in ec if k is not None))

    # ---- écriture du fichier de données du jeu
    for s in suspects: s.pop('ecart', None)
    sortie = OrderedDict()
    sortie['traits'] = ids_traits
    sortie['lieux'] = [{k: z[k] for k in ('id', 'nom', 'ambiance', 'requis', 'requisTxt', 'statut', 'actif', 'nbSuspects')} for z in lieux]
    sortie['suspects'] = [OrderedDict((k, s[k]) for k in ('id', 'n', 'nom', 'relation', 'desc', 'lieu', 'coupable', 'autre', 'traits')) for s in suspects]
    corps = json.dumps(sortie, ensure_ascii=False, indent=1)
    # une ligne par suspect, pour que les diffs Git restent lisibles
    def ligne_suspect(s):
        return '  ' + json.dumps(s, ensure_ascii=False, separators=(', ', ': '))
    js = [
        '/* ============================================================',
        '   js/enquete/suspects-data.js — GÉNÉRÉ depuis tableau-des-100-suspects.ods par outils/importer-tableau.py : NE PAS MODIFIER À LA MAIN (modifier le tableau, puis relancer le script).',
        '   (script classique : définit TABLEAU_TRAITS, TABLEAU_LIEUX, TABLEAU_SUSPECTS ; chargé avant lieux.js et enquete/donnees.js)',
        '   ============================================================ */',
        '',
        '// Les traits du tableau, dans l\'ordre des colonnes (true = Oui, false = Non, null = Pas sûr).',
        'const TABLEAU_TRAITS = ' + json.dumps(ids_traits, ensure_ascii=False) + ';',
        '',
        '// Les zones du tableau : règle d\'entrée = quels persos il faut avoir réconciliés (recrutés).',
        'const TABLEAU_LIEUX = [',
        ',\n'.join('  ' + json.dumps(z, ensure_ascii=False, separators=(', ', ': ')) for z in sortie['lieux']),
        '];',
        '',
        '// Les suspects, une ligne chacun.',
        'const TABLEAU_SUSPECTS = [',
        ',\n'.join(ligne_suspect(s) for s in sortie['suspects']),
        '];',
        '',
    ]
    SORTIE.write_text('\n'.join(js), encoding='utf-8')

    # ---- rapport
    print('Tableau lu : %s' % chemin.name)
    print('  %d suspects, %d zones (%d décidées), %d traits, coupable : %s' % (
        len(suspects), len(lieux), sum(1 for z in lieux if z['actif']), len(ids_traits), coupable['nom'] if coupable else '—'))
    print('  → écrit : %s' % SORTIE.relative_to(RACINE))
    for z in lieux:
        print('  zone %-8s %-20s %2d suspects  entrée : %s' % (z['id'], z['nom'], z['nbSuspects'], json.dumps(z['requis'], ensure_ascii=False)))
    if remarques:
        print('\nREMARQUES (%d)' % len(remarques))
        for r in remarques: print('  · ' + r)
    if erreurs:
        print('\nERREURS (%d)' % len(erreurs))
        for e in erreurs: print('  ✗ ' + e)
        sys.exit(1)
    print('\nAucune erreur.')

if __name__ == '__main__':
    main()
