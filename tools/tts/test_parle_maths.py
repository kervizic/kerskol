#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests de la parole V2 des corrections de maths.

01/12 : pilote SIGNES-V2 (signes en lettres, une etape par ligne).
03/12 : corrections « pourquoi » (texte affiche reecrit dans le front,
frontend/src/domain/calcul/corrections.ts) : le texte parle suit le texte
affiche, signes en lettres, une phrase par ligne.

Lancer depuis tools/tts : python3 -m unittest test_parle_maths -v
Donnees : data/corrections-v2-textes.json (toutes les corrections reecrites, copie
figee de la liste ecrite par le front avant son vidage au deploiement du 05/12) et data/exemples-corrections-v2.json (3 valeurs par style, dont un
cas limite, ecrit par corrections.test.ts).
"""
from __future__ import annotations

import json
import os
import re
import unittest
from pathlib import Path

from catalogue import cle_texte, construire, corrections_v2
from nettoyage import nettoyer, nettoyer_parle
from parle_maths import (P, concerne, fraction, parler_v2, symboles_restants,
                         texte_parle)
from respelling import respeller

_DATA = Path(__file__).resolve().parent / "data"
_CLIPS = construire()
# Les textes ajoutes par lot (champ « lot », ex. textes_v3_lot1.py --fusionner-source)
# ne sont pas des corrections « pourquoi » V2 : hors perimetre de ces tests.
_V2 = [e for e in corrections_v2() if not e.get("lot")]
_CORRECTIONS = [e["texte"] for e in _V2 if e.get("kind") == "correction"]
_EXEMPLES = json.loads((_DATA / "exemples-corrections-v2.json").read_text(encoding="utf-8"))
_LISTE_NOIRE = re.compile(r"\b(unites|Unites|[Rr]esultat|moitie|entieres?|fleche|s'ecrit|apres|epaisseur|piece)\b")
_ZERO_AJOUTE = re.compile(r"ajout\w* (un|deux|des) zéros?|à la place des unités|écrit (un|deux|trois) zéros?", re.I)


def _nombres_affiches(t: str) -> list[str]:
    t = re.sub(r"(?<![\d,])(\d{1,3}) (\d{3})(?!\d)", r"\1\2", nettoyer(t))
    t = re.sub(r"\d+/\d+", " ", t)          # fractions : dites en lettres
    return re.findall(r"\d+", t)


def _verifier_parle(test: unittest.TestCase, texte: str) -> str:
    p = texte_parle(texte)
    test.assertEqual(symboles_restants(p), [], f"{texte!r} -> {p!r}")
    dits = re.findall(r"\d+", p)
    aff = _nombres_affiches(texte)
    if aff:
        test.assertIn(aff[-1], dits, f"resultat perdu : {texte!r} -> {p!r}")
    for n in aff:
        test.assertIn(n, dits, f"nombre {n} perdu : {texte!r} -> {p!r}")
    test.assertEqual(nettoyer_parle(p), p)
    test.assertTrue(all(l and l[-1] in ".!?" for l in p.split("\n")), p)
    test.assertIsNone(_LISTE_NOIRE.search(p), p)
    test.assertIsNone(_ZERO_AJOUTE.search(p), p)
    test.assertIsNone(_ZERO_AJOUTE.search(texte), texte)
    return p


class CorrectionsPourquoi(unittest.TestCase):
    """Toutes les corrections reecrites (catalogue V2) et les exemples par style."""

    def test_perimetre(self):
        self.assertGreater(len(_CORRECTIONS), 1400)
        for t in _CORRECTIONS:
            self.assertTrue(concerne(t), t)  # toutes passent en parole V2

    def test_toutes_les_corrections(self):
        for t in _CORRECTIONS:
            _verifier_parle(self, t)

    def test_exemples_par_style_trois_valeurs(self):
        self.assertGreaterEqual(len(_EXEMPLES), 60)
        for st in _EXEMPLES:
            self.assertGreaterEqual(len(st["cas"]), 3, st["style"])
            for t in st["cas"]:
                p = _verifier_parle(self, t)
                lignes = p.split("\n")
                self.assertGreaterEqual(len(lignes), 2, p)  # l'idee puis au moins une etape
                if st["style"] != "Monnaie : composer une somme":
                    # conclusion « Donc ... » (eventuellement suivie de sa reformulation)
                    self.assertTrue(any(l.startswith("Donc") for l in lignes[-2:]), f"{st['style']} : {p}")

    def test_fois_10_et_100_formulation_de_manu(self):
        # 03/12 : « On ecrit un zero a la place des unites » refuse par Manu.
        self.assertEqual(texte_parle("55 × 10, c'est 55 dizaines. 55 dizaines et 0 unité, ça s'écrit 550. "
                                     "Donc 55 × 10 = 550.").split("\n"), [
            "55 fois 10, c'est 55 dizaines.", "55 dizaines et 0 unité, ça s'écrit 550.",
            "Donc 55 fois 10 égale 550."])
        self.assertEqual(texte_parle("7 × 100, c'est 7 centaines. 7 centaines, 0 dizaine et 0 unité, "
                                     "ça s'écrit 700. Donc 7 × 100 = 700.").split("\n"), [
            "7 fois 100, c'est 7 centaines.", "7 centaines, 0 dizaine et 0 unité, ça s'écrit 700.",
            "Donc 7 fois 100 égale 700."])

    def test_table_de_8(self):
        self.assertEqual(texte_parle("8 × 5, c'est le double de 4 × 5. 4 × 5 = 20. On double : 20 + 20 = 40. "
                                     "Donc 8 × 5 = 40.").split("\n"), [
            "8 fois 5, c'est le double de 4 fois 5.", "4 fois 5 égale 20.", "On double.",
            f"20 {P} 20 égale 40.", "Donc 8 fois 5 égale 40."])

    def test_retenue_expliquee(self):
        p = texte_parle("On additionne colonne par colonne, en commençant par les unités. Unités : 7 + 5 = 12. "
                        "12 unités, c'est 1 dizaine et 2 unités : je pose 2 et je retiens 1. "
                        "Dizaines : 9 + 4 + 1 de retenue = 14. Je pose 4 et je retiens 1 centaine. "
                        "Centaines : 4 + 3 + 1 de retenue = 8. Je pose 8. Donc 497 + 345 = 842.")
        self.assertIn("12 unités, c'est 1 dizaine et 2 unités.\nJe pose 2 et je retiens 1.", p)
        self.assertIn(f"9 {P} 4 {P} 1 de retenue égale 14.", p)
        self.assertTrue(p.endswith(f"Donc 497 {P} 345 égale 842."))

    def test_division_avec_reste(self):
        p = texte_parle("On cherche combien de fois 5 il y a dans 11. 5 × 2 = 10 : ça ne dépasse pas 11. "
                        "5 × 3 = 15 : c'est trop. Il reste 11 − 10 = 1. Donc 11 ÷ 5 = 2, et il reste 1.")
        self.assertEqual(p.split("\n"), [
            "On cherche combien de fois 5 il y a dans 11.", "5 fois 2 égale 10.", "Ça ne dépasse pas 11.",
            "5 fois 3 égale 15.", "C'est trop.", "11 moins 10 égale 1.", "Il reste 1.",
            "Donc 11 divisé par 5 égale 2, et il reste 1."])

    def test_comparer_et_mesures(self):
        p = texte_parle("Pour comparer, on met les deux mesures dans la même unité, en cm. 1 m = 100 cm, donc "
                        "3 m = 300 cm. 300 cm > 118 cm. Donc 3 m > 118 cm.")
        self.assertIn("en centimètres.", p)
        self.assertIn("300 centimètres est plus grand que 118 centimètres.", p)
        self.assertTrue(p.endswith("Donc 3 mètres est plus grand que 118 centimètres."))

    def test_fractions_comme_a_l_ecole(self):
        self.assertEqual(fraction(1, 2), "un demi")
        self.assertEqual(fraction(3, 4), "trois quarts")
        self.assertEqual(fraction(2, 5), "deux cinquièmes")
        self.assertEqual(fraction(9, 10), "neuf dixièmes")
        self.assertEqual(fraction(1, 3), "un tiers")
        self.assertIn("Donc c'est deux cinquièmes.", texte_parle(
            "La figure est partagée en 5 parts égales. 2 sont coloriées. Donc c'est 2/5."))


class FichiersDeCles(unittest.TestCase):
    def test_cles_corrections_v2_a_jour(self):
        attendu = {cle_texte(e["texte"]) for e in _V2}
        lues = {l.strip() for l in (_DATA / "cles_corrections_v2.txt").read_text(encoding="utf-8").splitlines()
                if l.strip() and not l.startswith("#")}
        self.assertEqual(lues, attendu, "relancer : python3 styles_corrections_v2.py --ecrire")
        pilote = {l.strip() for l in (_DATA / "cles_pilote_pourquoi_v2.txt").read_text(encoding="utf-8").splitlines()
                  if l.strip() and not l.startswith("#")}
        self.assertGreaterEqual(len(pilote), 60)
        self.assertTrue(pilote <= attendu)

    def test_catalogue_v2_contient_les_corrections(self):
        os.environ["KERSKOL_PAROLE_V2"] = str(_DATA / "cles_pilote_pourquoi_v2.txt")
        try:
            clips = {c["key"]: c for c in construire()}
        finally:
            del os.environ["KERSKOL_PAROLE_V2"]
        pilote = [l.strip() for l in (_DATA / "cles_pilote_pourquoi_v2.txt").read_text(encoding="utf-8").splitlines()
                  if l.startswith("txt:")]
        multi = 0
        for k in pilote:
            self.assertIn(k, clips)
            multi += "\n" in clips[k]["spoken"]
        self.assertGreaterEqual(multi, len(pilote) - 1)  # seul l'enonce (accent) reste d'une ligne


class ProdInchangee(unittest.TestCase):
    def test_sans_variable_aucun_texte_v2(self):
        self.assertNotIn("KERSKOL_PAROLE_V2", os.environ)
        cles = {c["key"] for c in _CLIPS}
        for e in _V2[:50]:
            k = cle_texte(e["texte"])
            self.assertNotIn(k, cles)  # les nouvelles corrections n'entrent pas dans le catalogue prod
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


class TestMilliersEnLettres(unittest.TestCase):
    def test_grand_nombre(self):
        from nombres_fr import grand_nombre_en_lettres as g
        self.assertEqual(g(7348), "sept mille trois cent quarante-huit")
        self.assertEqual(g(9200), "neuf mille deux cents")
        self.assertEqual(g(14781), "quatorze mille sept cent quatre-vingt-un")
        self.assertEqual(g(80000), "quatre-vingt mille")
        self.assertEqual(g(200000), "deux cent mille")

    def test_texte(self):
        from parle_maths import milliers_en_lettres as m
        self.assertEqual(m("9200 et 26,50 euros, 1,2345 et 999."),
                         "Neuf mille deux cents et 26,50 euros, 1,2345 et 999.")
        self.assertEqual(m("Donc 510 plusse 595 égale 1105."), "Donc 510 plusse 595 égale mille cent cinq.")

    def test_toutes_les_cles_txt(self):
        t = "Donc 9697 moins 5084 égale 4613."
        self.assertNotIn("4613", parler_v2("txt:quelconque", "enonce", t))
        self.assertIn("quatre mille six cent treize", parler_v2("txt:quelconque", "enonce", t))
        # hors corrections (num:, op:...) : jamais touche
        self.assertEqual(parler_v2("num:24", "nombre", "vingt-quatre"), "vinte-quatre")


def _grands_nombres(texte: str) -> list[int]:
    return [int(n) for n in _nombres_affiches(texte) if int(n) >= 1000]


class TestOptionAMilliers(unittest.TestCase):
    """Option A (05/12) : toute correction V2 avec un nombre >= 1000 le dit en
    lettres ; l'ecran ne change pas ; ce que l'oreille doit entendre non plus."""

    @classmethod
    def setUpClass(cls):
        os.environ["KERSKOL_PAROLE_V2"] = str(_DATA / "cles_corrections_v2.txt")
        try:
            cls.cles = [l.strip() for l in (_DATA / "cles_corrections_v2.txt").read_text(
                encoding="utf-8").splitlines() if l.strip() and not l.startswith("#")]
            ks = set(cls.cles)
            cls.v2 = {c["key"]: c for c in construire() if c["key"] in ks}
        finally:
            del os.environ["KERSKOL_PAROLE_V2"]
        # textes source dans data/corrections-v2-textes.json (05/12) : plus de
        # skip apres mise en ligne, toutes les cles doivent etre la.
        assert len(cls.v2) == len(cls.cles), f"textes V2 manquants ({len(cls.v2)}/{len(cls.cles)})"

    def test_aucun_millier_en_chiffres_et_mille_dit(self):
        touchees = 0
        for k in self.cles:
            c = self.v2[k]
            grands = _grands_nombres(c["text"])
            dit = c["spoken"]
            self.assertIsNone(re.search(r"\d{4}|\d[ \u00a0\u202f.]\d{3}\b", dit), f"{k} : {dit!r}")
            if grands:
                touchees += 1
                # un « mille » par nombre >= 1000 de l'ecran (1000 seul compris)
                self.assertGreaterEqual(len(re.findall(r"\bmille\b", dit, re.I)), len(grands), f"{k} : {dit!r}")
        self.assertGreater(touchees, 300)

    def test_ecran_inchange(self):
        for k in self.cles:
            self.assertEqual(cle_texte(self.v2[k]["text"]), k)

    def test_meme_resultat_a_l_oreille(self):
        """Les mots attendus (normalisation ASR : chiffres -> lettres) sont
        identiques avec ou sans la regle : rien n'est perdu ni change."""
        from asr_parole_v2 import normaliser
        from parle_maths import feminins, milliers_en_lettres
        for k in self.cles:
            dit = self.v2[k]["spoken"]
            avant = texte_parle(self.v2[k]["text"]) if concerne(self.v2[k]["text"]) \
                else respeller(k, self.v2[k]["cat"], self.v2[k]["text"])
            self.assertEqual(feminins(milliers_en_lettres(avant)), dit)
            self.assertEqual(normaliser(avant), normaliser(dit), k)
            if not _grands_nombres(self.v2[k]["text"]) and feminins(avant) == avant:
                self.assertEqual(avant, dit, f"{k} : clip < 1000 modifie")


