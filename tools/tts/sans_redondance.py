#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Corrections « sans redondance » (06/12) : cles a generer.

Lit data/voix-corrections-v2.json (ecrit par le front :
`VOIX_WRITE_SR=1 npx vitest run src/lib/voix/sansRedondance.test.ts`), entrees
du lot « sans-redondance », puis :
  - les ajoute a la source du catalogue (catalogue.CORRECTIONS_V2,
    corrections-v2-textes.json) si absentes : rien n'est retire ;
  - ecrit data/cles_sans_redondance.txt (KERSKOL_PAROLE_V2 de la generation) ;
  - verifie que toutes les cles sont dans le catalogue de generation.

Usage : python3 sans_redondance.py [--ecrire] [--lot LOT --cles FICHIER --titre TEXTE]
  (10/12 : meme outil pour le lot « valeur-chiffre-court », voir README)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

import catalogue
from catalogue import cle_texte

_DATA = Path(__file__).resolve().parent / "data"
LOT = "sans-redondance"
LISTE = _DATA / "voix-corrections-v2.json"
CLES = _DATA / "cles_sans_redondance.txt"


TITRE = "Corrections sans redondance (06/12, « Dans 7405 il y a de la redondance à fond ») : textes changes."


def entrees(lot: str = LOT) -> list[dict]:
    return [e for e in json.loads(LISTE.read_text(encoding="utf-8")) if e.get("lot") == lot]


def ecrire(lot: list[dict], cles_path: Path = CLES, nom_lot: str = LOT, titre: str = TITRE) -> None:
    src = Path(catalogue.CORRECTIONS_V2)
    base = json.loads(src.read_text(encoding="utf-8"))
    connus = {cle_texte(e["texte"]) for e in base}
    ajout = [e for e in lot if cle_texte(e["texte"]) not in connus]
    src.write_text(json.dumps(base + ajout, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{src.name} : {len(base)} -> {len(base) + len(ajout)} textes")
    cles = list(dict.fromkeys(cle_texte(e["texte"]) for e in lot))
    opts = "" if nom_lot == LOT else f" --lot {nom_lot} --cles data/{cles_path.name}"
    cles_path.write_text(
        f"# {titre}\n"
        f"# Source : data/voix-corrections-v2.json (lot {nom_lot}). Regenerer : python3 sans_redondance.py --ecrire{opts}\n"
        + "".join(k + "\n" for k in cles), encoding="utf-8")
    print(f"{cles_path.name} : {len(cles)} cles")


def verifier(cles_path: Path = CLES) -> bool:
    os.environ["KERSKOL_PAROLE_V2"] = str(cles_path)
    cles = [l.strip() for l in cles_path.read_text(encoding="utf-8").splitlines() if l.startswith("txt:")]
    presentes = {c["key"] for c in catalogue.construire()}
    manque = [k for k in cles if k not in presentes]
    print(f"catalogue de generation : {len(cles) - len(manque)}/{len(cles)} cles presentes")
    return not manque


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--ecrire", action="store_true")
    ap.add_argument("--lot", default=LOT)
    ap.add_argument("--cles", type=Path, default=CLES, help="fichier de cles (relatif a tools/tts)")
    ap.add_argument("--titre", default=TITRE)
    a = ap.parse_args()
    cles_path = a.cles if a.cles.is_absolute() else Path(__file__).resolve().parent / a.cles
    if a.ecrire:
        ecrire(entrees(a.lot), cles_path, a.lot, a.titre)
    sys.exit(0 if verifier(cles_path) else 1)
