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
2. (03/12) les corrections sont ecrites en phrases « pourquoi » des le front
   (corrections.ts) : plus de gabarit ici, le texte parle suit le texte affiche ;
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

from nombres_fr import NOMS_FEMININS, au_feminin, grand_nombre_en_lettres, nombre_en_lettres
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
# 4. gabarits : SUPPRIMES le 03/12. Les corrections sont desormais ecrites en
#    phrases courtes des le front (frontend/src/domain/calcul/corrections.ts :
#    l'idee, puis une etape par phrase, puis « Donc ... », au plus un « = » par
#    phrase). Le texte parle = le texte affiche, signes dits en lettres, une
#    phrase par ligne : la passe generique ci-dessous suffit.
# --------------------------------------------------------------------------- #


def _L(*lignes: str) -> str:
    return "\n".join(lignes)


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
    t = unites(_singuliers(t))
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
    r"|double du double|\bDonc\b.*\d")


def concerne(texte: str) -> bool:
    return bool(_RE_CONCERNE.search(texte))


_RE_MILLIERS = re.compile(r"(?<![\d,.])(\d{4,6})(?!\d|,\d)")


def milliers_en_lettres(t: str) -> str:
    """Nombres de 1000 a 999 999 ecrits en lettres (« 7348 » -> « sept mille
    trois cent quarante-huit »). Le moteur saute souvent « mille » quand il lit
    des chiffres (05/12 : 31 corrections refusees apres 4 graines, confirme par
    deux ASR differents : 9200 dit « neuf cent vingt », 7348 « sept cent
    trente-quarante-huit »)."""
    def _mot(m: re.Match) -> str:
        mot = grand_nombre_en_lettres(int(m.group(1)))
        debut = m.start() == 0 or m.string[m.start() - 1] == "\n"
        return mot[0].upper() + mot[1:] if debut else mot
    return _RE_MILLIERS.sub(_mot, t)


_FEM_ALT = "|".join(sorted(NOMS_FEMININS, key=len, reverse=True))
# chiffres : « 1 centaine », « 21 unités » (pas « 1,5 heure », pas « D1 et »)
_RE_FEM_CHIFFRES = re.compile(rf"(?<![\w,.])(\d{{1,6}}) (?=(?:{_FEM_ALT})\b)")
# deja en lettres (milliers_en_lettres) : « deux mille un unités »
_RE_FEM_LETTRES = re.compile(
    rf"\b(mille|cent|vingt|trente|quarante|cinquante|soixante|quatre-vingt)( et |-| )un (?=(?:{_FEM_ALT})\b)")


def feminins(t: str) -> str:
    """Accord au feminin dans le texte PARLE (05/12, retour de Manu : « Un
    centaine... une centaine ! »). « 1 centaine » -> « une centaine »,
    « 21 unités » -> « vingt et une unités », « 1 fois 7 » -> « une fois 7 »,
    « deux mille un unités » -> « deux mille une unités ». Les nombres qui ne
    finissent pas par « un » (11, 71, 91, 111...) et les noms masculins
    (euro, mètre, kilo, litre, millier, jour...) restent tels quels. Le texte
    AFFICHE ne change pas."""
    def _chiffres(m: re.Match) -> str:
        n = int(m.group(1))
        mot = au_feminin(grand_nombre_en_lettres(n))
        if not mot.endswith("une"):
            return m.group(0)
        debut = m.start() == 0 or m.string[m.start() - 1] == "\n"
        return (mot[0].upper() + mot[1:] if debut else mot) + " "
    t = _RE_FEM_CHIFFRES.sub(_chiffres, t)
    return _RE_FEM_LETTRES.sub(lambda m: f"{m.group(1)}{m.group(2)}une ", t)


def parler_v2(key: str, cat: str, text: str) -> str:
    """Texte prononce V2 d'une cle PILOTE : parole maths si concernee, sinon prod.

    Option A (decision du 05/12) : pour TOUTES les corrections V2 (cles txt:),
    les nombres de 1000 a 999 999 sont dits en lettres. Sans nombre >= 1000 le
    texte est strictement inchange (meme hash, clip deja valide conserve).
    05/12 : « un » accorde au feminin devant un nom feminin (feminins)."""
    from respelling import respeller
    if key.startswith("txt:"):
        t = texte_parle(text) if concerne(text) else respeller(key, cat, text)
        return feminins(milliers_en_lettres(t))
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
