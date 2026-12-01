#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Respelling du texte PRONONCE (jamais l'affichage, jamais nombres_fr).

Corrige des defauts d'ecoute connus de Qwen3-TTS (retours de Manu). Applique
au texte envoye au moteur ; l'affichage (UI, exercice « ecris en lettres »)
reste inchange. Le clip_id derive du texte prononce : seuls les clips corriges
changent d'identite (reprise-safe : les autres gardent leur mp3).

Regles :
- nombres : le t de « vingt » doit s'entendre devant 2..9 (vingt-quatre lu
  « vin-quatre ») -> « vinte- » ; JAMAIS dans quatre-vingt (81-89 : pas de t).
  « X et un/onze » (21,31,41,51,61,71) relie par des traits d'union.
- nombres en ECRITURE NORMALE (vote de Manu du 30/11) : pour 124, 221, 324, 522,
  924 la version « lettres normales » (graine 1234) a ete preferee a « vinte- ».
  Generalisation prudente aux autres nombres >= 100 en vingt-deux..vingt-neuf :
  ne sont listes que ceux dont la version normale est au moins aussi bonne a
  l'ASR (whisper small : nombre reconnu, langue fr, pause interne). 122 et les
  10 nombres ou la normale etait moins bonne gardent « vinte- ».
- operateur « plus » lu « pu » -> « plusse » (vote de Manu du 30/11, remplace
  « pluss ») : clip op:plus, donc tous les calculs assembles en briques.