class TestFeminin(unittest.TestCase):
    """05/12, retour de Manu sur c1s33-v1/6da64a7539b81125 : « Un centaine...
    une centaine ! ». « 1 » devant un nom feminin se dit « une » (texte PARLE)."""

    def test_cas_reels(self):
        from parle_maths import feminins as f
        cas = {
            "7 milliers, 1 centaine, 1 dizaine et 8 unités.": "7 milliers, une centaine, une dizaine et 8 unités.",
            "Ça fait 21 unités.": "Ça fait vingt et une unités.",
            "Il y a 1 fois 7.": "Il y a une fois 7.",
            "Donc 51 fois 100 égale 5100.": "Donc cinquante et une fois 100 égale 5100.",
            "Il manque 1 centaine, c'est 100.": "Il manque une centaine, c'est 100.",
            "1 heure, c'est 60 minutes.": "Une heure, c'est 60 minutes.",
            "Ça fait\n1 heure.": "Ça fait\nUne heure.",
            "Elle indique 21 minutes.": "Elle indique vingt et une minutes.",
            "7 jours égale 1 semaine.": "7 jours égale une semaine.",
            "On colorie 1 part sur 2.": "On colorie une part sur 2.",
            "plusse 1 retenue": "plusse une retenue",
            "68 centaines et 61 unités": "68 centaines et soixante et une unités",
            "Il y a 81 pommes, 101 billes, 31 pages": "Il y a quatre-vingt-une pommes, cent une billes, trente et une pages",
            "deux mille un unités": "deux mille une unités",
            "quatre-vingt-un pages et vingt et un cases": "quatre-vingt-une pages et vingt et une cases",
        }
        for a, b in cas.items():
            self.assertEqual(f(a), b, a)
        inchanges = ["1 euro égale 100 centimes.", "11 centaines", "71 unités", "91 dizaines",
                     "111 pommes", "1 mètre", "1 kilo", "1 litre", "1 millier", "1 jour",
                     "1 de moins que 20", "le 1 aux dizaines", "1,5 heure", "D1 et D4",
                     "soixante et onze unités", "Je pose 1 et je retiens 1.", "2 centaines"]
        for a in inchanges:
            self.assertEqual(f(a), a)

    def test_exemple_de_manu(self):
        dit = parler_v2("txt:x", "enonce", "7118, c'est 7 milliers, 1 centaine, 1 dizaine et 8 unités.")
        self.assertIn("une centaine, une dizaine", dit)
        self.assertNotRegex(dit, r"\b1 (centaine|dizaine)")

    def test_unites_abregees(self):
        dit = parler_v2("txt:x", "enonce", "1 h = 60 min, donc 2 h = 120 min.")
        self.assertIn("Une heure", dit)

    def test_aucune_correction_v2_ne_garde_1_devant_un_feminin(self):
        from nombres_fr import NOMS_FEMININS
        os.environ["KERSKOL_PAROLE_V2"] = str(_DATA / "cles_corrections_v2.txt")
        try:
            ks = {l.strip() for l in (_DATA / "cles_corrections_v2.txt").read_text(encoding="utf-8").splitlines()
                  if l.startswith("txt:")}
            dits = [c["spoken"] for c in construire() if c["key"] in ks]
        finally:
            del os.environ["KERSKOL_PAROLE_V2"]
        fem = "|".join(NOMS_FEMININS)
        mauvais = re.compile(rf"(?<![\w,.])(\d*1) (?:{fem})\b|\bun (?:{fem})\b", re.I)
        touchees = 0
        for d in dits:
            for m in mauvais.finditer(d):
                n = m.group(1)
                self.assertTrue(n is not None and n.endswith("11") or n is not None and int(n) % 100 in (71, 91),
                                f"{m.group(0)!r} dans {d!r}")
            touchees += "une " in d
        self.assertGreater(touchees, 200)


if __name__ == "__main__":
    unittest.main()
