import { describe, it, expect } from "vitest";
import {
  nombreEnCles,
  enonceEnCles,
  enonceLuEnEntier,
  decimalEnCles,
  CLES_MOTS_ENONCE,
  BRIQUES_EN_ATTENTE,
  CLE_VIRGULE,
  correctionEnCles,
  fragmentsDeCorrection,
  slugFragment,
} from "./verbalize";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { sequenceJouable, type VoixManifest } from "./manifest";

describe("nombreEnCles : decomposition d'un nombre en cles de clips", () => {
  it("0..999 -> une seule cle", () => {
    expect(nombreEnCles(0)).toEqual(["num:0"]);
    expect(nombreEnCles(27)).toEqual(["num:27"]);
    expect(nombreEnCles(999)).toEqual(["num:999"]);
  });
  it("milliers ronds -> une cle millier", () => {
    expect(nombreEnCles(1000)).toEqual(["num:1000"]);
    expect(nombreEnCles(10000)).toEqual(["num:10000"]);
  });
  it("millier + reste -> deux cles", () => {
    expect(nombreEnCles(2534)).toEqual(["num:2000", "num:534"]);
    expect(nombreEnCles(1001)).toEqual(["num:1000", "num:1"]);
  });
  it("hors plage -> vide (pas de clip, pas de voix)", () => {
    expect(nombreEnCles(-1)).toEqual([]);
    expect(nombreEnCles(10001)).toEqual([]);
    expect(nombreEnCles(3.5)).toEqual([]);
  });
});

describe("enonceEnCles : assemblage d'un enonce de calcul", () => {
  // 5 exemples representatifs (voir docs/voix.md : jugement d'oreille)
  it("27 ÷ 3", () => {
    expect(enonceEnCles("27 ÷ 3")).toEqual(["num:27", "op:divise", "num:3"]);
  });
  it("8 × 7", () => {
    expect(enonceEnCles("8 × 7")).toEqual(["num:8", "op:fois", "num:7"]);
  });
  it("245 + 130", () => {
    expect(enonceEnCles("245 + 130")).toEqual(["num:245", "op:plus", "num:130"]);
  });
  it("amorce « Combien font » + soustraction avec − (U+2212)", () => {
    expect(enonceEnCles("Combien font 100 − 45 ?")).toEqual([
      "amorce:combien-font",
      "num:100",
      "op:moins",
      "num:45",
    ]);
  });
  it("grand nombre assemble millier + reste : 2534 = 1200", () => {
    expect(enonceEnCles("1200 = ?")).toEqual(["num:1000", "num:200", "op:egale"]);
  });
  it("jetons inconnus ignores (l'app marche sans voix sur ces jetons)", () => {
    expect(enonceEnCles("La suite : 5 ; 6 ; 7")).toEqual(["num:5", "num:6", "num:7"]);
  });
});

describe("correctionEnCles : correction de maths en briques", () => {
  it("calcul pur avec egalite", () => {
    expect(correctionEnCles("8 + 8 = 16.")).toEqual(["num:8", "op:plus", "num:8", "op:egale", "num:16"]);
  });
  it("fragments de phrase + nombres + operateurs, dans l'ordre", () => {
    expect(correctionEnCles("Je pars du plus grand, 7, et j'ajoute 2, ca fait 9.")).toEqual([
      "frag:je-pars-du-plus-grand",
      "num:7",
      "frag:et-j-ajoute",
      "num:2",
      "frag:ca-fait",
      "num:9",
    ]);
  });
  it("fragment interieur entre deux nombres", () => {
    expect(correctionEnCles("8 + 8, c'est un double : 16.")).toEqual([
      "num:8", "op:plus", "num:8", "frag:c-est-un-double", "num:16",
    ]);
  });
  it("decimale -> cle absente (non jouable, repli prose)", () => {
    expect(correctionEnCles("2,5 plus 1,3 font 3,8.")).toContain("num:_decimal");
  });
  it("comparateur < sans brique -> cle absente (non jouable)", () => {
    expect(correctionEnCles("7 < 9")).toEqual(["num:7", "op:_sans_brique", "num:9"]);
  });
  it("nombre hors catalogue -> cle absente", () => {
    expect(correctionEnCles("10001 est grand")).toEqual(["num:10001", "frag:est-grand"]);
  });
  it("GARDE-FOU : un trait d'union de mot n'est JAMAIS un operateur (fais-tu)", () => {
    // La correction ne doit pas injecter d'op:moins a cause du « - » de « fais-tu ».
    const cles = correctionEnCles("Que fais-tu ? Tu avais 12 objets.");
    expect(cles).not.toContain("op:moins");
    expect(cles).toContain("num:12");
  });
  it("fragmentsDeCorrection expose le texte a generer", () => {
    expect(fragmentsDeCorrection("Je pars du plus grand, 7, et j'ajoute 2, ca fait 9.")).toEqual([
      { cle: "frag:je-pars-du-plus-grand", texte: "Je pars du plus grand" },
      { cle: "frag:et-j-ajoute", texte: "et j'ajoute" },
      { cle: "frag:ca-fait", texte: "ca fait" },
    ]);
  });
  it("slugFragment : minuscule, sans accent, non-alphanum -> tiret", () => {
    expect(slugFragment("Résultat :")).toBe("resultat");
    expect(slugFragment("c'est")).toBe("c-est");
  });
});

