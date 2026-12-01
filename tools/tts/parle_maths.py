#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Texte PARLE « V2 » des corrections de maths (pilote SIGNES-V2, 01/12).

Retours d'ecoute de Manu (kit SIGNES du 01/12, tout 👎) : « = » lu « agoile »
ou saute, « > » ignore, « ÷ » mal lu, « × » saute, « unités » lu « unite »,
ponctuation telegraphique incomprehensible pour un enfant de 8 ans.

Regle V2 (le texte AFFICHE ne change pas, seul le texte envoye au moteur) :
1. accents restaures (les gabarits du front ecrivent « unites », « Resultat »,
   « moitie », « entieres », « a » pour « à »... : le modele lit ce qu'on lui
   donne, d'ou « unite ») ;
2. GABARITS (un par style de generateur : generator.ts, problemes.ts,
   measures.ts, fractions.ts) reecrits en phrases simples, sans changer ni le
   sens ni le resultat ;
3. TOUS les signes en lettres : = egale, × fois, − moins, ÷ divise par,
   + plusse (regle validee), < est plus petit que, > est plus grand que,
   ≈ est proche de, a/b en fraction parlee (un demi, deux cinquiemes) ;
   unites abregees en toutes lettres (cm -> centimetres, € -> euros...) ;
4. une ETAPE par ligne (« \\n ») : la generation synthetise chaque ligne a part
   et insere un vrai silence entre deux lignes (gen_kerskol). Aucun « : ; ( ) ».

N'est appliquee QU'AUX cles listees dans KERSKOL_PAROLE_V2 (fichier de cles),
cf. catalogue.construire : la prod (respelling.respeller) est inchangee.
"""
from __future__ import annotations

import re

from nombres_fr import nombre_en_lettres
from respelling import PLUS_PRONONCE

P = PLUS_PRONONCE

# --------------------------------------------------------------------------- #
# 1. accents absents des gabarits du front (liste fermee, mots entiers)
# --------------------------------------------------------------------------- #
_ACCENTS = [
    (r"\bunites\b", "unités"), (r"\bUnites\b", "Unités"),
    (r"\bResultat\b", "Résultat"), (r"\bresultat\b", "résultat"),
    (r"\bmoitie\b", "moitié"), (r"\bentieres\b", "entières"), (r"\bentiere\b", "entière"),
    (r"\bfleche\b", "flèche"), (r"\bapres\b", "après"), (r"\bApres\b", "Après"),
    (r"\bs'ecrit\b", "s'écrit"), (r"\bL'epaisseur\b", "L'épaisseur"),
    (r"\bon complete\b", "on complète"), (r"\bpartage en deux\b", "partagé en deux"),
    # « a » preposition (jamais le verbe : « Tom a 8 billes » reste intact)
    (r"\b(aller|ajouter|poser|complète|complète d'abord|est) a\b", r"\1 à"),
    (r"\ba (la dizaine|gauche|poser)\b", r"à \1"),
    (r"\b([Dd]e \d+) a (\d)", r"\1 à \2"), (r"\b(puis|Puis) a (\d)", r"\1 à \2"),
]


def accents(t: str) -> str:
    for a, b in _ACCENTS:
        t = re.sub(a, b, t)
    return t


# --------------------------------------------------------------------------- #
# 2. unites abregees -> toutes lettres (apres un nombre, ou « en km »)
# --------------------------------------------------------------------------- #
_UNITES = {
    "cm": ("centimètre", "centimètres"), "mm": ("millimètre", "millimètres"),
    "km": ("kilomètre", "kilomètres"), "m": ("mètre", "mètres"),
    "kg": ("kilo", "kilos"), "g": ("gramme", "grammes"),
    "mL": ("millilitre", "millilitres"), "cL": ("centilitre", "centilitres"),
    "dL": ("décilitre", "décilitres"), "L": ("litre", "litres"),
    "h": ("heure", "heures"), "min": ("minute", "minutes"),
    "€": ("euro", "euros"), "c": ("centime", "centimes"),
}
_U_ALT = "|".join(sorted((re.escape(u) for u in _UNITES), key=len, reverse=True))
_RE_UNITE_NB = re.compile(rf"(?<![\w/])(\d+) ({_U_ALT})(?![\w/])")
_RE_UNITE_EN = re.compile(rf"\ben ({_U_ALT})(?=[.,;:]|$)")
MOTS_UNITE = {w for s, p in _UNITES.values() for w in (s, p)} | {
    "jour", "jours", "semaine", "semaines", "paquet", "paquets"}


def unites(t: str) -> str:
    t = re.sub(r"(?<!\d)0 € (\d+)", r"\1 c", t)  # « 0 € 50 » -> 50 centimes
    t = _RE_UNITE_NB.sub(lambda m: f"{m.group(1)} {_UNITES[m.group(2)][0 if int(m.group(1)) < 2 else 1]}", t)
    return _RE_UNITE_EN.sub(lambda m: f"en {_UNITES[m.group(1)][1]}", t)


# --------------------------------------------------------------------------- #
# 3. fractions a/b -> lecture d'ecole
# --------------------------------------------------------------------------- #
_DENOM = {2: ("demi", "demis"), 3: ("tiers", "tiers"), 4: ("quart", "quarts")}


def fraction(n: int, d: int) -> str:
    if d in _DENOM:
        nom = _DENOM[d][0 if n < 2 else 1]
    else:
        base = nombre_en_lettres(d)
        base = base[:-1] if base.endswith("e") else base
        base = {"cinq": "cinqu", "neuf": "neuv"}.get(base, base)
        nom = base + ("ième" if n < 2 else "ièmes")
    return f"{nombre_en_lettres(n)} {nom}"


_RE_FRAC = re.compile(r"(?<![\d/])(\d+)/(\d+)(?![\d/])")


def fractions(t: str) -> str:
    return _RE_FRAC.sub(lambda m: fraction(int(m.group(1)), int(m.group(2))), t)


# --------------------------------------------------------------------------- #
# 4. gabarits (un par style de generateur). Sortie : lignes « \n », signes
#    encore ecrits (verbalises ensuite par la passe generique).
# --------------------------------------------------------------------------- #
_RANGS = ["unités", "dizaines", "centaines", "milliers"]
_INTRO_RANG = {"unités": "On commence par les unités.", "dizaines": "Puis les dizaines.",
               "centaines": "Puis les centaines.", "milliers": "Puis les milliers."}


def _L(*lignes: str) -> str:
    return "\n".join(lignes)


def _pose_multiplication(t: str) -> str | None:
    if "je pose" not in t or "×" not in t or "Résultat" not in t:
        return None
    out: list[str] = []
    for morceau in re.split(r" ; |\. (?=Résultat)", t.rstrip(".")):
        m = re.fullmatch(r"(\d+) × (\d+), (unités|dizaines|centaines|milliers),(?: \+ (\d+))? = (\d+), "
                         r"je pose (\d+)(?:, je retiens (\d+))?", morceau)
        if m:
            a, b, rang, c, p, x, y = m.groups()
            prod = int(a) * int(b)
            out.append(_INTRO_RANG[rang])
            out.append(f"{a} × {b} = {prod}.")
            if c:
                if prod + int(c) != int(p):
                    return None
                out.append(f"On ajoute la retenue {c}. Ça fait {p}.")
            elif prod != int(p):
                return None
            out.append(f"Je pose {x} et je retiens {y}." if y else f"Je pose {x}.")
            continue
        m = re.fullmatch(r"je pose la retenue (\d+)", morceau)
        if m:
            out.append(f"À la fin, je pose la retenue {m.group(1)}.")
            continue
        m = re.fullmatch(r"Résultat : (\d+)", morceau)
        if m:
            out.append(f"Le résultat est {m.group(1)}.")
            continue
        return None
    return _L(*out)


def _pose_addition(t: str) -> str | None:
    if "je pose" not in t or "Total" not in t or "×" in t:
        return None
    out: list[str] = []
    for morceau in re.split(r" ; |\. ", t.rstrip(".")):
        m = re.fullmatch(r"(unités|dizaines|centaines|milliers) : ((?:\d+ \+ )+\d+)(?:, \+ (\d+) retenue,)? = (\d+), "
                         r"je pose (\d+)(?:, je retiens (\d+))?", morceau, re.I)
        if m:
            rang, termes, c, s, x, y = m.groups()
            somme = sum(int(v) for v in termes.split(" + ")) + int(c or 0)
            if somme != int(s):
                return None
            out.append(_INTRO_RANG[rang.lower()])
            out.append(f"{termes}, + la retenue {c}, = {s}." if c else f"{termes} = {s}.")
            out.append(f"Je pose {x} et je retiens {y}." if y else f"Je pose {x}.")
            continue
        m = re.fullmatch(r"il reste (\d+) à poser à gauche", morceau)
        if m:
            out.append(f"Il reste la retenue {m.group(1)}. Je la pose à gauche.")
            continue
        m = re.fullmatch(r"Puis les (dizaines|centaines)", morceau)
        if m:
            out.append(f"Puis on fait pareil avec les {m.group(1)}.")
            continue
        m = re.fullmatch(r"Total : (\d+)", morceau)
        if m:
            out.append(f"Le total est {m.group(1)}.")
            continue
        return None
    return _L(*out)


def _soustraction_posee(t: str) -> str | None:
    m = re.fullmatch(r"Je soustrais colonne par colonne en partant des unités, avec emprunt si le chiffre "
                     r"du haut est plus petit\. (\d+ − \d+ = \d+)\.", t)
    if not m:
        return None
    return _L("Je soustrais colonne par colonne.", "Je commence par les unités.",
              "Si le chiffre du haut est plus petit, je fais un emprunt.", f"{m.group(1)}.")


_TEXTE_ENTIER = [_pose_multiplication, _pose_addition, _soustraction_posee]


def _ok(cond: bool) -> None:
    if not cond:
        raise ValueError("gabarit incoherent")


def _g_table_decomp(m):  # 3, 7, 9 : « 7 fois 5 = 5 fois 5 plus 2 fois 5 : 25 + 10 = 35. »
    a, b, x, op, y, v1, sg, v2, r = m.groups()
    yy = 1 if y == "une" else int(y)
    _ok(int(v1) == int(x) * int(b) and int(v2) == yy * int(b) and int(r) == int(a) * int(b))
    mot = P if op == "plus" else "moins"
    return _L(f"{a} fois {b}, c'est {x} fois {b}, {mot} {y} fois {b}.",
              f"{x} × {b} = {v1}.", *([] if y == "une" else [f"{y} × {b} = {v2}."]),
              f"{v1} {sg} {v2} = {r}.", f"Donc {a} fois {b} = {r}.")


def _g_table_double(m):  # 6, 8 : « 8 fois 5 = 2 fois, 4 fois 5 : 4 × 5 = 20, puis 20 + 20 = 40. »
    a, b, h, p, r = m.groups()
    _ok(int(h) * int(b) == int(p) and 2 * int(p) == int(r))
    return _L(f"{a} fois {b}, c'est le double de {h} fois {b}.", f"D'abord, {h} × {b} = {p}.",
              "Ensuite, on double.", f"{p} + {p} = {r}.", f"Donc {a} fois {b} = {r}.")


def _g_table_4(m):
    a, b, d1, d2 = m.groups()
    _ok(2 * int(b) == int(d1) and 2 * int(d1) == int(d2))
    return _L(f"{a} fois {b}, c'est le double du double de {b}.", f"Le double de {b}, c'est {d1}.",
              f"Le double de {d1}, c'est {d2}.", f"Donc {a} fois {b} = {d2}.")


def _g_table_5(m):
    a, b, t10, r = m.groups()
    _ok(10 * int(b) == int(t10) and int(t10) == 2 * int(r))
    return _L(f"{a} fois {b}, c'est la moitié de 10 fois {b}.", f"10 × {b} = {t10}.",
              f"La moitié de {t10}, c'est {r}.", f"Donc {a} fois {b} = {r}.")


def _g_ordre(m):
    a, b, p = m.groups()
    return _L(f"{a} fois {b}, c'est pareil que {b} fois {a}.", f"Ça fait {p}.",
              "L'ordre ne change pas le résultat.")


def _g_dans(m):
    a, b, p, x, y = m.groups()
    return _L(f"{a} × {b} = {p}.", f"Donc, dans {p}, il y a {x} fois {y}.")


def _g_multiple(m):
    d, n, p, q = m.groups()
    _ok(int(d) * int(q) == int(p))
    return _L(f"Dans la table de {d}, le plus grand nombre qui ne dépasse pas {n}, c'est {p}.",
              f"Car {d} × {q} = {p}.")


def _g_presque_double(m):
    a, b, d, k, r = m.groups()
    return _L(f"{a} + {b}, c'est presque un double.", f"{a} + {a} = {d}.",
              f"Puis on ajoute {k}.", f"Ça fait {r}.")


def _g_au_debut(m):
    return _L("Pour trouver combien il y avait au début, on ajoute ce qui reste et ce qui a été donné.",
              f"{m.group(1)}.")


def _g_avant(m):
    b, c, r = m.groups()
    return _L(f"On a ajouté {b} au nombre du début, et on a trouvé {c}.",
              f"Pour retrouver le nombre du début, on enlève {b}.", f"{c} − {b} = {r}.")


def _g_paquets(m):
    p, n, q = m.groups()
    return _L(f"Je cherche combien de paquets de {p} il y a dans {n}.", f"{n} ÷ {p} = {q}.",
              f"Il y a {q} paquet." if int(q) < 2 else f"Il y a {q} paquets.")


def _g_x10(m):
    a, b, z, r = m.groups()
    return _L(f"Pour calculer {a} × {b}, on écrit {z} à la fin de {a}.", f"Ça fait {r}.")


def _g_entieres(m):
    n, d, q, nom = m.groups()
    reste = int(n) % int(d)
    _ok(int(n) // int(d) == int(q))
    return _L(f"On cherche combien il y a de {nom} entières dans {n}.",
              f"{n} ÷ {d} = {q}, et il reste {reste}." if reste else f"{n} ÷ {d} = {q}.",
              f"Il y a donc {q} {nom} entières.")


def _g_decomp(m):
    n, liste = m.groups()
    morceaux = liste.split(", ")
    dit = ", ".join(morceaux[:-1]) + " et " + morceaux[-1]
    return f"Dans {n}, il y a {dit}."


def _g_valeur(m):
    rang, c, a, b, v = m.groups()
    return _L(f"Le chiffre des {rang} est {c}.", f"Il vaut {a} fois {b}.", f"Ça fait {v}.")


def _g_fleche(m):
    a, f, t, s = m.groups()
    return _L(f"La flèche est à {a}.", f"La ligne va de {f} à {t}, de {s} en {s}.")


def _g_frac_colorie(m):
    n, d, reste = m.groups()
    return f"Pour faire {n}/{d}, on colorie {reste}"


def _g_frac_un(m):
    d, n, cmp_, qual = m.groups()
    return _L(f"1, c'est {d}/{d}.", f"Comme {n} {cmp_} {d}, la fraction {n}/{d} est {qual} 1.")


def _g_horloge(m):
    a, b, c = m.groups()
    return _L(f"Sur l'horloge, on part de {a}.", f"On ajoute {b}.", f"On arrive à {c}.")


def _g_moitie(m):
    n, h = m.groups()
    return _L(f"La moitié de {n}, c'est {n} partagé en deux.", f"{h} + {h} = {n}.",
              f"Donc la moitié de {n}, c'est {h}.")


def _g_aller(m):
    c, t, c2, d = m.groups()
    return _L(f"Pour aller de {c} à {t}, il faut ajouter {d}.", f"{c} + {d} = {t}.")


def _g_vise(m):
    cible, art, rang, n = m.groups()
    return _L(f"On vise {cible}.", f"C'est {art} {rang} juste au-dessus de {n}.")


# gabarits PAR PHRASE (fullmatch sur une phrase du texte affiche, accents remis)
_PHRASE = [
    (r"(\d+) fois (\d+) = (\d+) fois \2 (plus|moins) (une|\d+) fois \2 : (\d+) ([+−]) (\d+) = (\d+)\.", _g_table_decomp),
    (r"(\d+) fois (\d+) = 2 fois, (\d+) fois \2 : \3 × \2 = (\d+), puis \4 \+ \4 = (\d+)\.", _g_table_double),
    (r"(\d+) fois (\d+), c'est le double du double : \2, puis (\d+), puis (\d+)\.", _g_table_4),
    (r"(\d+) fois (\d+), c'est la moitié de 10 fois \2 : (\d+) ÷ 2 = (\d+)\.", _g_table_5),
    (r"(\d+) × (\d+) = \2 × \1 = (\d+), l'ordre ne change pas le résultat\.", _g_ordre),
    (r"(\d+) × (\d+) = (\d+), donc il y a (\d+) fois (\d+) dans \3\.", _g_dans),
    (r"Le plus grand multiple de (\d+) sous (\d+) est (\d+), \1 × (\d+)\.", _g_multiple),
    (r"(\d+) \+ (\d+), c'est presque un double : \1 \+ \1 = (\d+), puis \+ (\d+) = (\d+)\.", _g_presque_double),
    (r"au début = reste \+ donné : (.+)\.", _g_au_debut),
    (r"avant \+ (\d+) = (\d+), donc avant = \2 − \1 = (\d+)\.", _g_avant),
    (r"Je cherche combien de paquets de (\d+) dans (\d+) : \2 ÷ \1 = (\d+) paquets?\.", _g_paquets),
    (r"(\d+) × (10|100) : on ajoute (un zéro|deux zéros), ça fait (\d+)\.", _g_x10),
    (r"(\d+) ÷ (10|100|1000) = (\d+), il y a \3 (dizaines|centaines|milliers) entières\.", _g_entieres),
    (r"(\d+) = (\d+ (?:milliers|centaines|dizaines|unités)(?:, \d+ (?:centaines|dizaines|unités))+)\.", _g_decomp),
    (r"Le chiffre des (\w+) est (\d+) : sa valeur est (\d+) × (\d+) = (\d+)\.", _g_valeur),
    (r"La flèche est à (\d+), de (\d+) à (\d+), pas de (\d+)\.", _g_fleche),
    (r"(\d+)/(\d+) : on colorie (.+)", _g_frac_colorie),
    (r"1 = (\d+)/\1\. Comme (\d+) ([<>=]) \1, \2/\1 est (plus petite que|plus grande que|égale à) 1\.", _g_frac_un),
    (r"Sur l'horloge : (.+?) \+ (.+?) = (.+?)\.", _g_horloge),
    (r"La moitié de (\d+), c'est \1 partagé en deux : (\d+) \+ \2 = \1\.", _g_moitie),
    (r"(\d+) pour aller à (\d+) : (\d+) \+ (\d+) = \2\.", _g_aller),
    (r"On vise (\d+), (la|le) (dizaine|centaine|millier) juste au-dessus de (\d+)\.", _g_vise),
    (r"On paie (\d+ euros?) pour (\d+ euros?)\.", lambda m: f"On donne {m.group(1)} pour payer {m.group(2)}."),
    (r"Je pars du plus grand, (\d+), et j'ajoute (\d+), ça fait (\d+)\.",
     lambda m: _L(f"Je pars du plus grand nombre, {m.group(1)}.", f"J'ajoute {m.group(2)}.", f"Ça fait {m.group(3)}.")),
    (r"(\d+) \+ \1, c'est un double : (\d+)\.",
     lambda m: _L(f"{m.group(1)} + {m.group(1)}, c'est un double.", f"Ça fait {m.group(2)}.")),
]
_PHRASE = [(re.compile(r), f) for r, f in _PHRASE]

# decoupe en phrases du texte affiche (point + espace + majuscule/chiffre)
_RE_PHRASES = re.compile(r"(?<=\.) (?=[A-ZÀ-Ý0-9«])")


def _gabarits(t: str) -> str:
    for f in _TEXTE_ENTIER:
        r = f(t)
        if r:
            return r
    sorties = []
    phrases = _RE_PHRASES.split(t)
    i = 0
    while i < len(phrases):
        fait = False
        # gabarits sur 2 phrases (ex. « 1 = 5/5. Comme 4 < 5, ... »)
        for n in (2, 1):
            bloc = " ".join(phrases[i:i + n])
            if n == 2 and i + 1 >= len(phrases):
                continue
            for rx, f in _PHRASE:
                m = rx.fullmatch(bloc)
                if m:
                    try:
                        sorties.append(f(m))
                    except ValueError:
                        continue
                    i += n
                    fait = True
                    break
            if fait:
                break
        if not fait:
            sorties.append(phrases[i])
            i += 1
    return "\n".join(sorties)


# --------------------------------------------------------------------------- #
# 5. passe generique : etapes, equations, signes
# --------------------------------------------------------------------------- #
_OPS = {"+": P, "−": "moins", "×": "fois", "÷": "divisé par"}
_RE_NB = re.compile(r"^\d+$")


def _est_terme(tok: str) -> bool:
    return bool(_RE_NB.match(tok)) or tok in _OPS or tok in MOTS_UNITE or bool(_RE_FRAC.fullmatch(tok))


def _separer(expr_gauche: str) -> tuple[str, str]:
    """« D'abord 5 × 2 » -> (« D'abord », « 5 × 2 »)."""
    toks = expr_gauche.split(" ")
    i = len(toks)
    while i > 0 and _est_terme(toks[i - 1]):
        i -= 1
    # une expression commence par un nombre
    while i < len(toks) and not (_RE_NB.match(toks[i]) or _RE_FRAC.fullmatch(toks[i])):
        i += 1
    return " ".join(toks[:i]), " ".join(toks[i:])


def _nombres_ops(expr: str) -> list[str]:
    return [x for x in expr.split(" ") if _RE_NB.match(x) or x in _OPS]


def _eval(a: int, op: str, b: int) -> int | None:
    if op == "+":
        return a + b
    if op == "−":
        return a - b
    if op == "×":
        return a * b
    if op == "÷":
        return a // b if b and a % b == 0 else None
    return None


def _a_op(s: str) -> bool:
    return any(o in s.split(" ") for o in _OPS)


def _equation(clause: str) -> str:
    """Une clause contenant « = » -> phrases (lignes)."""
    parts = clause.split(" = ")
    prefixe, a = _separer(parts[0])
    if not a:  # « au début = ... » non reconnu : on lit tel quel
        return " égale ".join(parts)
    pre = (prefixe + " ") if prefixe else ""
    if len(parts) == 2:
        r = parts[1]
        if re.search(r"\b(Il reste|On rend)$", prefixe) and _a_op(a):
            return _L(f"{a} = {r}.", f"{prefixe} {r}.")
        if prefixe.endswith("c'est") and _a_op(a):
            return _L(f"{pre}{a}.", f"Ça fait {r}.")
        if not _a_op(a) and not _a_op(r) and a == r:
            return f"{pre}{a} est égal à {r}."
        return f"{pre}{a} = {r}."
    # chaine A = B = C (= D)
    b, c = parts[1], parts[2]
    if len(parts) == 4 and _a_op(a):
        nb = _nombres_ops(b)
        nc = _nombres_ops(c)
        if len(nb) == 5 and len(nc) == 3 and nb[3] == nc[1]:
            w = _eval(int(nb[0]), nb[1], int(nb[2]))
            if w is not None and str(w) == nc[0]:
                b_dit = f"{nb[0]} {nb[1]} {nb[2]}, {nb[3]} {nb[4]}"
                return _L(f"{pre}{a}, c'est comme {b_dit}.", f"{nb[0]} {nb[1]} {nb[2]} = {w}.",
                          f"{c} = {parts[3]}.")
    if len(parts) == 3:
        if not _a_op(a) and not _a_op(b) and not _a_op(c):
            return _L(f"{pre}{a} = {b}.", f"Ça fait aussi {c}.")
        if _a_op(b) and not _a_op(c):
            lien = "c'est comme" if _a_op(a) else "c'est"
            return _L(f"{pre}{a}, {lien} {b}.", f"Ça fait {c}.")
    lignes = [f"{pre}{a} = {b}."] + [f"Ça fait {x}." for x in parts[2:]]
    return _L(*lignes)


_COUPURES = [
    (r" ; ", ".\n"), (r" : ", ".\n"), (r"(?<=\.) ", "\n"), (r"(?<=[!?]) ", "\n"),
    (r", (donc|puis|ensuite|il reste|ça fait) ", lambda m: ".\n" + m.group(1).capitalize() + " "),
]


def _decouper(ligne: str) -> list[str]:
    for a, b in _COUPURES:
        ligne = re.sub(a, b, ligne)
    out = []
    for l in ligne.split("\n"):
        # « 1 cm = 10 mm, 1 m = 100 cm » : virgule entre deux egalites -> etapes
        morceaux = l.split(", ")
        acc = [morceaux[0]]
        for mo in morceaux[1:]:
            if " = " in acc[-1] and " = " in mo and re.match(r"\d", mo):
                acc[-1] += "."
                acc.append(mo)
            else:
                acc[-1] += ", " + mo
        out.extend(acc)
    return [l.strip() for l in out if l.strip()]


def _verbaliser(l: str) -> str:
    l = fractions(l)
    l = l.replace(" ≈ ", " est proche de ").replace(" < ", " est plus petit que ")
    l = l.replace(" > ", " est plus grand que ").replace(" ≤ ", " est plus petit ou égal à ")
    l = l.replace(" ≥ ", " est plus grand ou égal à ").replace(" → ", ", puis ")
    l = re.sub(r"(?<=\d)\+(?=\d)", " + ", l)
    for s, mot in _OPS.items():
        l = re.sub(rf"(?<!\S){re.escape(s)}(?!\S)", mot, l)
    l = re.sub(r"(?<!\S)=(?!\S)", "égale", l)
    # pause avant un operateur qui suit une quantite avec unite (« 20 euros, plusse 5 euros »)
    unites_mots = "|".join(sorted(MOTS_UNITE, key=len, reverse=True))
    l = re.sub(rf"\b({unites_mots}) ({re.escape(P)}|moins) ", r"\1, \2 ", l)
    l = re.sub(r"(est proche de \d+) et ", r"\1, et ", l)
    return l


def _finir(l: str) -> str:
    l = l.strip().rstrip(",")
    if not l:
        return l
    l = l[0].upper() + l[1:]
    if l[-1] not in ".!?":
        l += "."
    return l


_SYMBOLES = re.compile(r"[=×÷−+<>≤≥≈/→():;€«»\[\]]")


def _singuliers(t: str) -> str:
    return re.sub(r"\b1 (millier|centaine|dizaine|unité)s\b", r"1 \1", t)


def texte_parle(texte: str) -> str:
    """Texte affiche (brut ou nettoye) -> texte PARLE V2 (lignes = etapes)."""
    from nettoyage import nettoyer
    t = accents(nettoyer(texte))
    t = re.sub(r"(?<![\d,])(\d{1,3}) (\d{3})(?![\d])", r"\1\2", t)  # 1 000 -> 1000
    t = _gabarits(unites(_singuliers(t)))
    lignes: list[str] = []
    for bloc in t.split("\n"):
        for l in _decouper(bloc):
            if " = " in l:
                for sous in _equation(l.rstrip(".")).split("\n"):
                    lignes.extend(_decouper(sous))
            else:
                lignes.append(l)
    lignes = [_finir(_verbaliser(l)) for l in lignes]
    lignes = [l for l in lignes if l]
    # lignes trop courtes (« Rappel. », « J'ajoute. ») : collees a la suivante
    fus: list[str] = []
    for l in lignes:
        if fus and fus[-1] in ("Rappel.", "Par exemple."):
            prec = fus.pop()[:-1]
            l = f"{prec}, {l[0].lower() + l[1:] if not l[:2].isupper() else l}"
        fus.append(l)
    return "\n".join(fus)


def symboles_restants(parle: str) -> list[str]:
    return _SYMBOLES.findall(parle)


# Perimetre V2 : corrections lues d'un bloc qui contiennent un signe ou une
# notation mathematique (signe, fraction, unite abregee) ou un mot de gabarit
# ecrit sans accent. Les autres textes gardent le respelling de prod.
_RE_CONCERNE = re.compile(
    rf"[=×÷−+<>≤≥≈→]|\d/\d|\d ({_U_ALT})(?![\w/])|\b(unites|Unites|Resultat|resultat|moitie|entieres|fleche|s'ecrit|apres)\b"
    r"|double du double")


def concerne(texte: str) -> bool:
    return bool(_RE_CONCERNE.search(texte))


def parler_v2(key: str, cat: str, text: str) -> str:
    """Texte prononce V2 d'une cle PILOTE : parole maths si concernee, sinon prod."""
    from respelling import respeller
    if key.startswith("txt:") and concerne(text):
        return texte_parle(text)
    return respeller(key, cat, text)


def cles_parole_v2() -> set[str]:
    """Cles pilotes (fichier designe par KERSKOL_PAROLE_V2). Vide par defaut :
    sans cette variable, le catalogue est STRICTEMENT celui de la prod."""
    import os
    from pathlib import Path
    f = os.environ.get("KERSKOL_PAROLE_V2")
    if not f:
        return set()
    return {l.strip() for l in Path(f).read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.lstrip().startswith("#")}


if __name__ == "__main__":
    import sys
    for s in sys.argv[1:] or ["4 × 4 (unites) = 16 (je pose 6, je retiens 1)"]:
        print(texte_parle(s), "\n---")
