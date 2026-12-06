#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Corrections de maths « pourquoi » (03/12) : styles, comptes, fichiers de cles.

Classe chaque texte de data/voix-corrections-v2.json dans un style (regle sur le
debut du texte, alignee sur frontend/src/domain/calcul/corrections.ts), puis :
  - data/cles_corrections_v2.txt : TOUTES les cles a generer en parole V2 ;
  - data/cles_pilote_pourquoi_v2.txt : une cle reelle par style (ecoute pilote).

Usage : python3 styles_corrections_v2.py [--ecrire] [--tableau]
"""
from __future__ import annotations

import argparse
import re
from collections import OrderedDict
from pathlib import Path

from catalogue import cle_texte, corrections_v2
from parle_maths import texte_parle

_DATA = Path(__file__).resolve().parent / "data"

# (style, motif) : premier motif qui correspond (re.search sur le texte affiche).
STYLES: list[tuple[str, str]] = [
    ("Énoncé corrigé (accent seulement)", r"\?$"),
    ("Table de 2 (double)", r"^2 × \d+, c'est le double de"),
    ("Table de 3 (2 fois et encore 1 fois)", r"^3 × \d+, c'est 2 fois"),
    ("Table de 4 (double du double)", r"^4 × \d+, c'est le double du double"),
    ("Table de 5 (moitié de 10 fois)", r"^5 × \d+, c'est la moitié de 10"),
    ("Tables de 6 et 8 (double de 3 fois / 4 fois)", r"^[68] × \d+, c'est le double de [34] ×"),
    ("Table de 7 (5 fois et 2 fois)", r"^7 × \d+, c'est 5 fois"),
    ("Table de 9 (10 fois moins 1 fois)", r"^9 × \d+, c'est 10 fois"),
    ("Combien de fois t dans p", r"^On cherche combien de fois il faut prendre"),
    ("Commutativité", r"^On peut changer l'ordre"),
    ("Tables × dizaines (70 × 8, 7 × 80)", r"^\d+0, c'est \d+ dizaines?\. \d+ × \d+, c'est \d+ fois"),
    ("× 10", r"^\d+ × 10, c'est \d+ dizaines?\."),
    ("× 100", r"^\d+ × 100, c'est \d+ centaines?\."),
    ("× 20 et × 50", r"^\d+ × (20|50), c'est"),
    ("Double", r"^Le double(, c'est 2 fois| de \d+, c'est)"),
    ("Moitié", r"^La moitié de \d+, c'est \d+ partagé"),
    ("Doubles et presque doubles", r"^\d+ \+ \d+, c'est (le|presque un) double"),
    ("Addition simple (partir du plus grand)", r"^Je pars du plus grand"),
    ("Passage par 10", r"^On passe par 10|^Pour aller de \d+ à 10, il faut"),
    ("Terme manquant (addition à trou)", r"^On cherche ce qu'il faut ajouter"),
    ("Ajouter / enlever des dizaines entières", r"^\d+, c'est \d+ dizaines?\. \d+, c'est"),
    ("+ 9, + 19, − 9", r"^\d+, c'est 1 de moins que"),
    ("Ordre de grandeur (approximation)", r"^On arrondit"),
    ("Complément à 10", r"^Pour aller de \d+ à 10, on cherche"),
    ("Complément à 100 / 1000 (dizaines ou centaines entières)", r"^\d+, c'est \d+ (dizaines?|centaines?), et \d+, c'est 10"),
    ("Complément à 100 / 1000 (par la dizaine suivante)", r"^On cherche ce qui manque pour aller"),
    ("Complément à la dizaine / centaine / millier au-dessus", r"juste au-dessus de"),
    ("Division exacte", r"^Pour calculer \d+ ÷"),
    ("Division avec reste", r"^On cherche combien de fois \d+ il y a dans"),
    ("Addition posée", r"^On additionne colonne par colonne"),
    ("Soustraction posée", r"^On soustrait colonne par colonne"),
    ("Multiplication posée", r"^On multiplie chaque chiffre"),
    ("Écrire un nombre dicté en lettres", r"ça s'écrit \d+\.$"),
    ("Décomposer par rang", r"^Chaque chiffre a sa place"),
    ("Valeur d'un chiffre", r"^Dans \d+, le chiffre des"),
    ("Nombre de dizaines / centaines entières", r"entières, ce sont les paquets|^On change [\d ]+ € en billets"),
    ("Comparer deux nombres / deux prix", r"(ont tous les deux \d+ chiffres|en a \d+\. Le nombre|c'est le même nombre|n'ont qu'un chiffre)"),
    ("Le plus grand d'une liste", r"^On compare d'abord le nombre de chiffres"),
    ("Centaine juste en dessous (encadrer)", r"juste en dessous de"),
    ("Nombre juste avant / après", r"^Le nombre juste (avant|après)"),
    ("Suite de 10 en 10, de 100 en 100", r"^(Ajouter|Enlever) \d+, c'est"),
    ("Droite graduée", r"^D'une graduation"),
    ("Comparer deux mesures (conversion puis comparaison)", r"^Pour comparer, on met"),
    ("Problème de mesures (convertir puis calculer)", r"^On met tout dans la même unité|^Il y a \d+ fois \d+ \w+ : on fait"),
    ("Heures en minutes", r"^\d+ h 30, c'est|^1 h, c'est 60 min|^1 h = 60 min\. \d+ h, c'est"),
    ("Conversion (grande unité vers petite)", r"^1 [^\s,]+(?: [^\s,]+)?(?: =|, c'est) [\d ]+ \S+\. |^Il n'y a rien à calculer"),
    ("Conversion (petite unité vers grande)", r"^[\d ]+ \S+ = 1 \S+\. On cherche combien"),
    ("Choisir l'unité", r"Donc on mesure en"),
    ("Lire l'heure", r"^La petite aiguille"),
    ("Heure de l'après-midi (24 h / 12 h)", r"^(Le cadran|Une journée)"),
    ("Durée entre deux heures", r"il s'écoule"),
    ("Heure d'arrivée sur l'horloge", r"^On avance l'horloge"),
    ("Lire une règle, une balance, un verre", r"^(On place le 0|L'aiguille montre|On lit le trait)"),
    ("Fraction : nommer", r"^La figure est partagée"),
    ("Fraction : colorier", r"^Pour \d+/\d+, on partage"),
    ("Fraction : comparer à 1", r"c'est toutes les parts"),
    ("Fraction d'une quantité", r"c'est une part quand on partage"),
    ("Problème : réunir / ajouter", r"^On (réunit les deux|en ajoute, donc)"),
    ("Problème : retirer", r"^On en enlève, donc"),
    ("Problème : de plus / de moins", r"^C'est (autant que|\d+ de moins)"),
    ("Problème : combien au début (avant = fin − reçu)", r"^Au début, il y en avait [\d ]+ de moins"),
    ("Problème : combien au début (au début = reste + donné)", r"^Au début, il y en avait plus"),
    ("Problème : groupes (multiplication)", r"(groupes de [\d ]+, c'est|fois plus que)"),
    ("Problème : partage en parts égales", r"^On partage [\d ]+ en"),
    ("Problème : paquets (combien de fois)", r"^On fait des paquets"),
    ("Monnaie : composer une somme", r"^Il faut faire exactement"),
    ("Monnaie : rendre", r"^On donne [\d ]+ € pour payer"),
    ("Deux étapes (groupes puis ajout / retrait)", r"^D'abord, [\d ]+ groupes"),
    ("Deux étapes (réunir puis enlever / partager)", r"^D'abord, on réunit"),
    ("Deux étapes avec argent (prix total, reste)", r"^D'abord, (le prix total|tout ce qui est dépensé)"),
]
_RX = [(s, re.compile(m)) for s, m in STYLES]


def style_de(texte: str) -> str:
    for s, rx in _RX:
        if rx.search(texte):
            return s
    return "?"


def classer() -> "OrderedDict[str, list[str]]":
    par: "OrderedDict[str, list[str]]" = OrderedDict((s, []) for s, _ in STYLES)
    par["?"] = []
    vus = set()
    for e in corrections_v2():
        k = cle_texte(e["texte"])
        if k in vus:
            continue
        vus.add(k)
        par[style_de(e["texte"])].append(e["texte"])
    return par


def ecrire_fichiers(par) -> None:
    toutes = [cle_texte(t) for ts in par.values() for t in ts]
    (_DATA / "cles_corrections_v2.txt").write_text(
        "# Corrections de maths « pourquoi » (03/12) : TOUTES les cles a generer en parole V2.\n"
        "# KERSKOL_PAROLE_V2=<ce fichier>. Regenerer : python3 styles_corrections_v2.py --ecrire\n"
        + "\n".join(toutes) + "\n", encoding="utf-8")
    lignes = ["# PILOTE corrections « pourquoi » (03/12) : une correction reelle par style.",
              "# KERSKOL_PAROLE_V2=<ce fichier>. Regenerer : python3 styles_corrections_v2.py --ecrire"]
    for s, ts in par.items():
        if ts and s != "?":
            # exemple median (ni le plus court ni le plus long)
            t = sorted(ts, key=len)[len(ts) // 2]
            lignes += [f"# {s}", cle_texte(t)]
    (_DATA / "cles_pilote_pourquoi_v2.txt").write_text("\n".join(lignes) + "\n", encoding="utf-8")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--ecrire", action="store_true")
    ap.add_argument("--tableau", action="store_true")
    a = ap.parse_args()
    par = classer()
    if a.ecrire:
        ecrire_fichiers(par)
    for s, ts in par.items():
        if not ts:
            continue
        if a.tableau:
            t = sorted(ts, key=len)[len(ts) // 2]
            dit = texte_parle(t).replace("\n", " / ")
            print(f"| {s} | {len(ts)} | {t} | {dit} |")
        else:
            print(f"{len(ts):5d}  {s}")
    print("total :", sum(len(t) for t in par.values()))
