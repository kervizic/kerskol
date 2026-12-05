// Ordre de lecture d'un ecran (lecture auto et « Relire ») : consigne, puis les
// mots/phrases a classer pour Vivre ensemble / Questionner le monde ; les
// enonces de maths restent lus SEULS, comme avant.
import { describe, it, expect } from "vitest";
import type { GeneratedExercise } from "../../domain/calcul/generator";
import { textesEcran } from "./textesExercice";
import { ordreAffiche } from "../melangeOrdre";

describe("textesEcran", () => {
  it("tri : consigne puis chaque mot, dans l'ordre de l'ecran", () => {
    const ex = {
      saisie: "qm", prompt: "Classe chaque mot : mot poli, ou pas poli ?",
      qm: { cle: "emc-res-pol-n2-b", format: "tri", consigne: "Classe chaque mot : mot poli, ou pas poli ?", options: ["merci", "s'il te plaît", "pardon", "tais-toi"], bins: ["mot poli", "pas poli"], attendu: "", explication: "" },
    } as unknown as GeneratedExercise;
    expect(textesEcran(ex)).toEqual(["Classe chaque mot : mot poli, ou pas poli ?", "merci", "s'il te plaît", "pardon", "tais-toi"]);
  });
  it("ordre : les cartes dans l'ordre ou elles sont affichees (melangees)", () => {
    const labels = ["a", "b", "c"];
    const ex = { saisie: "qm", prompt: "Range.", qm: { cle: "k1", format: "ordre", consigne: "Range.", options: labels, attendu: "a>b>c", explication: "" } } as unknown as GeneratedExercise;
    expect(textesEcran(ex)).toEqual(["Range.", ...ordreAffiche(labels, "k1")]);
    expect(textesEcran(ex).slice(1)).not.toEqual(labels);
  });
  it("maths : l'enonce seul (lecture inchangee)", () => {
    const ex = { saisie: "clavier", prompt: "Il manque combien à 46 pour faire 50 ?" } as unknown as GeneratedExercise;
    expect(textesEcran(ex)).toEqual(["Il manque combien à 46 pour faire 50 ?"]);
  });
});
