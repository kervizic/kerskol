import { describe, it, expect } from "vitest";
import { PALIERS } from "./difficulte";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { grillesDuPalier, nbGrillesParPalier, FRUITS } from "./registre";
import { compterSolutions, compterSolutionsRelache, boutsDeGrille } from "./solveur";
import type { GrilleRelie } from "./relie";

function integrite(g: GrilleRelie, palierDef: { w: number; h: number; nPaires: number }) {
  expect(g.w).toBe(palierDef.w);
  expect(g.h).toBe(palierDef.h);
  expect(g.paires.length).toBe(palierDef.nPaires);
  const vues = new Set<number>();
  const fruits = new Set<string>();
  for (const p of g.paires) {
    expect(FRUITS[p.fruit]).toBeTruthy(); // fruit connu
    fruits.add(p.fruit);
    expect(p.chemin.length).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < p.chemin.length; i++) {
      const [r, c] = p.chemin[i];
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThan(g.h);
      expect(c).toBeGreaterThanOrEqual(0);
      expect(c).toBeLessThan(g.w);
      const k = r * g.w + c;
      expect(vues.has(k)).toBe(false); // aucun chevauchement
      vues.add(k);
      if (i > 0) {
        const [pr, pc] = p.chemin[i - 1];
        expect(Math.abs(pr - r) + Math.abs(pc - c)).toBe(1); // contigu
      }
    }
    const a = p.chemin[0];
    const b = p.chemin[p.chemin.length - 1];
    expect(a[0] === b[0] && a[1] === b[1]).toBe(false); // bouts distincts
  }
  expect(fruits.size).toBe(g.paires.length); // un fruit different par paire
  expect(vues.size).toBe(g.w * g.h); // grille entierement remplie
}

