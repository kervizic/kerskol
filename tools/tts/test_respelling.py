#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests unitaires du respelling (stdlib unittest, sans installation).

Lancer depuis tools/tts : python3 -m unittest test_respelling -v
"""
from __future__ import annotations

import unittest

from respelling import PLUS_PRONONCE, respeller, signe_plus

P = PLUS_PRONONCE


class SignePlus(unittest.TestCase):
    def test_operateur_entre_nombres(self):
        self.assertEqual(signe_plus("3 + 4 = 7."), f"3 {P} 4 = 7.")
        self.assertEqual(signe_plus("2 000 + 792 = 2 792 g."), f"2 000 {P} 792 = 2 792 g.")

    def test_plusieurs_signes_et_debut_de_terme(self):
        self.assertEqual(
            signe_plus("1 + 2, c'est presque un double : 1 + 1 = 2, puis + 1 = 3."),
            f"1 {P} 2, c'est presque un double : 1 {P} 1 = 2, puis {P} 1 = 3.")
        self.assertEqual(signe_plus("+ 5"), f"{P} 5")

    def test_operateur_entre_mots_de_formule(self):
        self.assertEqual(signe_plus("au début = reste + donné"), f"au début = reste {P} donné")
        self.assertEqual(signe_plus("avant + 252 = 929"), f"avant {P} 252 = 929")

    def test_signe_colle_entre_chiffres(self):
        self.assertEqual(signe_plus("3+4=7"), f"3 {P} 4=7")

    def test_mot_plus_jamais_touche(self):
        for t in ["Je pars du plus grand, 7, et j'ajoute 2.",
                  "1 h = 60 min, et 30 min de plus : 60 min.",
                  "C'est le plus long.", "De plus, il pleut.", "Plus tard."]:
            self.assertEqual(signe_plus(t), t)

    def test_autres_usages_du_signe_intacts(self):
        for t in ["C++", "+33 6 12", "Bac+3", "a+b"]:
            self.assertEqual(signe_plus(t), t)

    def test_mot_et_signe_dans_la_meme_phrase(self):
        self.assertEqual(signe_plus("le plus grand : 60 + 30 = 90"),
                         f"le plus grand : 60 {P} 30 = 90")


class Respeller(unittest.TestCase):
    def test_prose_et_fragment(self):
        self.assertEqual(respeller("txt:x", "enonce", "60 + 30 = 90 min."), f"60 {P} 30 = 90 min.")
        self.assertEqual(respeller("frag:x", "fragment", "reste + donné"), f"reste {P} donné")

    def test_operateur_et_nombres_inchanges(self):
        self.assertEqual(respeller("op:plus", "operateur", "plus"), P)
        self.assertEqual(respeller("num:24", "nombre", "vingt-quatre"), "vinte-quatre")

    def test_prose_sans_signe_inchangee(self):
        t = "Le plus grand nombre est 9."
        self.assertEqual(respeller("txt:y", "enonce", t), t)


if __name__ == "__main__":
    unittest.main()
