// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { BIBLIOTHEQUE } from "../../domain/francais/bibliotheque";
import { FILTRES_BIBLIO, couvertureTexte, filtrerTextes, lireTextesLus, marquerTexteLu } from "./biblio";

describe("bibliotheque : textes deja lus (appareil)", () => {
  beforeEach(() => window.localStorage.clear());

  it("memorise par profil, sans doublon, cle purgee a la deconnexion (kerskol_)", () => {
    expect(lireTextesLus("p1").size).toBe(0);
    marquerTexteLu("p1", "c2-001");
    marquerTexteLu("p1", "c2-001");
    marquerTexteLu("p1", "c2-002");
    expect([...lireTextesLus("p1")]).toEqual(["c2-001", "c2-002"]);
    expect(lireTextesLus("p2").size).toBe(0);
    expect(Object.keys(window.localStorage).every((k) => k.startsWith("kerskol_"))).toBe(true);
  });

  it("valeur corrompue : ensemble vide, pas d'erreur", () => {
    window.localStorage.setItem("kerskol_biblio_lus_p1", "{pas du json");
    expect(lireTextesLus("p1").size).toBe(0);
  });
});

describe("bibliotheque : filtres et couvertures", () => {
  it("chaque filtre thematique trouve au moins un texte ; « Tous » rend tout", () => {
    const lus = new Set<string>();
    expect(filtrerTextes(BIBLIOTHEQUE, "tous", lus)).toHaveLength(BIBLIOTHEQUE.length);
    for (const f of FILTRES_BIBLIO) {
      expect(filtrerTextes(BIBLIOTHEQUE, f.id, lus).length, f.id).toBeGreaterThan(0);
    }
  });

  it("« Pas encore lus » retire les textes lus", () => {
    const lus = new Set([BIBLIOTHEQUE[0].id]);
    const res = filtrerTextes(BIBLIOTHEQUE, "a-lire", lus);
    expect(res).toHaveLength(BIBLIOTHEQUE.length - 1);
    expect(res.some((t) => t.id === BIBLIOTHEQUE[0].id)).toBe(false);
  });

  it("chaque texte a une couverture dont l'image existe", () => {
    for (const t of BIBLIOTHEQUE) {
      const { emoji, teinte } = couvertureTexte(t);
      expect(existsSync(resolve(__dirname, `../../../public/img/emoji/${emoji}.svg`)), `${t.id} -> ${emoji}`).toBe(true);
      expect(teinte).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});
