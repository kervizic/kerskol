// Chiffre d'un rang (A) et nombre a trous (B), 10/12 : « quelle est la valeur du
// chiffre des dizaines ? » etait un piege. On verifie :
//  - la bonne reponse sur les cas limites (chiffre 0, unites, milliers) ;
//  - l'enonce ET la correction se lisent ENTIEREMENT par morceaux pour
//    n'importe quel nombre, une fois les morceaux en attente fabriques ;
//  - les morceaux manquants du manifest = exactement
//    tools/tts/data/cles_valeur_chiffre_court.txt = BRIQUES_EN_ATTENTE (5 cles).
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generateExercise, type GeneratedExercise } from "../../domain/calcul/generator";
import { SEED_SOURCES } from "../../domain/calcul/seedSources";
import { BRIQUES_EN_ATTENTE, correctionEnCles, enonceEnCles, enonceEnClesCible } from "./verbalize";
import { sequenceJouable, type VoixManifest } from "./manifest";

const url = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const manifest: VoixManifest = JSON.parse(readFileSync(url("../../../public/voix/manifest.json"), "utf8"));
const CLES_A_FAIRE = readFileSync(url("../../../../tools/tts/data/cles_valeur_chiffre_court.txt"), "utf8")
  .split("\n")
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith("#"));

const SRC = SEED_SOURCES.find((s) => s.competence === "MA.NUM.DECOMPOSER" && s.niveau === 3)!;
const gen = (variante: "chiffre" | "trou", seed: number): GeneratedExercise =>
  generateExercise({ ...SRC, params: { ...SRC.params, variante } }, seed);
const SEEDS = Array.from({ length: 3000 }, (_, i) => i * 7919 + 13);
const RANGS: Record<string, number> = { milliers: 1000, centaines: 100, dizaines: 10, "unités": 1 };

describe("A : « Dans N, quel est le chiffre des … ? »", () => {
  const exs = SEEDS.map((s) => gen("chiffre", s));
  it("la reponse est le CHIFFRE du rang, la correction le dit et rien d'autre", () => {
    for (const ex of exs) {
      const m = /^Dans (\d{4}), quel est le chiffre des (milliers|centaines|dizaines|unités) \?$/.exec(ex.prompt);
      expect(m, ex.prompt).toBeTruthy();
      const [n, rang] = [Number(m![1]), m![2]];
      const chiffre = Math.floor(n / RANGS[rang]) % 10;
      expect(ex.answer, ex.prompt).toBe(chiffre);
      expect(ex.verif).toEqual({ op: "val", a: chiffre, b: 0 });
      expect(ex.correction).toBe(`Dans ${n}, le chiffre des ${rang} est ${chiffre}.`);
    }
  });
  it("cas limites rencontres : chiffre 0, unites, milliers", () => {
    expect(exs.some((e) => e.answer === 0 && /dizaines|centaines|unités/.test(e.prompt))).toBe(true);
    expect(exs.some((e) => /unités/.test(e.prompt))).toBe(true);
    expect(exs.some((e) => /milliers/.test(e.prompt) && e.answer === Number(e.prompt.slice(5, 6)))).toBe(true);
  });
  it("exemples fixes", () => {
    const ex7405 = exs.find((e) => /^Dans \d0\d\d, quel est le chiffre des centaines/.test(e.prompt))!;
    expect(ex7405.answer).toBe(0);
  });
});

describe("B : nombre a trous « N = 7000 + 400 + … + 8 »", () => {
  const exs = SEEDS.map((s) => gen("trou", s));
  it("4 rangs (0 compris), trou jamais sur un 0, reponse = terme manquant", () => {
    for (const ex of exs) {
      const m = /^(\d{4}) = (\S+) \+ (\S+) \+ (\S+) \+ (\S+)$/.exec(ex.prompt.replace("[q]", "…"));
      expect(m, ex.prompt).toBeTruthy();
      const n = Number(m![1]);
      const attendus = [1000, 100, 10, 1].map((p) => (Math.floor(n / p) % 10) * p);
      const affiches = m!.slice(2);
      const trou = affiches.indexOf("…");
      expect(trou, ex.prompt).toBeGreaterThanOrEqual(0);
      affiches.forEach((t, i) => i !== trou && expect(Number(t), ex.prompt).toBe(attendus[i]));
      expect(ex.answer, ex.prompt).toBe(attendus[trou]);
      expect(ex.answer, ex.prompt).toBeGreaterThan(0);
      expect(ex.verif).toEqual({ op: "val", a: attendus[trou], b: 0 });
      expect(ex.correction).toBe(`${n} = ${attendus.join(" + ")}.`);
      expect(ex.correction).not.toMatch(/billet|valeur|Donc/);
    }
  });
  it("cas limites rencontres : rang a 0 affiche, trou aux unites, trou aux milliers", () => {
    expect(exs.some((e) => / \+ 0( \+|$)/.test(e.prompt))).toBe(true);
    expect(exs.some((e) => /\+ \[q\]$/.test(e.prompt))).toBe(true);
    expect(exs.some((e) => /^\d{4} = \[q\] \+/.test(e.prompt))).toBe(true);
  });
  it("la case reponse est DANS l'egalite", () => {
    expect(exs.every((e) => (e.prompt.match(/\[q\]/g) ?? []).length === 1)).toBe(true);
  });
});

