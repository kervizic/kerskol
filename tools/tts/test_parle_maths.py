#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests de la parole V2 des corrections de maths (pilote SIGNES-V2, 01/12).

Lancer depuis tools/tts : python3 -m unittest test_parle_maths -v
Cas reels : catalogue complet (data/voix-a-generer.json) + page SIGNES du 01/12.
"""
from __future__ import annotations

import os
import re
import unittest

from catalogue import construire
from nettoyage import nettoyer, nettoyer_parle
from parle_maths import (P, concerne, fraction, parler_v2, symboles_restants,
                         texte_parle)
from respelling import respeller

_CLIPS = construire()
_CORRECTIONS = [c for c in _CLIPS if c["key"].startswith("txt:") and concerne(c["text"])]


def _nombres_affiches(t: str) -> list[str]:
    t = re.sub(r"(?<![\d,])(\d{1,3}) (\d{3})(?!\d)", r"\1\2", nettoyer(t))
    t = re.sub(r"\d+/\d+", " ", t)          # fractions : dites en lettres
    t = re.sub(r"(?<!\d)0 € (\d+)", r"\1", t)  # 0 € 50 -> 50 centimes
    return re.findall(r"\d+", t)


class Catalogue(unittest.TestCase):
    def test_perimetre_non_vide(self):
        self.assertGreater(len(_CORRECTIONS), 1000)

    def test_aucun_symbole_dans_le_texte_parle(self):
        for c in _CORRECTIONS:
            p = texte_parle(c["text"])
            self.assertEqual(symboles_restants(p), [], f"{c['text']!r} -> {p!r}")

    def test_resultat_et_nombres_conserves(self):
        for c in _CORRECTIONS:
            p = texte_parle(c["text"])
            dits = re.findall(r"\d+", p)
            aff = _nombres_affiches(c["text"])
            if aff:
                self.assertIn(aff[-1], dits, f"resultat perdu : {c['text']!r} -> {p!r}")
            for n in aff:
                if n == "2" and re.search(r"moitié|double", p):
                    continue  # « ÷ 2 » dit « la moitié », « 2 fois » dit « le double »
                self.assertIn(n, dits, f"nombre {n} perdu : {c['text']!r} -> {p!r}")

    def test_texte_parle_stable_au_nettoyage(self):
        for c in _CORRECTIONS:
            p = texte_parle(c["text"])
            self.assertEqual(nettoyer_parle(p), p)
            self.assertTrue(all(l and l[-1] in ".!?" for l in p.split("\n")), p)

    def test_aucun_mot_de_gabarit_sans_accent(self):
        for c in _CORRECTIONS:
            p = texte_parle(c["text"])
            self.assertIsNone(re.search(r"\b(unites|Unites|[Rr]esultat|moitie|entieres|fleche|s'ecrit|apres)\b", p), p)


class SignesPage(unittest.TestCase):
    """Les 15 corrections ecoutees par Manu le 01/12 (votes A_REVOIR_20261201-1300)."""

    def test_egale_et_plus_grand(self):
        self.assertEqual(texte_parle("3 m = 300 cm. Donc 3 m > 118 cm."),
                         "3 mètres égale 300 centimètres.\nDonc 3 mètres est plus grand que 118 centimètres.")

    def test_division_dite_divise_par(self):
        p = texte_parle("Je cherche combien de paquets de 7 dans 14 : 14 ÷ 7 = 2 paquets.")
        self.assertIn("14 divisé par 7 égale 2.", p)

    def test_unites_avec_accent_et_fois_dit(self):
        p = texte_parle("4 × 4 (unites) = 16 (je pose 6, je retiens 1) ; 4 × 8 (dizaines) + 1 = 33 "
                        "(je pose 3, je retiens 3) ; je pose la retenue 3. Resultat : 336.")
        self.assertIn("unités", p)
        self.assertIn("4 fois 4 égale 16.", p)
        self.assertIn("4 fois 8 égale 32.", p)
        self.assertTrue(p.endswith("Le résultat est 336."))
        self.assertGreaterEqual(p.count("\n"), 8)  # une etape par ligne

    def test_au_debut_reste_donne_en_vraie_phrase(self):
        p = texte_parle("au début = reste + donné : 475 + 238 = 713.")
        self.assertNotIn("reste plusse donné", p)
        self.assertIn(f"475 {P} 238 égale 713.", p)

    def test_table_style_telegraphique_reecrit(self):
        p = texte_parle("8 fois 5 = 2 fois, 4 fois 5 : 4 × 5 = 20, puis 20 + 20 = 40.")
        self.assertEqual(p.split("\n"), [
            "8 fois 5, c'est le double de 4 fois 5.", "D'abord, 4 fois 5 égale 20.",
            "Ensuite, on double.", f"20 {P} 20 égale 40.", "Donc 8 fois 5 égale 40."])

    def test_moins_et_chaine(self):
        self.assertEqual(texte_parle("33 − 9 = 33 − 10 + 1 = 23 + 1 = 24.").split("\n"), [
            f"33 moins 9, c'est comme 33 moins 10, {P} 1.", "33 moins 10 égale 23.", f"23 {P} 1 égale 24."])

    def test_multiple_et_reste(self):
        p = texte_parle("Le plus grand multiple de 5 sous 11 est 10 (5 × 2). Il reste 11 − 10 = 1.")
        self.assertIn("11 moins 10 égale 1.\nIl reste 1.", p)

    def test_fractions_comme_a_l_ecole(self):
        self.assertEqual(fraction(1, 2), "un demi")
        self.assertEqual(fraction(3, 4), "trois quarts")
        self.assertEqual(fraction(2, 5), "deux cinquièmes")
        self.assertEqual(fraction(9, 10), "neuf dixièmes")
        self.assertEqual(fraction(1, 3), "un tiers")
        self.assertIn("C'est deux cinquièmes.", texte_parle(
            "La figure est partagée en 5 parts égales, 2 sont coloriées : c'est 2/5."))


class ProdInchangee(unittest.TestCase):
    def test_sans_variable_aucun_texte_v2(self):
        self.assertNotIn("KERSKOL_PAROLE_V2", os.environ)
        for c in _CLIPS:
            self.assertEqual(c["spoken"], respeller(c["key"], c["cat"], c["text"]))
            self.assertNotIn("\n", c["spoken"])

    def test_nettoyer_parle_identique_sur_une_ligne(self):
        for c in _CLIPS[:3000]:
            self.assertEqual(nettoyer_parle(c["spoken"]), nettoyer(c["spoken"]))

    def test_hors_perimetre_garde_la_prod(self):
        t = "Tom a 8 billes, Léa en a 5. 8 est plus grand que 5 : Tom en a le plus."
        self.assertFalse(concerne(t))
        self.assertEqual(parler_v2("txt:x", "enonce", t), respeller("txt:x", "enonce", t))
        self.assertEqual(parler_v2("num:24", "nombre", "vingt-quatre"), "vinte-quatre")

    def test_a_verbe_jamais_accentue(self):
        self.assertIn("Tom a 3 billes", texte_parle("Tom a 3 billes + 2 billes = 5 billes."))


if __name__ == "__main__":
    unittest.main()
