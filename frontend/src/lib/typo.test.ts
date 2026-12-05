import { describe, expect, it } from "vitest";
import { sansInsecables, typoAffichage } from "./typo";

describe("typoAffichage", () => {
  it("colle les deux-points au mot precedent et garde l'operation entiere", () => {
    const s = typoAffichage("La moitie de 2, c'est 2 partage en deux : 1 + 1 = 2.");
    expect(s).toContain("deux :");
    expect(s).toContain("1 + 1 = 2");
  });

  it("nombre et unite insecables, sans toucher aux mots", () => {
    expect(typoAffichage("19 min")).toBe("19 min");
    expect(typoAffichage("3 cm et 2 kg")).toBe("3 cm et 2 kg");
    expect(typoAffichage("2 mangues")).toBe("2 mangues");
    expect(typoAffichage("5 lapins")).toBe("5 lapins");
  });

  it("siecles : trait d'union insecable", () => {
    expect(typoAffichage("La monarchie (XVIe-XVIIe siècle)")).toBe("La monarchie (XVIe‑XVIIe siècle)");
  });

  it("ponctuation haute et guillemets", () => {
    expect(typoAffichage("Bravo !")).toBe("Bravo !");
    expect(typoAffichage("« Oui »")).toBe("« Oui »");
  });

  it("aucun caractere prononce ne change (seuls espaces et trait d'union deviennent insecables)", () => {
    const textes = [
      "La moitie de 12, c'est 12 partage en deux : 6 + 6 = 12.",
      "Il a couru 19 min ; bravo ! Et toi ?",
      "Explorations et conquêtes (XVe-XVIe siècle)",
      "",
    ];
    for (const t of textes) expect(sansInsecables(typoAffichage(t))).toBe(t);
  });
});
