#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Cache des phrases (parole V2) et ordre des cles de gen_kerskol.py, avec un
faux moteur (pas de GPU). Usage : python3 -m unittest test_gen_cache"""
from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

try:
    import numpy as np
except ImportError:  # pragma: no cover
    np = None

import gen_kerskol as G


class FauxMoteur:
    """generer_bloc deterministe ; « MUET » est muet pour la graine 1234."""

    def __init__(self):
        self.appels: list[tuple[str, int]] = []

    def generer_bloc(self, texte, seed):
        self.appels.append((texte, seed))
        w = np.full(240 * len(texte), 0.1, dtype=np.float32)
        muet = texte == "Muet." and seed == 1234
        return w, 24000, 100, len(w) / 24000, -6.0, muet, False


@unittest.skipIf(np is None, "numpy absent")
class TestCachePhrases(unittest.TestCase):
    def test_phrase_repetee_generee_une_fois(self):
        with tempfile.TemporaryDirectory() as d:
            m = FauxMoteur()
            cache = G.CachePhrases(Path(d), "c1s33-v1")
            a = G.generer_texte_cache(m, "On double.\n2 plusse 2 égale 4.", [1234, 4321], cache)
            b = G.generer_texte_cache(m, "On double.\n3 plusse 3 égale 6.", [1234, 4321], cache)
            self.assertEqual([t for t, _ in m.appels].count("On double."), 1)
            self.assertEqual(cache.lus, 1)
            self.assertEqual(cache.crees, 3)
            # pause entre les etapes
            self.assertAlmostEqual(a[3], 240 * (len("On double.") + len("2 plusse 2 égale 4.")) / 24000 + G.PAUSE_ETAPE, places=2)
            self.assertEqual(b[7], [1234, 1234])
            # un 2e cache sur le meme dossier (reprise apres arret) relit tout
            c2 = G.CachePhrases(Path(d), "c1s33-v1")
            G.generer_texte_cache(m, "On double.", [1234], c2)
            self.assertEqual(c2.lus, 1)
            self.assertEqual(c2.crees, 0)

    def test_graine_suivante_si_muet(self):
        with tempfile.TemporaryDirectory() as d:
            m = FauxMoteur()
            r = G.generer_texte_cache(m, "Muet.\nOn double.", [1234, 4321],
                                      G.CachePhrases(Path(d), "v"))
            self.assertFalse(r[5])
            self.assertEqual(r[7], [4321, 1234])

    def test_voix_differente_pas_partagee(self):
        with tempfile.TemporaryDirectory() as d:
            m = FauxMoteur()
            G.generer_texte_cache(m, "On double.", [1234], G.CachePhrases(Path(d), "a"))
            G.generer_texte_cache(m, "On double.", [1234], G.CachePhrases(Path(d), "b"))
            self.assertEqual(len(m.appels), 2)


class TestOrdreCles(unittest.TestCase):
    def test_pilote_puis_reste_sans_doublon(self):
        with tempfile.TemporaryDirectory() as d:
            p, t = Path(d) / "p.txt", Path(d) / "t.txt"
            p.write_text("# pilote\ntxt:b\n\ntxt:d\n", encoding="utf-8")
            t.write_text("txt:a\ntxt:b\ntxt:c\ntxt:d\n", encoding="utf-8")
            self.assertEqual(G.lire_cles(f"{p},{t}"), ["txt:b", "txt:d", "txt:a", "txt:c"])


class TestDureeAttendue(unittest.TestCase):
    def test_prod_un_bloc_inchange(self):
        self.assertAlmostEqual(G.duree_attendue("x" * 203, 20.3), 10.0)

    def test_v2_cout_par_ligne(self):
        # 2 lignes de 10 car : 21 car / 16,8 + 2 x 1,65
        t = "a" * 10 + "\n" + "b" * 10
        self.assertAlmostEqual(G.duree_attendue(t, 20.3), 21 / G.DEBIT_V2 + 2 * G.COUT_LIGNE_V2)


if __name__ == "__main__":
    unittest.main()
