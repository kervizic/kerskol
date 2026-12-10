#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Questions-plus, lot 1 (09/12) : fichier de cles a generer + comptes.

Lit data/voix-corrections-v2.json (ecrit par le front :
`VOIX_WRITE_QP1=1 npx vitest run src/lib/voix/questionsPlusLot1.test.ts`),
entrees « lot: questions-plus-lot1 » (enonces, choix, explications des 64
nouvelles questions DROITS + CHAINES qui n'ont pas encore de son), et ecrit
data/cles_questions_plus_lot1.txt : ces cles txt:, puis les 2 morceaux
prioritaires de SONS-A-FAIRE.md (frag:virgule, frag:reste ; catalogue.FRAGMENTS_MANUELS).
C'est aussi la valeur de KERSKOL_PAROLE_V2 a la generation (comme les lots v3).

Usage : python3 questions_plus_lot1.py [--ecrire] [--fusionner-source] [--verifier]
  --ecrire           : ecrit data/cles_questions_plus_lot1.txt ;
  --fusionner-source : ajoute les textes du lot a catalogue.CORRECTIONS_V2 (source
                       du catalogue de generation en parole V2), sans doublon ;
  --verifier         : toutes les cles sont-elles dans le catalogue de generation ? (code 1 sinon)
"""
from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

import catalogue
from catalogue import cle_texte

LOT = "questions-plus-lot1"
_DATA = Path(__file__).resolve().parent / "data"
LISTE = _DATA / "voix-corrections-v2.json"
CLES = _DATA / "cles_questions_plus_lot1.txt"
FRAGS = list(catalogue.FRAGMENTS_MANUELS)  # frag:virgule, frag:reste
SEC_PAR_CLIP = (45, 60)  # mesure de Manu sur la carte (clip complet, controles compris)


# Les fonctions prennent le lot en parametre (defaut : lot 1) : questions_plus_lot2.py
# les reutilise telles quelles.
def entrees(lot: str = LOT) -> list[dict]:
    return [e for e in json.loads(LISTE.read_text(encoding="utf-8")) if e.get("lot") == lot]


def cles(lot: str = LOT, frags: list[str] | None = None) -> list[str]:
    return list(dict.fromkeys([cle_texte(e["texte"]) for e in entrees(lot)] + (FRAGS if frags is None else frags)))


def fusionner_source(lot: str = LOT) -> int:
    src = Path(catalogue.CORRECTIONS_V2)
    base = json.loads(src.read_text(encoding="utf-8")) if src.exists() else []
    connus = {cle_texte(e["texte"]) for e in base}
    ajout = [{k: e[k] for k in ("texte", "cat", "matiere", "kind", "lot")} for e in entrees(lot)
             if cle_texte(e["texte"]) not in connus]
    src.write_text(json.dumps(base + ajout, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{src.name} : {len(ajout)} texte(s) ajoute(s)")
    return len(ajout)


def verifier(cles_path: Path = CLES) -> bool:
    os.environ["KERSKOL_PAROLE_V2"] = str(cles_path)
    voulues = [l.strip() for l in cles_path.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
    presentes = {c["key"] for c in catalogue.construire()}
    manque = [k for k in voulues if k not in presentes]
    print(f"catalogue de generation : {len(voulues) - len(manque)}/{len(voulues)} cles presentes")
    if manque:
        print("ABSENTES (lancer --fusionner-source ?) : " + ", ".join(manque[:10]))
    return not manque


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ecrire", action="store_true")
    ap.add_argument("--fusionner-source", action="store_true")
    ap.add_argument("--verifier", action="store_true")
    a = ap.parse_args()
    if a.fusionner_source:
        fusionner_source()
    if a.ecrire:
        CLES.write_text("# Questions-plus lot 1 (09/12) : EMC.REPUBLIQUE.DROITS + QM.VIVANT.CHAINES (enonces, choix,\n"
                        "# explications sans son), puis frag:virgule et frag:reste (SONS-A-FAIRE.md).\n"
                        "# Source : data/voix-corrections-v2.json (lot questions-plus-lot1). Regenerer : python3 questions_plus_lot1.py --ecrire\n"
                        + "".join(k + "\n" for k in cles()), encoding="utf-8")
        print(f"-> {CLES.name}")
    if a.verifier:
        sys.exit(0 if verifier() else 1)
    n = len(cles())
    par = {}
    for e in entrees():
        par[e["kind"]] = par.get(e["kind"], 0) + 1
    lo, hi = (n * s / 3600 for s in SEC_PAR_CLIP)
    print(f"{LOT} : {n} cles ({', '.join(f'{k} {v}' for k, v in sorted(par.items()))}, fragments {len(FRAGS)}), ~{lo:.1f}-{hi:.1f} h de carte")


if __name__ == "__main__":
    main()