describe("grilles livrees — nombre", () => {
  it("au moins 40 grilles par palier", () => {
    const n = nbGrillesParPalier();
    for (const def of PALIERS) {
      expect(n[def.palier]).toBeGreaterThanOrEqual(40);
    }
  });
  it("identifiants uniques par palier", () => {
    for (const def of PALIERS) {
      const ids = grillesDuPalier(def.palier).map((g) => g.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe("grilles livrees — integrite (toutes)", () => {
  for (const def of PALIERS) {
    it(`palier ${def.palier} : toutes les grilles sont valides et remplies`, () => {
      for (const g of grillesDuPalier(def.palier)) integrite(g, def);
    });
  }
});

describe("grilles livrees — solution unique (verifiee par solveur)", () => {
  // Verification INDEPENDANTE de la generation : pour CHAQUE grille, le solveur
  // doit trouver exactement UNE solution couvrante. Ainsi la victoire basee sur
  // les regles (toute solution couvrante acceptee) correspond a la solution que
  // l'enfant doit trouver, et l'indice (chemin stocke) est compatible avec elle.
  // Le solveur est rapide (toutes les grilles en < 1 s), on les verifie TOUTES.
  for (const def of PALIERS) {
    const toutes = grillesDuPalier(def.palier);
    it(`palier ${def.palier} : les ${toutes.length} grilles ont une solution couvrante UNIQUE`, () => {
      const fautives: string[] = [];
      for (const g of toutes) {
        const n = compterSolutions(g.w, g.h, boutsDeGrille(g), 2);
        if (n !== 1) fautives.push(`${g.id}=${n}`);
      }
      expect(fautives).toEqual([]);
    }, 120_000);
  }
});

describe("grilles livrees — SANS RACCOURCI (solution unique meme sans remplissage)", () => {
  // Exigence de Manu : il ne doit exister AUCUNE facon de relier toutes les
  // paires (chemins simples disjoints) qui laisse une case vide. Equivalent : la
  // solution reste UNIQUE meme sans la regle « remplir toutes les cases », et
  // elle couvre 100 % de la grille. Le solveur RELACHE doit donc compter
  // EXACTEMENT 1 solution pour CHAQUE grille servie.
  for (const def of PALIERS) {
    const toutes = grillesDuPalier(def.palier);
    it(`palier ${def.palier} : les ${toutes.length} grilles sont sans raccourci (relache = 1)`, () => {
      const fautives: string[] = [];
      for (const g of toutes) {
        const n = compterSolutionsRelache(g.w, g.h, boutsDeGrille(g), 2);
        if (n !== 1) fautives.push(`${g.id}=${n}`);
      }
      expect(fautives).toEqual([]);
    }, 120_000);
  }
});

describe("echelle 2 (30/11) : identifiants, symetries, sources", () => {
  const toutes = PALIERS.flatMap((d) => grillesDuPalier(d.palier));

  it("identifiants r<palier>-NNN (jamais confondus avec l'historique p<palier>-NNN)", () => {
    for (const g of toutes) expect(g.id, g.id).toMatch(new RegExp(`^r${g.palier}-\\d{3}$`));
  });

  it("aucune grille n'est la rotation ou le miroir d'une autre du meme palier", () => {
    for (const def of PALIERS) {
      const vues = new Set<string>();
      for (const g of grillesDuPalier(def.palier)) {
        const n = g.w;
        const T = [
          (r: number, c: number) => [r, c], (r: number, c: number) => [c, n - 1 - r],
          (r: number, c: number) => [n - 1 - r, n - 1 - c], (r: number, c: number) => [n - 1 - c, r],
          (r: number, c: number) => [r, n - 1 - c], (r: number, c: number) => [n - 1 - r, c],
          (r: number, c: number) => [c, r], (r: number, c: number) => [n - 1 - c, n - 1 - r],
        ];
        const sigs = T.map((t) =>
          g.paires
            .map((p) => {
              const [a, b] = [p.chemin[0], p.chemin[p.chemin.length - 1]].map(([r, c]) => t(r, c).join(","));
              return [a, b].sort().join("-");
            })
            .sort()
            .join("|")
        );
        const canon = [...sigs].sort()[0];
        expect(vues.has(canon), `${g.id} doublon par symetrie`).toBe(false);
        vues.add(canon);
      }
    }
  });

  it("grilles importees : licence permissive (MIT/BSD/Apache/zlib/CC0/CC-BY) et creditees", () => {
    const credits = readFileSync(resolve(__dirname, "../../../../docs/credits-images.md"), "utf8");
    for (const g of toutes.filter((x) => (x as { source?: string }).source)) {
      const src = (g as { source?: string }).source!;
      expect(src, g.id).toMatch(/\((MIT|BSD|Apache|zlib|CC0|CC-BY)/);
      const depot = src.split(" ")[0];
      expect(credits.includes(depot), `${depot} absent de docs/credits-images.md`).toBe(true);
    }
  });

  it("chemins plus longs qu'avant : longueur moyenne >= 5 cases a chaque palier", () => {
    for (const def of PALIERS) {
      const gs = grillesDuPalier(def.palier);
      const moy = gs.reduce((s, g) => s + (g.w * g.h) / g.paires.length, 0) / gs.length;
      expect(moy, `palier ${def.palier}`).toBeGreaterThanOrEqual(5);
    }
  });
});

describe("verificateur sans raccourci — regression p2-038", () => {
  // L'ANCIENNE grille p2-038 (figee ici) laissait relier les 4 paires en laissant
  // 2 cases vides (le citron prenait un raccourci). Le verificateur DOIT la
  // rejeter : le solveur relache y trouve au moins 2 solutions.
  const ancienneP2_038: GrilleRelie = {
    id: "p2-038",
    palier: 2,
    w: 5,
    h: 5,
    paires: [
      { fruit: "citron", chemin: [[4, 4], [4, 3], [4, 2], [4, 1], [4, 0], [3, 0], [3, 1]] },
      { fruit: "banane", chemin: [[3, 2], [2, 2], [2, 1], [2, 0]] },
      { fruit: "orange-fruit", chemin: [[1, 0], [0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [3, 4], [3, 3]] },
      { fruit: "pasteque", chemin: [[2, 3], [1, 3], [1, 2], [1, 1]] },
    ],
  };
  it("l'ancienne p2-038 a plusieurs solutions relachees (rejetee)", () => {
    const n = compterSolutionsRelache(
      ancienneP2_038.w,
      ancienneP2_038.h,
      boutsDeGrille(ancienneP2_038),
      3
    );
    expect(n).toBeGreaterThanOrEqual(2);
  });
  it("sa solution couvrante reste pourtant unique (le piege : couvrante=1, relache>=2)", () => {
    const n = compterSolutions(
      ancienneP2_038.w,
      ancienneP2_038.h,
      boutsDeGrille(ancienneP2_038),
      2
    );
    expect(n).toBe(1);
  });
});
