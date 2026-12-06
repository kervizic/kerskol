#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Textes v3, lot 1 (06/12) : fichiers de cles a generer + comptes.

Lit data/voix-corrections-v2.json (ecrit par le front :
`VOIX_WRITE_V3=1 npx vitest run src/lib/voix/textesV3Lot1.test.ts`), chaque
entree portant un champ « lot », et ecrit au format de cles_corrections_v2.txt :
  - data/cles_textes_v3_lot1.txt   : textes reecrits du lot 1 (nouveaux + modifies) ;
  - data/cles_sons_manquants.txt   : les sons manquants de SONS-MANQUANTS.md ;
  - data/cles_v3_lot1_tout.txt     : les deux (valeur de KERSKOL_PAROLE_V2 a la
                                     generation, gen_textes_v3_lot1.cmd).
Ordre : textes fixes (indices, explications, consignes, messages) d'abord, puis
les corrections de maths.

Comptes : cles, phrases uniques (le generateur synthetise une phrase par ligne
du texte PARLE V2 et reutilise les phrases deja faites), duree estimee.

Usage : python3 textes_v3_lot1.py [--ecrire] [--verifier] [--fusionner-source]
  --verifier         : verifie que le catalogue de generation (catalogue.construire,
                       en parole V2) contient les 374 cles ; code 1 sinon.
  --fusionner-source : si catalogue.CORRECTIONS_V2 n'est PAS voix-corrections-v2.json
                       (branche voix-une-feminin : source figee
                       corrections-v2-textes.json), y ajoute les textes du lot 1
                       et des sons manquants absents. Sans effet sinon.