// Retour d'Iris (08/12) : « Combien de fois 5 dans 35 ? » etait lu sans « dans ».
describe("enonceEnCles : plus aucun mot saute dans les enonces courts", () => {
  const manifest: VoixManifest = JSON.parse(
    readFileSync(fileURLToPath(new URL("../../../public/voix/manifest.json", import.meta.url)), "utf8"),
  );

  it("« Combien de fois N dans N ? » lit « dans », pour plusieurs valeurs", () => {
    for (const [a, b] of [[5, 35], [2, 12], [9, 81], [7, 70], [10, 100]]) {
      const t = `Combien de fois ${a} dans ${b} ?`;
      expect(enonceEnCles(t)).toEqual(["amorce:combien-de-fois", `num:${a}`, "frag:dans", `num:${b}`]);
      expect(sequenceJouable(manifest, enonceEnCles(t))).toBe(true);
      expect(enonceLuEnEntier(t)).toBe(true);
    }
  });

  it("amorces deja enregistrees, maintenant branchees", () => {
    expect(enonceEnCles("Comment se lit le nombre 69 ?")).toEqual(["amorce:comment-se-lit", "num:69"]);
    expect(enonceEnCles("Écris en lettres le nombre 6932.")).toEqual(["amorce:ecris-en-lettres", "num:6000", "num:932"]);
  });

  it("« Combien font le quart de 16 ? » ne devient plus « combien font seize »", () => {
    expect(enonceEnCles("Combien font le quart de 16 ? [q]")).toEqual(["amorce:combien-font", "frag:le-quart-de", "num:16"]);
    expect(enonceEnCles("Combien font la moitié de 14 ? [q]")).toEqual(["amorce:combien-font", "frag:la-moitie-de", "num:14"]);
  });

  it("unites lues (conversions, heures)", () => {
    expect(enonceEnCles("17 cm = [q] mm")).toEqual(["num:17", "frag:cm", "op:egale", "frag:mm"]);
    expect(enonceEnCles("3 L = [q] dL")).toEqual(["num:3", "frag:l", "op:egale", "frag:dl"]);
    expect(enonceEnCles("2 h 30 = [q] min")).toEqual(["num:2", "frag:h", "num:30", "op:egale", "frag:min"]);
    expect(enonceEnCles("12 h 30")).toEqual(["num:12", "frag:h", "num:30"]);
  });

  it("enonce redige non entierement couvert : lecture inchangee (nombres seuls)", () => {
    const t = "Combien font 5 km en m ? (1 km = 1 000 m)";
    expect(enonceEnCles(t)).toEqual(["amorce:combien-font", "num:5", "num:1", "op:egale", "num:1000"]);
    expect(enonceLuEnEntier(t)).toBe(false);
    // « dans » en tete de phrase (pas entre deux nombres) n'est pas lu seul.
    expect(enonceEnCles("Dans 5531, quelle est la valeur du chiffre des unités ?")).toEqual(["num:5000", "num:531"]);
  });

  it("decimaux : la virgule n'est plus avalee (jamais « quatre trente-huit »)", () => {
    expect(decimalEnCles("4,38")).toEqual(["num:4", CLE_VIRGULE, "num:38"]);
    expect(decimalEnCles("2,02")).toEqual(["num:2", CLE_VIRGULE, "num:0", "num:2"]);
    expect(decimalEnCles("0,9")).toEqual(["num:0", CLE_VIRGULE, "num:9"]);
    expect(enonceEnCles("Calcule : 4,38 + 5,25")).toEqual([...decimalEnCles("4,38"), "op:plus", ...decimalEnCles("5,25")]);
    // Tant que le son « virgule » n'existe pas : non jouable (bouton grise), jamais un nombre faux.
    if (!manifest.keys[CLE_VIRGULE]) expect(sequenceJouable(manifest, enonceEnCles("Calcule : 4,38 + 5,25"))).toBe(false);
    // « 369, 721 » (liste) n'est pas un decimal.
    expect(enonceEnCles("Parmi 369, 721, 656, quel est le plus grand ?")).toEqual(["num:369", "num:721", "num:656"]);
  });

  it("toutes les briques de mots utilisees existent dans le manifeste servi", () => {
    for (const c of CLES_MOTS_ENONCE) expect(manifest.keys[c], c).toBeTruthy();
  });

  it("briques en attente : aucune n'est deja en ligne (sinon la retirer de BRIQUES_EN_ATTENTE)", () => {
    for (const c of BRIQUES_EN_ATTENTE) expect(manifest.keys[c], `${c} est en ligne : l'activer`).toBeFalsy();
  });

  it("« reste » : lu seulement une fois son son en ligne", () => {
    const cles = enonceEnCles("57 ÷ 2 = [q] reste [r]");
    expect(cles.includes("frag:reste")).toBe(!BRIQUES_EN_ATTENTE.has("frag:reste"));
  });
});
