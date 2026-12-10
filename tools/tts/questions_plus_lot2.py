#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Questions-plus, lot 2 (10/12) : fichier de cles a generer + comptes.

Le reste de « Vivre ensemble » (14 notions EMC CE2, 442 questions). Meme
fonctionnement que questions_plus_lot1.py (dont on reutilise les fonctions) :
lit data/voix-corrections-v2.json (ecrit par le front :
`VOIX_WRITE_QP2=1 npx vitest run src/lib/voix/questionsPlusLot2.test.ts`),
entrees « lot: questions-plus-lot2 », et ecrit data/cles_questions_plus_lot2.txt.
Pas de fragment dans ce lot. C'est la valeur de KERSKOL_PAROLE_V2 a la generation.

Usage : python3 questions_plus_lot2.py [--ecrire] [--fusionner-source] [--verifier]
"""
from __future__ import annotations

import argparse
import sys

import questions_plus_lot1 as q1

LOT = "questions-plus-lot2"
CLES = q1._DATA / "cles_questions_plus_lot2.txt"
SEC_PAR_CLIP = (22, 48)  # mesure lot 1 (generation seule) / prevision COMPTE.md (controles compris)


def cles() -> list[str]:
    return q1.cles(LOT, frags=[])


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ecrire", action="store_true")
    ap.add_argument("--fusionner-source", action="store_true")
    ap.add_argument("--verifier", action="store_true")
    a = ap.parse_args()
    if a.fusionner_source:
        q1.fusionner_source(LOT)
    if a.ecrire:
        CLES.write_text("# Questions-plus lot 2 (10/12) : le reste de Vivre ensemble (14 notions EMC CE2 ;\n"
                        "# enonces, choix, explications sans son).\n"
                        "# Source : data/voix-corrections-v2.json (lot questions-plus-lot2). Regenerer : python3 questions_plus_lot2.py --ecrire\n"
                        + "".join(k + "\n" for k in cles()), encoding="utf-8")
        print(f"-> {CLES.name}")
    if a.verifier:
        sys.exit(0 if q1.verifier(CLES) else 1)
    n = len(cles())
    par: dict[str, int] = {}
    for e in q1.entrees(LOT):
        par[e["kind"]] = par.get(e["kind"], 0) + 1
    lo, hi = (n * s / 3600 for s in SEC_PAR_CLIP)
    print(f"{LOT} : {n} cles ({', '.join(f'{k} {v}' for k, v in sorted(par.items()))}), ~{lo:.1f}-{hi:.1f} h de carte")


if __name__ == "__main__":
    main()
