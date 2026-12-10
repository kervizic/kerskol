#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Construction du CATALOGUE de clips voix (source unique).

Un clip = {key, text, cat}. La cle logique (key) est ce que le front interroge
(il ne recalcule jamais le texte des dictees/messages). L'identite PHYSIQUE d'un
clip est le hash du texte nettoye + version de voix (nettoyage.clip_id) : deux
cles de meme texte nettoye partagent le meme fichier (dedup naturel).

Categories : nombre, operateur, consigne, message, titre, indice, dictee.

Usage :
  python catalogue.py            # catalogue complet : comptes par categorie
  python catalogue.py --pilot    # sous-ensemble pilote (~50 clips)
  python catalogue.py --json OUT # ecrit la liste [{key,text,cat}] dans OUT
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from dictees import charger_dictees
from nettoyage import clip_id, nettoyer, nettoyer_parle
from nombres_fr import nombre_en_lettres, nombres_atomiques
from parle_maths import cles_parole_v2, parler_v2
from respelling import respeller

_DATA = Path(__file__).resolve().parent / "data" / "phrases.json"
# Corrections de maths reecrites (« pourquoi », 03/12) : TEXTES SOURCE de la
# generation en parole V2 (1 518 textes, cles = data/cles_corrections_v2.txt).
# 05/12 : separe de la liste de tolerance « sans voix » du garde-fou front
# (voix-corrections-v2.json, ecrite par couverture.test.ts VOIX_WRITE_V2=1 et
# videe au deploiement) : le vidage avait supprime les textes, donc toute
# regeneration (et 3 tests). Copie figee de cette liste avant vidage (1b110e8^).
CORRECTIONS_V2 = _DATA.parent / "corrections-v2-textes.json"
TOLERANCE_SANS_VOIX = _DATA.parent / "voix-corrections-v2.json"
# Fragments (frag:*) hors voix-fragments.json, cle -> texte dit.
FRAGMENTS_MANUELS = {
    "frag:virgule": "virgule", "frag:reste": "reste",
    # 10/12 : chiffre d'un rang (« Dans 7458, quel est le chiffre des dizaines ? »)
    # et trou d'un nombre a trous (« 7458 = 7000 + 400 + combien + 8 »),
    # data/cles_valeur_chiffre_court.txt.
    "frag:quel-est-le-chiffre-des-milliers": "quel est le chiffre des milliers ?",
    "frag:quel-est-le-chiffre-des-centaines": "quel est le chiffre des centaines ?",
    "frag:quel-est-le-chiffre-des-dizaines": "quel est le chiffre des dizaines ?",
    "frag:quel-est-le-chiffre-des-unites": "quel est le chiffre des unités ?",
    "frag:combien": "combien",
}


def corrections_v2() -> list[dict]:
    if not CORRECTIONS_V2.exists():
        return []
    return json.loads(CORRECTIONS_V2.read_text(encoding="utf-8"))


def cle_texte(texte: str) -> str:
    """Cle logique d'un clip prose (meme regle que la section 2bis)."""
    return "txt:" + clip_id(nettoyer(texte))

# sous-ensembles du pilote
PILOT_DICTEES = [1, 104]
PILOT_NOMBRES = list(range(0, 31))           # 0..30
PILOT_OPERATEURS = ["op:plus", "op:moins", "op:fois", "op:divise", "op:egale"]
PILOT_CONSIGNES = ["consigne:ecoute-bien", "consigne:a-toi-de-jouer",
                   "consigne:lis-la-consigne", "consigne:prends-ton-temps",
                   "consigne:c-est-parti"]
PILOT_MESSAGES = ["msg:bravo", "msg:presque", "msg:detective-tout-trouve",
                  "msg:mille-invariable", "msg:verifie-ta-reponse"]


