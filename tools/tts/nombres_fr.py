#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verbalisation des nombres en francais (0..10000) pour la synthese vocale.

Sert UNIQUEMENT a produire le TEXTE a synthetiser pour chaque clip "nombre".
La decomposition d'un nombre en sequence de clips (cote client) vit dans le
front (frontend/src/lib/voix/verbalize.ts) et NE depend PAS de l'orthographe :
les deux cotes doivent seulement s'accorder sur QUELS clips atomiques existent
(0..999 et les milliers 1000,2000..10000), ce qui est garanti par ce module.

Orthographe (rectifications 1990 NON appliquees : graphie classique attendue a
l'ecole) : "quatre-vingts" / "quatre-vingt-un", "deux cents" / "deux cent un",
"soixante et onze", "mille" invariable.
"""
from __future__ import annotations

_UNITES = [
    "zero", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit",
    "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize",
    "dix-sept", "dix-huit", "dix-neuf",
]
# accents poses explicitement (source ASCII-safe volontaire)
_UNITES[0] = "zéro"  # zéro

_DIZAINES = {2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante",
             6: "soixante", 8: "quatre-vingt"}


def _deux_chiffres(n: int) -> str:
    """0..99."""
    if n < 20:
        return _UNITES[n]
    d, u = divmod(n, 10)
    if d == 7 or d == 9:
        base = "soixante" if d == 7 else "quatre-vingt"
        reste = 10 + u  # 10..19
        if d == 7 and u == 1:
            return "soixante et onze"
        return f"{base}-{_UNITES[reste]}"
    mot = _DIZAINES[d]
    if u == 0:
        return "quatre-vingts" if d == 8 else mot
    if u == 1 and d in (2, 3, 4, 5, 6):
        return f"{mot} et un"
    return f"{mot}-{_UNITES[u]}"


def _trois_chiffres(n: int) -> str:
    """0..999."""
    c, r = divmod(n, 100)
    if c == 0:
        return _deux_chiffres(r)
    cent = "cent" if c == 1 else f"{_UNITES[c]} cent"
    if r == 0:
        return cent + ("s" if c > 1 else "")
    return f"{cent} {_deux_chiffres(r)}"


def nombre_en_lettres(n: int) -> str:
    """0..10000 en toutes lettres (francais)."""
    if n < 0 or n > 10000:
        raise ValueError(f"hors plage 0..10000 : {n}")
    if n < 1000:
        return _trois_chiffres(n)
    m, r = divmod(n, 1000)
    mille = "mille" if m == 1 else f"{_trois_chiffres(m)} mille"
    return mille if r == 0 else f"{mille} {_trois_chiffres(r)}"


def grand_nombre_en_lettres(n: int) -> str:
    """0..999 999 en toutes lettres. Sert au texte PRONONCE des corrections dont
    le moteur lit mal les milliers ecrits en chiffres (« 7348 » dit « sept cent
    trente-quarante-huit », ASR whisper + wav2vec2 du 05/12) et a l'ASR.
    NE PAS utiliser dans toks() (parite stricte avec toks.ts : 0..10000)."""
    if n < 0 or n > 999_999:
        raise ValueError(f"hors plage 0..999999 : {n}")
    if n < 1000:
        return _trois_chiffres(n)
    m, r = divmod(n, 1000)
    # multiplicateur de « mille » : « quatre-vingt mille », « deux cent mille »
    mot = _trois_chiffres(m)
    if mot.endswith(("vingts", "cents")):
        mot = mot[:-1]
    mille = "mille" if m == 1 else f"{mot} mille"
    return mille if r == 0 else f"{mille} {_trois_chiffres(r)}"


# --- accord au feminin (05/12) --------------------------------------------- #
# Retour de Manu (c1s33-v1/6da64a7539b81125 : « 7 milliers, 1 centaine ») : le
# moteur lit « 1 » « un » devant un nom FEMININ. Dans le texte PARLE, un nombre
# qui finit par « un » (1, 21, 31... 61, 81, 101, 1001 ; jamais 11, 71, 91 qui
# finissent par « onze ») se dit au feminin devant ces noms. Liste relevee sur
# les textes reels du catalogue + noms frequents des enonces. Partagee avec
# l'ASR (asr_parole_v2 : « un » entendu devant l'un de ces noms = refus).
NOMS_FEMININS = frozenset(
    m for base in (
        "centaine", "dizaine", "unité", "unite", "heure", "minute", "seconde", "fois",
        "part", "graduation", "pièce", "colonne", "retenue", "étape", "case", "ligne",
        "fraction", "moitié", "semaine", "journée", "année", "tonne", "page", "bille",
        "pomme", "fleur", "carte", "voiture", "boîte", "bouteille", "personne", "fille",
        "classe", "équipe", "rangée", "table", "règle", "image", "étoile", "perle",
        "orange", "poire", "fraise", "cerise", "tomate", "salade", "tarte", "crêpe",
        "assiette", "chaise", "maison", "école", "chose", "question",
        "réponse", "erreur", "lettre", "syllabe", "phrase", "dent", "main", "patte",
        "roue", "porte", "fenêtre", "boule", "bougie", "brique", "photo", "histoire",
    )
    for m in (base, base if base.endswith(("s", "x")) else base + "s")
)


def au_feminin(lettres: str) -> str:
    """« vingt et un » -> « vingt et une », « mille un » -> « mille une ».
    Inchange si le nombre ne finit pas par « un » (« soixante et onze »)."""
    if lettres == "un" or lettres.endswith((" un", "-un")):
        return lettres + "e"
    return lettres


# --- cles logiques (identiques cote front) --------------------------------- #
def cle_nombre(n: int) -> str:
    return f"num:{n}"


def decomposer(n: int) -> list[str]:
    """Nombre -> sequence de cles de clips atomiques (doit refleter verbalize.ts)."""
    if n < 1000:
        return [cle_nombre(n)]
    milliers = (n // 1000) * 1000
    reste = n % 1000
    out = [cle_nombre(milliers)]
    if reste:
        out.append(cle_nombre(reste))
    return out


def nombres_atomiques() -> list[int]:
    """Tous les nombres necessitant un clip : 0..999 + milliers 1000..10000."""
    return list(range(0, 1000)) + [1000 * k for k in range(1, 11)]


if __name__ == "__main__":
    for x in [0, 1, 17, 21, 27, 71, 80, 81, 90, 91, 100, 200, 201, 534,
              999, 1000, 2000, 2534, 10000]:
        print(f"{x:5d} -> {nombre_en_lettres(x)}   decomp={decomposer(x)}")
