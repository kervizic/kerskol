#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Verdict ASR des corrections (sans audio). Usage : python3 -m unittest test_asr_parole_v2"""
from __future__ import annotations

import unittest

from asr_parole_v2 import reverdict, verdict


class TestVerdict(unittest.TestCase):
    def test_homophones_acceptes(self):
        # refus du 04/12 : l'ASR ecrit « à », « une heure », « au », « retenu »
        a = "On partage 18 en 3 parts égales.\nChaque part a 6."
        self.assertTrue(verdict(a, "On partage 18 en 3 parts égales. Chaque part à 6.")["ok"])
        self.assertTrue(verdict("Donc il est 1 heure.", "Donc, il est une heure.")["ok"])

    def test_grand_nombre_en_chiffres_ou_lettres(self):
        a = "Donc 6286 plusse 9158 égale quinze mille quatre cent quarante-quatre."
        self.assertTrue(verdict(a, "Donc 6286 plus 9158 égale 15 444.")["ok"])
        self.assertFalse(verdict(a, "Donc 686 plus 9158 égale 1544.")["ok"])

    def test_une_feminin(self):
        a = "C'est 7 milliers, une centaine, une dizaine et 8 unités."
        self.assertTrue(verdict(a, "C'est 7 milliers, une centaine, une dizaine et 8 unités.")["ok"])
        self.assertTrue(verdict(a, "C'est 7 milliers, 1 centaine, 1 dizaine et 8 unités.")["ok"])  # ambigu
        v = verdict(a, "C'est 7 milliers, un centaine, une dizaine et 8 unités.")
        self.assertFalse(v["ok"])
        self.assertEqual(v["signes_manquants"], {"une": 1})
        self.assertFalse(verdict("Ça fait vingt et une unités.", "Ça fait vingt et un unités.")["ok"])
        # sans « une » attendu : regle inactive
        self.assertTrue(verdict("Il a un euro.", "Il a un euro.")["ok"])

    def test_mille_saute_refuse(self):
        self.assertFalse(verdict("Donc 7348 est égal à 7348.", "Donc 738 est égal à 738.")["ok"])

    def test_reverdict_avis2(self):
        v = {"attendu": "Quel nombre s'écrit six cent soixante-quatre ?",
             "entendu": "Quel nombre s'écrit 674 ?", "entendu_phrases": "Quel nombre s'écrit 674 ?",
             "entendu_avis2": "Quel nombre s'écrit 664 ?", "ok": False}
        reverdict(v)
        self.assertTrue(v["ok"])
        self.assertEqual(v["mode"], "avis2")


if __name__ == "__main__":
    unittest.main()