"""
from __future__ import annotations

import argparse
import os
import tempfile
from pathlib import Path

import json
import sys

import catalogue
from catalogue import cle_texte

_DATA = Path(__file__).resolve().parent / "data"
SORTIES = {
    "v3-lot1": (_DATA / "cles_textes_v3_lot1.txt",
                "# Textes v3, lot 1 (06/12) : textes reecrits (÷ 10 / ÷ 100, indices, textes faux,\n"
                "# styles B, classements CE2, ecriture apres erreur, « ça »). Cles a generer en parole V2.\n"
                "# Source : data/voix-corrections-v2.json (lot v3-lot1). Regenerer : python3 textes_v3_lot1.py --ecrire\n"),
    "sons-manquants": (_DATA / "cles_sons_manquants.txt",
                       "# Sons manquants du correctif 2 (.livrables-phase3/SONS-MANQUANTS.md) : textes affiches et lus sans son.\n"
                       "# Source : data/voix-corrections-v2.json (lot sons-manquants). Regenerer : python3 textes_v3_lot1.py --ecrire\n"),
}
SEC_PAR_CLIP = (45, 60)  # mesure de Manu sur la carte (clip complet, controles compris)


LISTE = _DATA / "voix-corrections-v2.json"  # ecrite par le front (VOIX_WRITE_V3=1)
TOUT = _DATA / "cles_v3_lot1_tout.txt"


def _liste_lot() -> list[dict]:
    return json.loads(LISTE.read_text(encoding="utf-8")) if LISTE.exists() else []


def fusionner_source() -> int:
    """Ajoute les textes du lot a la source du catalogue si elle est distincte."""
    src = Path(catalogue.CORRECTIONS_V2)
    if src.resolve() == LISTE.resolve():
        print(f"source du catalogue = {LISTE.name} : rien a fusionner")
        return 0
    base = json.loads(src.read_text(encoding="utf-8")) if src.exists() else []
    connus = {cle_texte(e["texte"]) for e in base}
    ajout = [e for e in _liste_lot() if e.get("lot") in SORTIES and cle_texte(e["texte"]) not in connus]
    src.write_text(json.dumps(base + ajout, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{src.name} : {len(ajout)} texte(s) ajoute(s)")
    return len(ajout)


def verifier() -> bool:
    """Toutes les cles du lot sont-elles dans le catalogue de generation ?"""
    os.environ["KERSKOL_PAROLE_V2"] = str(TOUT)
    cles = [l.strip() for l in TOUT.read_text(encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
    presentes = {c["key"] for c in catalogue.construire()}
    manque = [k for k in cles if k not in presentes]
    print(f"catalogue de generation : {len(cles) - len(manque)}/{len(cles)} cles presentes")
    if manque:
        print("ABSENTES (lancer --fusionner-source ?) : " + ", ".join(manque[:10]))
    return not manque


def _ordre(e: dict) -> tuple:
    return (1 if e.get("matiere") == "MA" and e.get("kind") == "correction" else 0,)


def lots() -> dict[str, list[dict]]:
    par: dict[str, list[dict]] = {k: [] for k in SORTIES}
    for e in _liste_lot():
        if e.get("lot") in par:
            par[e["lot"]].append(e)
    return {k: sorted(v, key=_ordre) for k, v in par.items()}


def phrases(entrees: list[dict], cles: set[str]) -> list[str]:
    """Phrases synthetisees (lignes du texte parle V2) pour ces entrees."""
    from parle_maths import parler_v2
    out = []
    for e in entrees:
        k = cle_texte(e["texte"])
        out += [l.strip() for l in parler_v2(k, e.get("cat", "enonce"), e["texte"]).split("\n") if l.strip()]
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ecrire", action="store_true", help="ecrit les fichiers de cles")
    ap.add_argument("--verifier", action="store_true", help="cles presentes dans le catalogue ?")
    ap.add_argument("--fusionner-source", action="store_true", help="ajoute le lot a la source du catalogue")
    a = ap.parse_args()
    if a.fusionner_source:
        fusionner_source()
    if a.verifier:
        sys.exit(0 if verifier() else 1)
    par = lots()
    total_cles = 0
    toutes_phrases: set[str] = set()
    for lot, entrees in par.items():
        chemin, entete = SORTIES[lot]
        cles = list(dict.fromkeys(cle_texte(e["texte"]) for e in entrees))
        # parler_v2 n'applique la parole V2 qu'aux cles de KERSKOL_PAROLE_V2 :
        # on la simule sur ces cles pour compter les phrases dites.
        with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as f:
            f.write("\n".join(cles))
        os.environ["KERSKOL_PAROLE_V2"] = f.name
        ph = phrases(entrees, set(cles))
        os.unlink(f.name)
        uniques = set(ph)
        toutes_phrases |= uniques
        total_cles += len(cles)
        lo, hi = (len(cles) * s / 60 for s in SEC_PAR_CLIP)
        print(f"{lot:15s} {len(cles):4d} cles, {len(ph):4d} phrases dites, {len(uniques):4d} phrases uniques, "
              f"~{lo:.0f}-{hi:.0f} min de carte")
        if a.ecrire:
            chemin.write_text(entete + "".join(k + "\n" for k in cles), encoding="utf-8")
            print(f"  -> {chemin.relative_to(_DATA.parent.parent.parent)}")
    if a.ecrire:
        tout = _DATA / "cles_v3_lot1_tout.txt"
        lignes = [l for lot in SORTIES for l in SORTIES[lot][0].read_text(encoding="utf-8").splitlines()
                  if l.strip() and not l.startswith("#")]
        tout.write_text("# Textes v3 lot 1 + sons manquants (KERSKOL_PAROLE_V2 de gen_textes_v3_lot1.cmd).\n"
                        + "".join(k + "\n" for k in dict.fromkeys(lignes)), encoding="utf-8")
        print(f"  -> {tout.relative_to(_DATA.parent.parent.parent)}")
    lo, hi = (total_cles * s / 3600 for s in SEC_PAR_CLIP)
    print(f"{'TOTAL':15s} {total_cles:4d} cles, {len(toutes_phrases):4d} phrases uniques, ~{lo:.1f}-{hi:.1f} h de carte")


if __name__ == "__main__":
    main()
