// Mascotte hermine : regles de bienveillance + fichiers presents et legers.
import { describe, it, expect } from "vitest";
import { existsSync, statSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import {
  MASCOTTE,
  EXPRESSIONS_NEGATIVES,
  TAILLES_MASCOTTE,
  expressionBonneReponse,
  expressionErreur,
  expressionFinSeance,
  srcMascotte,
  type ExpressionMascotte,
} from "./mascotte";

const PUBLIC = resolve(__dirname, "../../public");

describe("mascotte hermine", () => {
  it("chaque expression a ses 2 tailles en WebP + PNG de secours, legers", () => {
    for (const e of Object.keys(MASCOTTE) as ExpressionMascotte[]) {
      for (const t of TAILLES_MASCOTTE) {
        for (const ext of ["webp", "png"] as const) {
          const p = resolve(PUBLIC, `.${srcMascotte(e, t, ext)}`);
          expect(existsSync(p), p).toBe(true);
          const max = t === 512 ? 120 * 1024 : 60 * 1024;
          expect(statSync(p).size, p).toBeLessThanOrEqual(max);
        }
      }
      const webp = readFileSync(resolve(PUBLIC, `.${srcMascotte(e, 256, "webp")}`));
      expect(webp.subarray(8, 12).toString("ascii")).toBe("WEBP");
    }
  });

  it("chaque expression a un alt en francais non vide", () => {
    for (const [e, f] of Object.entries(MASCOTTE)) {
      expect(f.alt.trim().length, e).toBeGreaterThan(10);
    }
  });

  it("bonne reponse : joie et bravo en alternance, jamais deux fois de suite la meme", () => {
    const suite = Array.from({ length: 10 }, (_, i) => expressionBonneReponse(i));
    expect(new Set(suite)).toEqual(new Set(["joie", "bravo"]));
    for (let i = 1; i < suite.length; i++) expect(suite[i]).not.toBe(suite[i - 1]);
  });

  it("erreur de l'enfant : toujours encourage, JAMAIS triste / fachee / peur", () => {
    expect(expressionErreur()).toBe("encourage");
    expect(EXPRESSIONS_NEGATIVES).not.toContain(expressionErreur());
    for (let i = 0; i < 20; i++) expect(EXPRESSIONS_NEGATIVES).not.toContain(expressionBonneReponse(i));
  });

  it("fin de seance : bravo / rit, ou fatiguee si le temps du jour est atteint", () => {
    expect(new Set([expressionFinSeance(4, false), expressionFinSeance(5, false)])).toEqual(new Set(["bravo", "rit"]));
    expect(expressionFinSeance(4, true)).toBe("fatiguee");
  });

  it("aucun ecran n'utilise triste / peur / fachee / surprise (reserve aux emotions EMC)", () => {
    const src = resolve(__dirname, "..");
    const fichiers = (readdirSync(src, { recursive: true }) as string[]).filter(
      (f) => f.endsWith(".tsx") && !f.includes(".test.")
    );
    for (const f of fichiers) {
      const t = readFileSync(resolve(src, f), "utf8");
      expect(/expression=["{]+"?(triste|peur|fachee|surprise)"/.test(t), f).toBe(false);
    }
  });
});

describe("titreFinSeance (audit final B6)", () => {
  it("adapte le titre au score, toujours bienveillant", async () => {
    const { titreFinSeance, sousTitreFinSeance } = await import("./mascotte");
    expect(titreFinSeance("Lou", 15, 18)).toBe("Belle séance, Lou !");
    expect(titreFinSeance("Lou", 9, 18)).toBe("Bon travail, Lou !");
    expect(titreFinSeance("Lou", 0, 18)).toBe("Merci pour tes efforts, Lou !");
    expect(titreFinSeance("Lou", 0, 0)).toBe("À bientôt, Lou !");
    expect(sousTitreFinSeance(0)).toMatch(/village/);
    for (const [c, n] of [[0, 18], [0, 0], [3, 10]] as const) {
      expect(titreFinSeance("Lou", c, n)).not.toMatch(/dommage|rat[ée]|nul|perdu/i);
    }
  });
});
