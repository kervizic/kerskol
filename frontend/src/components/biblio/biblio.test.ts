// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { existsSync, readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { BIBLIOTHEQUE } from "../../domain/francais/bibliotheque";
import { FILTRES_BIBLIO, TEINTES_COUVERTURE, couvertureTexte, filtrerTextes, initialeTitre, lireTextesLus, marquerTexteLu } from "./biblio";
import manifeste from "./couvertures.json";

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

  it("couverture : image seulement si declaree dans le manifeste, sinon repli initiale (aucun pictogramme)", () => {
    const corbeau = BIBLIOTHEQUE.find((t) => t.titre === "Le Corbeau et le Renard")!;
    const sans = couvertureTexte(corbeau, new Set());
    expect(sans.image).toBeNull();
    expect(sans.initiale).toBe("C");
    expect(sans.categorie).toBe("animaux");
    const avec = couvertureTexte(corbeau, new Set([corbeau.id]));
    expect(avec.image).toBe(`/biblio/couvertures/${corbeau.id}.webp`);
  });

  it("initiale du titre sans l'article", () => {
    expect(initialeTitre("L'Écureuil")).toBe("É");
    expect(initialeTitre("Les Fourmis")).toBe("F");
    expect(initialeTitre("La Belle aux cheveux d'or")).toBe("B");
    expect(initialeTitre("Noël")).toBe("N");
  });

  it("chaque texte a une teinte de theme et une initiale", () => {
    for (const t of BIBLIOTHEQUE) {
      const c = couvertureTexte(t);
      expect(c.fond, t.id).toMatch(/^#[0-9A-F]{6}$/i);
      expect(c.initiale, t.id).toMatch(/^\p{Lu}$/u);
    }
  });

  it("encre / aplat des couvertures : contraste >= 4.5:1", () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const [cat, { fond, encre }] of Object.entries(TEINTES_COUVERTURE)) {
      const [a, b] = [lum(fond), lum(encre)].sort((x, y) => y - x);
      expect((a + 0.05) / (b + 0.05), cat).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("manifeste des couvertures : a jour avec le dossier public (pas de 404, pas d'oubli)", () => {
    const dossier = resolve(__dirname, "../../../public/biblio/couvertures");
    const fichiers = existsSync(dossier) ? readdirSync(dossier).filter((f) => f.endsWith(".webp")).map((f) => f.slice(0, -5)) : [];
    const ids = new Set(BIBLIOTHEQUE.map((t) => t.id));
    expect([...manifeste.ids].sort()).toEqual(fichiers.filter((f) => ids.has(f)).sort());
    for (const id of manifeste.ids) expect(statSync(resolve(dossier, `${id}.webp`)).size, id).toBeLessThanOrEqual(40 * 1024);
  });

  it("manifeste des couvertures : exactement une illustration par histoire (aucune manquante, aucune en trop)", () => {
    expect([...manifeste.ids].sort()).toEqual(BIBLIOTHEQUE.map((t) => t.id).sort());
    expect(new Set(manifeste.ids).size).toBe(manifeste.ids.length);
  });
});