def construire(pilot: bool = False) -> list[dict]:
    data = json.loads(_DATA.read_text(encoding="utf-8"))
    clips: list[dict] = []

    # 1) nombres
    nums = PILOT_NOMBRES if pilot else nombres_atomiques()
    for n in nums:
        clips.append({"key": f"num:{n}", "text": nombre_en_lettres(n), "cat": "nombre"})

    # 2) phrases statiques (operateur/consigne/message/titre)
    def _ajouter(cat: str, sel: list[str] | None):
        d = data.get(cat, {})
        keys = sel if sel is not None else [k for k in d if not k.startswith("_")]
        for k in keys:
            clips.append({"key": k, "text": d[k], "cat": cat})

    _ajouter("operateur", PILOT_OPERATEURS if pilot else None)
    _ajouter("consigne", PILOT_CONSIGNES if pilot else None)
    _ajouter("message", PILOT_MESSAGES if pilot else None)
    if not pilot:
        _ajouter("titre", None)
        _ajouter("indice", None)
        # 2bis) clips PROSE des exercices (enonces/consignes/indices/choix/
        # messages generes), enumerees cote front (voix-couverture) : un clip
        # entier par texte affiche. Cle logique stable = txt:<hash du texte
        # nettoye> ; le front retrouve le clip via clips[].text (pas de respelling
        # sur la prose). Ordre de priorite deja applique dans le fichier.
        prose_path = _DATA.parent / "voix-a-generer.json"
        if prose_path.exists():
            for e in json.loads(prose_path.read_text(encoding="utf-8")):
                texte = e["texte"]
                key = "txt:" + clip_id(nettoyer(texte))
                clips.append({"key": key, "text": texte, "cat": e.get("cat", "enonce")})

        # 2ter) FRAGMENTS de phrase : briques reutilisables pour lire les
        # corrections de maths par assemblage (frag:<slug> + num:* + op:*), sans
        # un clip entier par calcul. La cle (slug) est calculee cote front
        # (verbalize.slugFragment) et emise par la mesure de couverture ; on ne la
        # recalcule PAS ici (seule source de verite : voix-fragments.json).
        # Les unites abregees sont prononcees en toutes lettres.
        frag_spoken = {
            "frag:h": "heures", "frag:min": "minutes", "frag:cm": "centimetres",
            "frag:mm": "millimetres", "frag:km": "kilometres", "frag:kg": "kilos",
            "frag:g": "grammes", "frag:l": "litres", "frag:m": "metres",
            "frag:cl": "centilitres", "frag:dl": "décilitres",
        }
        frag_path = _DATA.parent / "voix-fragments.json"
        if frag_path.exists():
            for e in json.loads(frag_path.read_text(encoding="utf-8")):
                key = e["cle"]
                clips.append({"key": key, "text": frag_spoken.get(key, e["texte"]),
                              "cat": "fragment"})
        # Morceaux ajoutes a la main (SONS-A-FAIRE.md, priorite 1, 08/12) : la
        # virgule des nombres decimaux (verbalize.CLE_VIRGULE) et « reste » des
        # divisions avec reste (verbalize.MOTS_CONNUS).
        connues = {c["key"] for c in clips}
        for key, texte in FRAGMENTS_MANUELS.items():
            if key not in connues:
                clips.append({"key": key, "text": texte, "cat": "fragment"})

    # 3) dictees (version CORRIGEE, une phrase = un clip)
    dictees = charger_dictees()
    if pilot:
        dictees = [d for d in dictees if d["id"] in PILOT_DICTEES]
    for d in dictees:
        for i, phrase in enumerate(d["phrases"]):
            clips.append({"key": f"dictee:{d['id']}:s{i}", "text": phrase, "cat": "dictee"})

    # texte PRONONCE (respelling des defauts d'ecoute) ; l'affichage reste c["text"].
    for c in clips:
        c["spoken"] = respeller(c["key"], c["cat"], c["text"])

    # PILOTE parole V2 (corrections de maths, 01/12) : uniquement les cles du
    # fichier KERSKOL_PAROLE_V2. Sans cette variable : aucun changement.
    v2 = cles_parole_v2()
    if v2 and not pilot:
        # Corrections « pourquoi » (03/12) : nouveaux textes affiches, pas encore
        # en prod -> ajoutes au catalogue SEULEMENT en mode V2.
        connues = {c["key"] for c in clips}
        for e in corrections_v2():
            key = cle_texte(e["texte"])
            if key not in connues:
                connues.add(key)
                clips.append({"key": key, "text": e["texte"], "cat": e.get("cat", "enonce"),
                              "spoken": respeller(key, e.get("cat", "enonce"), e["texte"])})
    if v2:
        for c in clips:
            if c["key"] in v2:
                c["spoken"] = parler_v2(c["key"], c["cat"], c["text"])

    return clips


def comptes(clips: list[dict]) -> dict:
    par_cat: dict[str, int] = {}
    ids = set()
    for c in clips:
        par_cat[c["cat"]] = par_cat.get(c["cat"], 0) + 1
        ids.add(clip_id(nettoyer_parle(c.get("spoken") or c["text"])))
    return {"total_cles": len(clips), "par_categorie": par_cat,
            "clips_physiques_uniques": len(ids)}


def _estimation_gpu(n_clips: int, sec_par_clip: float = 4.0) -> str:
    tot = n_clips * sec_par_clip
    return f"~{tot/60:.0f} min ({n_clips} clips x {sec_par_clip:.1f}s, a affiner apres pilote)"


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--pilot", action="store_true")
    ap.add_argument("--json", default=None)
    a = ap.parse_args()
    clips = construire(pilot=a.pilot)
    c = comptes(clips)
    print(("PILOTE " if a.pilot else "COMPLET ") + json.dumps(c, ensure_ascii=False, indent=2))
    print("estimation GPU :", _estimation_gpu(c["clips_physiques_uniques"]))
    if a.json:
        Path(a.json).write_text(
            json.dumps(clips, ensure_ascii=False, indent=2), encoding="utf-8")
        print("ecrit :", a.json)