describe("voix : A et B lus entierement par morceaux, pour n'importe quel nombre", () => {
  const exs = SEEDS.flatMap((s) => [gen("chiffre", s), gen("trou", s)]);
  const requis = new Set<string>();
  const nonCouverts: string[] = [];
  for (const ex of exs) {
    const cible = enonceEnClesCible(ex.prompt);
    if (!cible.toutCouvert) nonCouverts.push(ex.prompt);
    cible.cles.forEach((c) => requis.add(c));
    correctionEnCles(ex.correction!).forEach((c) => requis.add(c));
  }

  it("enonces : tous les mots lus (aucun saute) une fois les morceaux en ligne", () => {
    expect(nonCouverts).toEqual([]);
  });

  it("corrections : jouables des aujourd'hui (morceaux deja en ligne)", () => {
    for (const ex of exs) expect(sequenceJouable(manifest, correctionEnCles(ex.correction!)), ex.correction).toBe(true);
  });

  it("morceaux requis : en ligne, sinon dans cles_valeur_chiffre_court.txt ET en attente (inertes)", () => {
    const fichier = new Set(CLES_A_FAIRE);
    for (const c of requis) {
      if (manifest.keys[c]) continue;
      expect(fichier.has(c), `${c} absent du manifest et de la liste a fabriquer`).toBe(true);
      expect(BRIQUES_EN_ATTENTE.has(c), `${c} absent du manifest mais actif`).toBe(true);
    }
    // la liste a fabriquer = exactement les morceaux nouveaux (ni plus, ni moins)
    expect(CLES_A_FAIRE.every((c) => requis.has(c)), "cle inutile dans la liste").toBe(true);
  });

  it("une fois les morceaux en ligne : enonce lu en entier, sans aucun mot saute", () => {
    if (CLES_A_FAIRE.some((c) => !manifest.keys[c])) return; // pas encore deployes
    for (const ex of exs) {
      const cles = enonceEnCles(ex.prompt);
      expect(cles, ex.prompt).toEqual(enonceEnClesCible(ex.prompt).cles);
      expect(sequenceJouable(manifest, cles), ex.prompt).toBe(true);
    }
  });

  it("lecture attendue (une fois les morceaux en ligne)", () => {
    expect(enonceEnClesCible("Dans 7458, quel est le chiffre des dizaines ?").cles).toEqual([
      "frag:dans", "num:7000", "num:458", "frag:quel-est-le-chiffre-des-dizaines",
    ]);
    expect(enonceEnClesCible("7405 = 7000 + 400 + [q] + 5").cles).toEqual([
      "num:7000", "num:405", "op:egale", "num:7000", "op:plus", "num:400", "op:plus", "frag:combien", "op:plus", "num:5",
    ]);
    // case en fin d'operation : toujours sans son
    expect(enonceEnClesCible("7458 = 7000 + 400 + 50 + [q]").cles.at(-1)).toBe("op:plus");
    expect(correctionEnCles("Dans 7405, le chiffre des dizaines est 0.")).toEqual([
      "frag:dans", "num:7000", "num:405", "frag:le-chiffre-des-dizaines-est", "num:0",
    ]);
  });

  it("en attendant les sons : enonce lu comme avant (nombres seuls), jamais muet", () => {
    for (const ex of exs.slice(0, 200)) expect(sequenceJouable(manifest, enonceEnCles(ex.prompt)), ex.prompt).toBe(true);
  });
});