- SIGNE « + » dans la prose lue d'un bloc (corrections de maths « 3 + 4 = 7 »,
  fragments « reste + donné ») : le modele le lisait « pu » -> « plusse ».
  UNIQUEMENT le signe isole (entoure d'espaces) ou colle entre deux chiffres ;
  le MOT « plus » (« le plus grand », « de plus ») n'est jamais touche, ni
  « C++ », « +33 ». L'affichage garde « + » (cf. gen_kerskol : manifest.text).
- CLIPS FIGES (vote de Manu du 30/11, kit REFAIRE) : num:31, num:61, num:101 et
  consigne:ecoute-bien ont un fichier choisi (graine + ecriture dans
  data/clips_figes.json), deploye tel quel ; num:101 = « cent-un », ecoute-bien =
  « Écoute bien : ». Pas de regeneration, pas de generalisation aux autres nombres.
- consignes encourageantes : point final -> « ! ».
- lettre isolee prononcee comme un son : « s » -> « esse » (message « mille »,
  accords). Fait par cle (surgical) pour ne pas toucher les « a » verbe, etc.
"""
from __future__ import annotations
import json
import os
import re
from pathlib import Path

# Clips FIGES (choix d'ecoute de Manu, fichier deploye tel quel, jamais regenere) :
# {key: {text, seed, cid, ...}}. Voir data/clips_figes.json.
CLIPS_FIGES = json.loads(
    (Path(__file__).resolve().parent / "data" / "clips_figes.json").read_text(encoding="utf-8")
)["clips"]

# Ecriture prononcee de l'operateur d'addition (op:plus ET signe « + » en prose).
# Surchargeable (KERSKOL_PLUS) uniquement pour comparer des variantes en pilote.
PLUS_PRONONCE = os.environ.get("KERSKOL_PLUS", "plusse")

OPERATEUR = {"op:plus": PLUS_PRONONCE}

# signe « + » isole (espaces / debut / fin de chaine de part et d'autre)
_PLUS_ISOLE = re.compile(r"(?<!\S)\+(?!\S)")
# signe « + » colle entre deux chiffres (« 3+4 »)
_PLUS_COLLE = re.compile(r"(?<=\d)\+(?=\d)")


def signe_plus(t: str) -> str:
    """Verbalise le SIGNE « + » (operateur) ; ne touche jamais le mot « plus »."""
    t = _PLUS_ISOLE.sub(PLUS_PRONONCE, t)
    return _PLUS_COLLE.sub(f" {PLUS_PRONONCE} ", t)

# Nombres prononces tels qu'ecrits (aucun respelling), cf. docstring.
ECRITURE_NORMALE_VOTEE = {124, 221, 324, 522, 924}
ECRITURE_NORMALE_ASR = {125, 127, 128, 129, 222, 223, 224, 225, 226, 227, 228, 229, 322, 323, 325, 326, 328, 329, 422, 423, 424, 425, 426, 427, 428, 523, 524, 525, 527, 528, 623, 624, 627, 628, 629, 723, 724, 725, 726, 727, 728, 729, 822, 823, 824, 825, 826, 827, 828, 829, 922, 923, 925, 926, 927, 928, 929}
ECRITURE_NORMALE = ECRITURE_NORMALE_VOTEE | ECRITURE_NORMALE_ASR

# « X cent un » (201..901) : meme ecriture que num:101 choisi a l'oreille (« cent-un »).
# Par cle uniquement (jamais « mille cent un » ni la prose).
CENT_UN = {200 + 100 * i + 1 for i in range(8)}  # 201, 301, ..., 901

EXCLAM = {
    "consigne:ecoute-bien", "consigne:a-toi-de-jouer",
    "consigne:reflechis-bien", "consigne:prends-ton-temps",
}

# corrections de lettre isolee (par cle, pour rester sur) : le « s » doit se dire « esse »
LETTRE_FIX = {
    "msg:mille-invariable": "Jamais de esse à mille. Mille ne change jamais.",
    "msg:accord-sont-plusieurs":
        "Avec sont, on ajoute un esse à la fin pour plusieurs : ils sont allés.",
}


def _nombre(t: str) -> str:
    # 21,31,41,51,61,71 : « X et un/onze » -> « X-et-un/-onze »
    t = re.sub(r" et (un|onze)\b", r"-et-\1", t)
    # t de vingt entendu devant 2..9 (et dans les composes cent/mille), SAUF quatre-vingt
    t = re.sub(r"(?<!quatre-)vingt-", "vinte-", t)
    return t


def respeller(key: str, cat: str, text: str) -> str:
    """Texte a PRONONCER pour (key, cat, text affiche/nettoye)."""
    if key in CLIPS_FIGES:
        return CLIPS_FIGES[key]["text"]
    if key in LETTRE_FIX:
        return LETTRE_FIX[key]
    if key in OPERATEUR:
        return OPERATEUR[key]
    if cat == "nombre":
        if key.startswith("num:") and key[4:].isdigit() and int(key[4:]) in ECRITURE_NORMALE:
            return text
        if key.startswith("num:") and key[4:].isdigit() and int(key[4:]) in CENT_UN:
            return re.sub(r"\bcent un\b", "cent-un", text)
        return _nombre(text)
    if key in EXCLAM:
        s = text.rstrip()
        if s.endswith("!"):
            return s
        return re.sub(r"\.\s*$", "", s).rstrip() + " !"
    return signe_plus(text)


if __name__ == "__main__":
    cas = [
        ("num:18", "nombre", "dix-huit", "dix-huit"),
        ("num:20", "nombre", "vingt", "vingt"),
        ("num:21", "nombre", "vingt et un", "vinte-et-un"),
        ("num:24", "nombre", "vingt-quatre", "vinte-quatre"),
        ("num:29", "nombre", "vingt-neuf", "vinte-neuf"),
        ("num:71", "nombre", "soixante et onze", "soixante-et-onze"),
        ("num:80", "nombre", "quatre-vingts", "quatre-vingts"),
        ("num:81", "nombre", "quatre-vingt-un", "quatre-vingt-un"),
        ("num:85", "nombre", "quatre-vingt-cinq", "quatre-vingt-cinq"),
        ("num:122", "nombre", "cent vingt-deux", "cent vinte-deux"),
        ("num:123", "nombre", "cent vingt-trois", "cent vinte-trois"),
        ("num:124", "nombre", "cent vingt-quatre", "cent vingt-quatre"),
        ("num:221", "nombre", "deux cent vingt et un", "deux cent vingt et un"),
        ("num:324", "nombre", "trois cent vingt-quatre", "trois cent vingt-quatre"),
        ("num:725", "nombre", "sept cent vingt-cinq", "sept cent vingt-cinq"),
        ("num:457", "nombre", "quatre cent cinquante-sept", "quatre cent cinquante-sept"),
        ("op:plus", "operateur", "plus", "plusse"),
        ("op:moins", "operateur", "moins", "moins"),
        ("consigne:ecoute-bien", "consigne", "Écoute bien.", "Écoute bien :"),
        ("num:101", "nombre", "cent un", "cent-un"),
        ("num:131", "nombre", "cent trente et un", "cent trente-et-un"),
        ("num:201", "nombre", "deux cent un", "deux cent-un"),
        ("num:901", "nombre", "neuf cent un", "neuf cent-un"),
        ("num:1101", "nombre", "mille cent un", "mille cent un"),
        ("consigne:a-toi-de-jouer", "consigne", "À toi de jouer.", "À toi de jouer !"),
        ("consigne:c-est-parti", "consigne", "C'est parti !", "C'est parti !"),
        ("msg:mille-invariable", "message", "Jamais de s à mille. Mille ne change jamais.",
         "Jamais de esse à mille. Mille ne change jamais."),
    ]
    ok = 0
    for key, cat, inp, exp in cas:
        got = respeller(key, cat, inp)
        flag = "OK " if got == exp else "FAIL"
        if got == exp: ok += 1
        print(f"{flag} {key:22} {inp!r:30} -> {got!r}")
    print(f"{ok}/{len(cas)} ok")
    raise SystemExit(0 if ok == len(cas) else 1)
