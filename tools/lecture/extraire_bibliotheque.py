#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Synchronise tools/lecture/extraits.json avec la Bibliotheque du front
(frontend/src/domain/francais/bibliotheque.ts) : ajoute les textes manquants
avec leur corps EXACT (texte affiche a l'enfant), sans toucher aux extraits
deja presents.

Ordre d'ajout : CE2, puis CE1, puis CM1 (ordre de generation de la voix).

Usage :
    python3 tools/lecture/extraire_bibliotheque.py           # ajoute les manquants
    python3 tools/lecture/extraire_bibliotheque.py --check   # verifie seulement
"""
import argparse
import json
import os
import re
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
TS = os.path.join(RACINE, "frontend", "src", "domain", "francais", "bibliotheque.ts")
EXTRAITS = os.path.join(ICI, "extraits.json")
ORDRE_CLASSES = ("CE2", "CE1", "CM1")
LICENCE_VOIX = "voix de synthese C1_s33 (Apache 2.0) ; texte domaine public"

# Chaine TS entre guillemets doubles (echappements JSON-compatibles).
_STR = r'"(?:[^"\\]|\\.)*"'


def _champ(bloc, nom):
    m = re.search(rf"^\s+{nom}:\s*({_STR})", bloc, re.M)
    return json.loads(m.group(1)) if m else ""


def lire_bibliotheque(chemin=TS):
    src = open(chemin, encoding="utf-8").read()
    debut = src.index("export const BIBLIOTHEQUE")
    textes = []
    # Chaque texte commence par `    id: "..."` (indentation 4).
    blocs = re.split(r"(?m)^(?=  \{\n    id: )", src[debut:])
    for bloc in blocs[1:]:
        tid = _champ(bloc, "id")
        m = re.search(r"^\s+corps:\s*\[(.*?)^\s+\],", bloc, re.S | re.M)
        if not tid or not m:
            raise ValueError(f"bloc illisible pres de {tid or bloc[:60]!r}")
        corps = [json.loads(s) for s in re.findall(_STR, m.group(1))]
        textes.append(
            {
                "id": tid,
                "classe": _champ(bloc, "classe"),
                "titre": _champ(bloc, "titre"),
                "oeuvre": _champ(bloc, "oeuvre"),
                "auteur": _champ(bloc, "auteur"),
                "librivox_url": _champ(bloc, "librivoxUrl"),
                "corps": corps,
            }
        )
    return textes


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    biblio = lire_bibliotheque()
    par_id = {t["id"]: t for t in biblio}
    extraits = json.load(open(EXTRAITS, encoding="utf-8"))
    connus = {e["id"] for e in extraits}

    # Garde-fou : les extraits existants doivent coller EXACTEMENT au front.
    divergents = [
        e["id"] for e in extraits if e["id"] in par_id and e["corps"] != par_id[e["id"]]["corps"]
    ]
    if divergents:
        print(f"DIVERGENCE corps extraits.json != bibliotheque.ts : {divergents}")
        return 1

    nouveaux = []
    for classe in ORDRE_CLASSES:
        for t in biblio:
            if t["classe"] == classe and t["id"] not in connus:
                nouveaux.append(
                    {
                        "id": t["id"],
                        "titre": t["titre"],
                        "oeuvre": t["oeuvre"],
                        "auteur": t["auteur"],
                        "librivox_url": t["librivox_url"],
                        "source_audio": "",
                        "audio_licence": LICENCE_VOIX,
                        "corps": t["corps"],
                    }
                )
    print(f"bibliotheque : {len(biblio)} textes ; extraits : {len(extraits)} ; a ajouter : {len(nouveaux)}")
    if a.check or not nouveaux:
        return 0
    with open(EXTRAITS, "w", encoding="utf-8") as f:
        json.dump(extraits + nouveaux, f, ensure_ascii=False, indent=2)
    print("extraits.json mis a jour :", ", ".join(n["id"] for n in nouveaux))
    return 0


if __name__ == "__main__":
    sys.exit(main())
