// Corrections « pourquoi » (03/12) : chaque gabarit est verifie sur TOUTES les
// valeurs que les generateurs peuvent produire (ou un large echantillon) :
// - chaque egalite ecrite « a op b (op c) = d » est recalculee ;
// - la conclusion « Donc ... » donne le bon resultat ;
// - pas d'accord faux (« 1 dizaines », « 0 unités »), pas de « on ajoute un zero »,
//   pas de mot sans accent de la liste noire, au plus un « = » par etape ;
// - exemples exacts (dont la formulation × 10 / × 100 validee par Manu).
// Ecrit aussi les EXEMPLES par style pour la voix (VOIX_WRITE_V2=1) :
// tools/tts/data/exemples-corrections-v2.json (lu par test_parle_maths.py).
import { describe, it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as C from "./corrections";
import { enLettres, generateExercise } from "./generator";
import { makeRng, intBetween } from "./rng";
import { SEED_SOURCES } from "./seedSources";

const fmtEspace = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const euro = (c: number) => (c % 100 === 0 ? `${fmtEspace(c / 100)} €` : `${fmtEspace(Math.floor(c / 100))} € ${String(c % 100).padStart(2, "0")}`);

// --- verifications communes ------------------------------------------------
const NB = String.raw`\d{1,3}(?: \d{3})*`;
const RE_EGALITE = new RegExp(String.raw`(?<![\d/,])(${NB}(?: [+−×÷] ${NB})+) = (${NB})(?![\d/])`, "g");
const num = (s: string) => Number(s.replace(/ /g, ""));
function evalExpr(e: string): number {
  const t = e.split(/ ([+−×÷]) /);
  let v = num(t[0]);
  for (let i = 1; i < t.length; i += 2) {
    const b = num(t[i + 1]);
    v = t[i] === "+" ? v + b : t[i] === "−" ? v - b : t[i] === "×" ? v * b : v / b;
  }
  return v;
}
const LISTE_NOIRE = /\b(unites|Unites|[Rr]esultat|moitie|entieres?|enti[eè]res?|fleche|s'ecrit|apres|epaisseur|piece|partage en deux|complete a)\b|\b(aller|poser|est|complète) a\b|\ba (la dizaine|gauche|poser)\b/;
const ACCORD_FAUX = /(?<![\d ])[01] (dizaines|centaines|milliers|unités|parts|graduations|chiffres|minutes|paquets|semaines|jours|billets|doigts|bonbons)\b/;

function verifier(t: string, resultat?: number | string): void {
  expect(t, t).not.toMatch(/undefined|NaN|Infinity|\[object/);
  expect(t, t).not.toMatch(/ajout\w* (un|deux|des|trois) zéros?/i);
  // refuse par Manu (03/12) : « Ça veut dire quoi ? On remplace les unités par 0 ? »
  expect(t, t).not.toMatch(/à la place des unités|ajoute un zéro|ajouter un zéro|écrit (un|deux|trois) zéros?/i);
  expect(t, t).not.toMatch(LISTE_NOIRE);
  expect(t, t).not.toMatch(ACCORD_FAUX);
  // chaque egalite ecrite est juste (« + 1 de retenue » compte comme + 1)
  const calc = t.replace(/ de retenue/g, "");
  for (const m of calc.matchAll(RE_EGALITE)) {
    const suite = /^, et il reste (\d+)/.exec(calc.slice((m.index ?? 0) + m[0].length));
    const div = /^(\d+) ÷ (\d+)$/.exec(m[1]);
    if (suite && div) {
      // division avec reste : dividende = diviseur × quotient + reste, reste < diviseur
      const [n, d, q, r] = [num(div[1]), num(div[2]), num(m[2]), num(suite[1])];
      expect(d * q + r, `${m[0]}${suite[0]} dans : ${t}`).toBe(n);
      expect(r, t).toBeLessThan(d);
    } else expect(evalExpr(m[1]), `${m[0]} dans : ${t}`).toBe(num(m[2]));
  }
  // au plus un « = » par etape (une etape = phrase, ou morceau coupe par « : » / « , donc »)
  for (const etape of t.split(/\. |: |, donc /)) expect((etape.match(/ = /g) ?? []).length, `${etape} dans : ${t}`).toBeLessThanOrEqual(1);
  if (resultat !== undefined) {
    const fin = t.slice(t.lastIndexOf("Donc"));
    expect(t.includes("Donc"), t).toBe(true);
    expect(fin, t).toContain(String(resultat));
  }
}

// --- exemples par style (3 valeurs dont un cas limite) -----------------------
const EXEMPLES: { style: string; cas: string[] }[] = [
  { style: "Table de 2 (double)", cas: [C.correctionTable(2, 7), C.correctionTable(2, 1), C.correctionTable(2, 10)] },
  { style: "Table de 3 (2 fois et encore 1 fois)", cas: [C.correctionTable(3, 6), C.correctionTable(3, 1), C.correctionTable(3, 10)] },
  { style: "Table de 4 (double du double)", cas: [C.correctionTable(4, 6), C.correctionTable(4, 1), C.correctionTable(4, 10)] },
  { style: "Table de 5 (moitié de 10 fois)", cas: [C.correctionTable(5, 7), C.correctionTable(5, 1), C.correctionTable(5, 9)] },
  { style: "Tables de 6 et 8 (double de 3 fois / 4 fois)", cas: [C.correctionTable(6, 7), C.correctionTable(8, 1), C.correctionTable(8, 9)] },
  { style: "Table de 7 (5 fois et 2 fois)", cas: [C.correctionTable(7, 8), C.correctionTable(7, 1), C.correctionTable(7, 10)] },
  { style: "Table de 9 (10 fois moins 1 fois)", cas: [C.correctionTable(9, 6), C.correctionTable(9, 1), C.correctionTable(9, 10)] },
  { style: "Combien de fois t dans p", cas: [C.correctionCombienDeFois(3, 6), C.correctionCombienDeFois(7, 1), C.correctionCombienDeFois(9, 10)] },
  { style: "Commutativité", cas: [C.correctionCommutativite(7, 3), C.correctionCommutativite(2, 10), C.correctionCommutativite(4, 4)] },
  { style: "Tables × dizaines (70 × 8, 7 × 80)", cas: [C.correctionTableDizaines(7, 8, "ligne"), C.correctionTableDizaines(7, 8, "colonne"), C.correctionTableDizaines(2, 1, "colonne")] },
  { style: "× 10", cas: [C.correctionMulFacteur(55, 10), C.correctionMulFacteur(2, 10), C.correctionMulFacteur(99, 10)] },
  { style: "× 100", cas: [C.correctionMulFacteur(7, 100), C.correctionMulFacteur(51, 100), C.correctionMulFacteur(10, 100)] },
  { style: "× 20 et × 50", cas: [C.correctionMulFacteur(35, 20), C.correctionMulFacteur(23, 50), C.correctionMulFacteur(2, 50)] },
  { style: "Double", cas: [C.correctionDouble(7), C.correctionDouble(1), C.correctionDouble(100), C.correctionDouble(37), C.correctionDouble(25)] },
  { style: "Moitié", cas: [C.correctionMoitie(14), C.correctionMoitie(2), C.correctionMoitie(100), C.correctionMoitie(34), C.correctionMoitie(50)] },
  { style: "Doubles et presque doubles", cas: [C.correctionDoublePresque(4, 5), C.correctionDoublePresque(1, 2), C.correctionDoublePresque(8, 8)] },
  { style: "Addition simple (partir du plus grand)", cas: [C.correctionPlusGrand(2, 7), C.correctionPlusGrand(1, 8), C.correctionPlusGrand(4, 4)] },
  { style: "Passage par 10", cas: [C.correctionPassage10(8, 9), C.correctionPassage10(9, 3), C.correctionPassage10(6, 4)] },
  { style: "Terme manquant (addition à trou)", cas: [C.correctionTermeManquant(7, 13, true), C.correctionTermeManquant(9, 18, false), C.correctionTermeManquant(2, 11, true)] },
  { style: "Ajouter / enlever des dizaines entières", cas: [C.correctionDizainesEntieres(31, 40, true), C.correctionDizainesEntieres(43, 30, false), C.correctionDizainesEntieres(89, 40, true)] },
  { style: "+ 9, + 19, − 9", cas: [C.correctionProcheDizaine(47, 9), C.correctionProcheDizaine(17, 19), C.correctionProcheDizaine(10, -9)] },
  { style: "Ordre de grandeur (approximation)", cas: [C.correctionOrdreGrandeur(369, 72, false), C.correctionOrdreGrandeur(160, 55, true), C.correctionOrdreGrandeur(995, 95, true)] },
  { style: "Complément à 10", cas: [C.correctionComplementCible(2, 10), C.correctionComplementCible(9, 10), C.correctionComplementCible(5, 10)] },
  { style: "Complément à 100 / 1000 (dizaines ou centaines entières)", cas: [C.correctionComplementCible(20, 100), C.correctionComplementCible(90, 100), C.correctionComplementCible(500, 1000)] },
  { style: "Complément à 100 / 1000 (par la dizaine suivante)", cas: [C.correctionComplementCible(19, 100), C.correctionComplementCible(99, 100), C.correctionComplementCible(370, 1000)] },
  { style: "Complément à la dizaine / centaine / millier au-dessus", cas: [C.correctionComplementRang(46, 50, 10), C.correctionComplementRang(702, 800, 100), C.correctionComplementRang(5837, 6000, 1000)] },
  { style: "Division exacte", cas: [C.correctionDivisionExacte(18, 2), C.correctionDivisionExacte(5, 5), C.correctionDivisionExacte(50, 5)] },
  { style: "Division exacte ÷ 10 / ÷ 100 (billets)", cas: [C.correctionDivisionExacte(450, 10), C.correctionDivisionExacte(20, 10), C.correctionDivisionExacte(1200, 100), C.correctionDivisionExacte(9900, 100)] },
  { style: "Division avec reste", cas: [C.correctionDivisionReste(11, 5), C.correctionDivisionReste(78, 2), C.correctionDivisionReste(45, 50)] },
  { style: "Division avec reste ÷ 10 / ÷ 100 (billets)", cas: [C.correctionDivisionReste(987, 10), C.correctionDivisionReste(435, 100), C.correctionDivisionReste(75, 100), C.correctionDivisionReste(300, 100)] },
  { style: "Addition posée", cas: [C.correctionAdditionPosee([497, 345]), C.correctionAdditionPosee([30, 47]), C.correctionAdditionPosee([5958, 8585])] },
  { style: "Soustraction posée", cas: [C.correctionSoustractionPosee(64, 27), C.correctionSoustractionPosee(84, 21), C.correctionSoustractionPosee(5003, 7)] },
  { style: "Multiplication posée", cas: [C.correctionMultiplicationPosee(576, 4), C.correctionMultiplicationPosee(31, 3), C.correctionMultiplicationPosee(999, 9)] },
  { style: "Écrire un nombre dicté en lettres", cas: [C.correctionEcrire(253, enLettres(253)), C.correctionEcrire(5006, enLettres(5006)), C.correctionEcrire(21, enLettres(21))] },
  { style: "Décomposer par rang", cas: [C.correctionDecomposer(1186, 4), C.correctionDecomposer(250, 3), C.correctionDecomposer(1000, 4)] },
  { style: "Chiffre d'un rang", cas: [C.correctionChiffreRang(4528, 100), C.correctionChiffreRang(3071, 10), C.correctionChiffreRang(1236, 1000)] },
  { style: "Nombre à trous (décomposition)", cas: [C.correctionDecompositionTrou(7458), C.correctionDecompositionTrou(7405), C.correctionDecompositionTrou(1000)] },
  { style: "Nombre de dizaines / centaines (billets)", cas: [C.correctionCompterRangs(4435, 100), C.correctionCompterRangs(1307, 10), C.correctionCompterRangs(100, 100), C.correctionCompterRangs(2000, 100), C.correctionCompterRangs(47, 10)] },
  { style: "Comparer deux nombres", cas: [C.correctionComparer(1850, 1849), C.correctionComparer(84, 100), C.correctionComparer(98, 98)] },
  { style: "Le plus grand d'une liste", cas: [C.correctionRanger([3695, 7212, 6562]), C.correctionRanger([7322, 7301, 1450]), C.correctionRanger([999, 1000, 87])] },
  { style: "Centaine juste en dessous (encadrer)", cas: [C.correctionEncadrer(5085, 100), C.correctionEncadrer(101, 100), C.correctionEncadrer(9999, 1000)] },
  { style: "Nombre juste avant / après", cas: [C.correctionVoisin(182, true), C.correctionVoisin(1000, false), C.correctionVoisin(999, true)] },
  { style: "Suite de 10 en 10, de 100 en 100", cas: [C.correctionBond(1806, 10, true), C.correctionBond(1996, 10, true), C.correctionBond(105, 100, false)] },
  { style: "Droite graduée", cas: [C.correctionDroite(0, 100, 900), C.correctionDroite(300, 100, 400), C.correctionDroite(2000, 1000, 9000)] },
  { style: "Conversion (grande unité vers petite)", cas: [C.correctionConversion(2, "kg", "g", 1000), C.correctionConversion(1, "m", "cm", 100), C.correctionConversion(3, { s: "semaine", p: "semaines" }, { s: "jour", p: "jours" }, 7)] },
  { style: "Conversion (petite unité vers grande)", cas: [C.correctionConversionInverse(3, "m", "cm", 100), C.correctionConversionInverse(1, { s: "semaine", p: "semaines" }, { s: "jour", p: "jours" }, 7), C.correctionConversionInverse(25, "cm", "mm", 10)] },
  { style: "Comparer deux mesures (conversion puis comparaison)", cas: [C.correctionComparerMesures(3, "m", 118, "cm", 100), C.correctionComparerMesures(1, "km", 3786, "m", 1000), C.correctionComparerMesures(2, "m", 200, "cm", 100)] },
  { style: "Choisir l'unité", cas: [C.correctionUnite("la hauteur d'une porte", "m"), C.correctionUnite("l'épaisseur d'un cahier", "mm"), C.correctionUnite("une cuillère de sirop", "mL")] },
  { style: "Lire l'heure", cas: [C.correctionLireHeure(7, 30), C.correctionLireHeure(12, 0), C.correctionLireHeure(12, 1)] },
  { style: "Heure de l'après-midi (24 h / 12 h)", cas: [C.correctionApresMidi(14, true), C.correctionApresMidi(13, false), C.correctionApresMidi(18, true)] },
  { style: "Heures en minutes", cas: [C.correctionConversion(2, "h", "min", 60), C.correctionConversion(1, "h", "min", 60), C.correctionHeuresEtDemie(1)] },
  { style: "Durée entre deux heures", cas: [C.correctionDuree(11, 5, 12, 45), C.correctionDuree(16, 45, 17, 30), C.correctionDuree(12, 20, 12, 45)] },
  { style: "Heure d'arrivée sur l'horloge", cas: [C.correctionArrivee(8, 30, 75), C.correctionArrivee(11, 30, 150), C.correctionArrivee(5, 15, 45)] },
  { style: "Lire une règle, une balance, un verre", cas: [C.correctionRegle(10), C.correctionBalance(200), C.correctionVerre(70)] },
  { style: "Fraction : nommer", cas: [C.correctionFractionNommer(2, 5), C.correctionFractionNommer(1, 2), C.correctionFractionNommer(9, 10)] },
  { style: "Fraction : colorier", cas: [C.correctionFractionColorier(2, 3), C.correctionFractionColorier(1, 4), C.correctionFractionColorier(4, 5)] },
  { style: "Fraction : comparer à 1", cas: [C.correctionFractionComparer1(4, 5), C.correctionFractionComparer1(10, 10), C.correctionFractionComparer1(6, 4)] },
  { style: "Fraction d'une quantité", cas: [C.correctionFractionQuantite("le quart de", 4, 16), C.correctionFractionQuantite("la moitié de", 2, 4), C.correctionFractionQuantite("le dixième de", 10, 100)] },
  { style: "Problème : réunir / ajouter", cas: [C.correctionProblemeAddSub("reunion", 12, 1), C.correctionProblemeAddSub("ajout", 5, 1), C.correctionProblemeAddSub("reunion", 965, 355, fmtEspace)] },
  { style: "Problème : retirer", cas: [C.correctionProblemeAddSub("retrait", 13, 6), C.correctionProblemeAddSub("retrait", 2, 1), C.correctionProblemeAddSub("retrait", 1000, 999, fmtEspace)] },
  { style: "Problème : de plus / de moins", cas: [C.correctionProblemeAddSub("de_plus", 52, 35), C.correctionProblemeAddSub("de_moins", 74, 19), C.correctionProblemeAddSub("de_moins", 4, 1)] },
  { style: "Problème : combien au début (avant = fin − reçu)", cas: [C.correctionProblemeAddSub("etat_recu", 929, 252), C.correctionProblemeAddSub("etat_recu", 6, 1), C.correctionProblemeAddSub("etat_recu", 1000, 999, fmtEspace)] },
  { style: "Problème : combien au début (au début = reste + donné)", cas: [C.correctionProblemeAddSub("etat_don", 475, 238), C.correctionProblemeAddSub("etat_don", 1, 1), C.correctionProblemeAddSub("etat_don", 600, 500, fmtEspace)] },
  { style: "Problème : groupes (multiplication)", cas: [C.correctionProblemeMultDiv("groupement", 10, 2), C.correctionProblemeMultDiv("groupement", 2, 9), C.correctionProblemeMultDiv("fois_plus", 7, 5)] },
  { style: "Problème : partage en parts égales", cas: [C.correctionProblemeMultDiv("partage", 18, 3), C.correctionProblemeMultDiv("partage", 4, 2), C.correctionProblemeMultDiv("partage", 90, 9)] },
  { style: "Problème : paquets (combien de fois)", cas: [C.correctionProblemeMultDiv("quotition", 18, 3), C.correctionProblemeMultDiv("quotition", 4, 2), C.correctionProblemeMultDiv("quotition", 90, 9)] },
  { style: "Monnaie : composer une somme", cas: [C.correctionComposer(2350, euro), C.correctionComposer(1000, euro), C.correctionComposer(710, euro)] },
  { style: "Monnaie : rendre", cas: [C.correctionRendre(100, 85), C.correctionRendre(5, 4), C.correctionRendre(50, 49)] },
  { style: "Monnaie : comparer deux prix", cas: [C.correctionComparer(63, 72, "€"), C.correctionComparer(55, 9, "€"), C.correctionComparer(14, 14, "€")] },
  { style: "Deux étapes (groupes puis ajout / retrait)", cas: [C.correctionDeuxEtapes("mul_add", 5, 2, 5), C.correctionDeuxEtapes("mul_sub", 3, 4, 7), C.correctionDeuxEtapes("mul_sub", 2, 2, 3)] },
  { style: "Deux étapes (réunir puis enlever / partager)", cas: [C.correctionDeuxEtapes("add_sub", 18, 96, 21), C.correctionDeuxEtapes("add_div", 10, 8, 2), C.correctionDeuxEtapes("add_sub", 2, 2, 3)] },
  { style: "Deux étapes avec argent (prix total, reste)", cas: [C.correctionDeuxEtapes("mul_rsub", 10, 2, 50), C.correctionDeuxEtapes("add_rsub", 19, 44, 100), C.correctionDeuxEtapes("mul_rsub", 2, 2, 5)] },
  { style: "Problème de mesures (convertir puis calculer)", cas: [C.correctionMesureAjoutRetrait(2, "h", "min", 60, 33, false), C.correctionMesureAjoutRetrait(1, "kg", "g", 1000, 792, true, fmtEspace), C.correctionMesureProduit(3, 2, "cm")] },
];

describe("corrections « pourquoi » : exemples", () => {
  it("formulation × 10 et × 100 validee par Manu (03/12)", () => {
    expect(C.correctionMulFacteur(55, 10)).toBe("55 × 10, c'est 55 dizaines. 55 dizaines et 0 unité, ça s'écrit 550. Donc 55 × 10 = 550.");
    expect(C.correctionMulFacteur(7, 100)).toBe("7 × 100, c'est 7 centaines. 7 centaines, 0 dizaine et 0 unité, ça s'écrit 700. Donc 7 × 100 = 700.");
    expect(C.correctionMulFacteur(1, 10)).toBe("1 × 10, c'est 1 dizaine. 1 dizaine et 0 unité, ça s'écrit 10. Donc 1 × 10 = 10.");
    expect(C.correctionTableDizaines(4, 5, "colonne")).toContain("20 dizaines et 0 unité, ça s'écrit 200.");
    expect(C.correctionEncadrer(345, 100)).toContain("3 centaines, 0 dizaine et 0 unité, ça s'écrit 300.");
  });
  it("retenue : jamais annoncee quand il n'y en a pas (bug « 0 + 7 = 7, je retiens 1 »)", () => {
    const t = C.correctionAdditionPosee([30, 47]);
    expect(t).not.toMatch(/retiens/);
    expect(t).toContain("Unités : 0 + 7 = 7. Je pose 7.");
    expect(C.correctionAdditionPosee([497, 345])).toContain("12 unités, c'est 1 dizaine et 2 unités : je pose 2 et je retiens 1.");
  });
  it("÷ 10 / ÷ 100 en billets (textes v3, lot 1 : APERCU-MANU 1 à 4)", () => {
    expect(C.correctionDivisionExacte(450, 10)).toBe("Avec 450 €, combien de billets de 10 € ? 450, c'est 45 dizaines et 0 unité. Chaque dizaine fait un billet de 10 €. Ça fait 45 billets. Donc 450 ÷ 10 = 45.");
    expect(C.correctionDivisionExacte(1200, 100)).toBe("Avec 1200 €, combien de billets de 100 € ? 1200, c'est 12 centaines, 0 dizaine et 0 unité. Chaque centaine fait un billet de 100 €. Ça fait 12 billets. Donc 1200 ÷ 100 = 12.");
    expect(C.correctionCompterRangs(4435, 100)).toBe("On change 4435 € en billets de 100 €. 4 milliers, c'est 40 billets. 4 centaines, c'est encore 4 billets. 40 + 4 = 44. Il reste 35 € : pas assez pour un billet de plus. Donc dans 4435, il y a 44 centaines.");
    expect(C.correctionCompterRangs(1307, 10)).toBe("On change 1307 € en billets de 10 €. 1 millier, c'est 100 billets. 3 centaines, c'est 30 billets. 100 + 30 = 130. Il reste 7 € : pas assez pour un billet de plus. Donc dans 1307, il y a 130 dizaines.");
    expect(C.correctionCompterRangs(100, 100)).toBe("On change 100 € en billets de 100 €. 1 centaine, c'est 1 billet. Il ne reste rien. Donc dans 100, il y a 1 centaine.");
    expect(C.correctionDivisionReste(435, 100)).toBe("Avec 435 €, combien de billets de 100 € ? 435, c'est 4 centaines et 35 unités. 4 centaines, ça fait 4 billets de 100 €. Il reste 35 € : pas assez pour un billet de plus. Donc 435 ÷ 100 = 4, et il reste 35.");
    expect(C.correctionDivisionReste(987, 10)).toBe("Avec 987 €, combien de billets de 10 € ? 987, c'est 98 dizaines et 7 unités. 98 dizaines, ça fait 98 billets de 10 €. Il reste 7 € : pas assez pour un billet de plus. Donc 987 ÷ 10 = 98, et il reste 7.");
    expect(C.correctionDivisionReste(75, 100)).toBe("Avec 75 €, on ne peut pas faire un billet de 100 € : 75 est plus petit que 100. Donc 75 ÷ 100 = 0, et il reste 75.");
    // jamais « zero » enleve ni « entieres », ni « chiffre des centaines » pour 44
    for (const t of [C.correctionCompterRangs(4435, 100), C.correctionDivisionExacte(450, 10), C.correctionDivisionReste(435, 100)]) {
      expect(t).not.toMatch(/zéro|entière|chiffre des/);
    }
  });
  it("styles B du lot 1 (APERCU-MANU 5 à 7, complément à 10)", () => {
    expect(C.correctionCombienDeFois(3, 6)).toBe("On compte de 3 en 3 jusqu'à 18 : 3, 6, 9, 12, 15, 18. On a compté 6 fois. Donc il y a 6 fois 3 dans 18.");
    expect(C.correctionCombienDeFois(9, 10)).toBe("90, c'est dans la table de 9 : 9 × 10 = 90. Donc il y a 10 fois 9 dans 90.");
    expect(C.correctionDouble(37)).toBe("Le double de 37, c'est 37 + 37. On double les dizaines : le double de 30, c'est 60. On double les unités : le double de 7, c'est 14. 60 + 14 = 74. Donc le double de 37, c'est 74.");
    expect(C.correctionDouble(7)).toBe("Le double de 7, c'est 2 fois 7 : 7 + 7 = 14. Donc le double de 7, c'est 14.");
    expect(C.correctionMoitie(14)).toBe("La moitié de 14, c'est partager 14 en 2 parts égales, comme 14 bonbons pour 2 enfants. Chacun en a 7, car 7 + 7 = 14. Donc la moitié de 14, c'est 7.");
    expect(C.correctionMoitie(34)).toBe("34, c'est 30 et 4. La moitié de 30, c'est 15. La moitié de 4, c'est 2. 15 + 2 = 17. Donc la moitié de 34, c'est 17.");
    expect(C.correctionPassage10(8, 9)).toBe("Je passe par 10. À 8, il manque 2 pour faire 10. Je coupe 9 en 2 et 7. 8 + 2 = 10. 10 + 7 = 17. Donc 8 + 9 = 17.");
    expect(C.correctionComplementCible(2, 10)).toBe("Pense à tes 10 doigts. 2 doigts sont levés. Il reste 8 doigts baissés. Donc 2 + 8 = 10 : il manque 8.");
    expect(C.correctionComplementCible(9, 10)).toBe("Pense à tes 10 doigts. 9 doigts sont levés. Il reste 1 doigt baissé. Donc 9 + 1 = 10 : il manque 1.");
  });
  it("accords au singulier (1 millier, 1 centaine, 0 unité)", () => {
    expect(C.correctionDecomposer(1186, 4)).toContain("1 millier, 1 centaine, 8 dizaines et 6 unités");
    expect(C.correctionDecomposer(250, 3)).toContain("0 unité");
  });
  it("monnaie : on donne pour payer (plus « On paie 100 € pour 85 € »)", () => {
    expect(C.correctionRendre(100, 85)).toBe("On donne 100 € pour payer 85 €. On rend ce qui a été donné en trop : 100 − 85 = 15. Donc on rend 15 €.");
  });
  it("sans redondance (06/12, « Dans 7405 il y a de la redondance à fond »)", () => {
    expect(C.correctionChiffreRang(7405, 10)).toBe("Dans 7405, le chiffre des dizaines est 0.");
    expect(C.correctionChiffreRang(4049, 1)).toBe("Dans 4049, le chiffre des unités est 9.");
    expect(C.correctionChiffreRang(7458, 10)).toBe("Dans 7458, le chiffre des dizaines est 5.");
    expect(C.correctionChiffreRang(7358, 1000)).toBe("Dans 7358, le chiffre des milliers est 7.");
    expect(C.correctionDecompositionTrou(7458)).toBe("7458 = 7000 + 400 + 50 + 8.");
    expect(C.correctionDecompositionTrou(7405)).toBe("7405 = 7000 + 400 + 0 + 5.");
    expect(C.correctionDecomposer(5066, 4)).toBe("Chaque chiffre a sa place : de gauche à droite, les milliers, les centaines, les dizaines et les unités. Donc 5066, c'est 5 milliers, 0 centaine, 6 dizaines et 6 unités.");
    expect(C.correctionCompterRangs(4049, 100)).toBe("On change 4049 € en billets de 100 €. 4 milliers, c'est 40 billets. Il reste 49 € : pas assez pour un billet de plus. Donc dans 4049, il y a 40 centaines.");
    expect(C.correctionComplementCible(93, 100)).toBe("On cherche ce qui manque pour aller de 93 à 100. Il suffit de finir la dizaine : 3 + 7 = 10. Donc 93 + 7 = 100.");
    expect(C.correctionDuree(3, 20, 4, 0)).toBe("De 3 h 20 à 4 h, il faut 40 min pour finir l'heure, car 20 + 40 = 60. Donc il s'écoule 40 min.");
    expect(C.correctionConversion(1, "m", "cm", 100)).toBe("Il n'y a rien à calculer : c'est à connaître par cœur. Donc 1 m = 100 cm.");
  });
  it("aucune phrase ne redit la precedente (« X, c'est X », « Il vaut ... » + meme chose, « Donc » recopie)", () => {
    const textes: string[] = [];
    for (let n = 1000; n <= 9999; n += 7) for (const p of [1, 10, 100, 1000]) textes.push(C.correctionChiffreRang(n, p));
    for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) textes.push(C.correctionPlusGrand(a, b));
    // presque doubles : le generateur ne produit que a + a et a + (a + 1)
    for (let a = 1; a <= 10; a++) textes.push(C.correctionDoublePresque(a, a), C.correctionDoublePresque(a, a + 1));
    for (let n = 1; n <= 99; n++) textes.push(C.correctionDouble(n), C.correctionComplementCible(n, 100));
    for (let n = 10; n <= 990; n += 10) textes.push(C.correctionComplementCible(n, 1000));
    for (let n = 100; n <= 9999; n += 13) textes.push(C.correctionCompterRangs(n, 10), C.correctionCompterRangs(n, 100), C.correctionDecomposer(n, String(n).length));
    for (let sH = 7; sH <= 18; sH++) for (const sM of [0, 15, 30, 45]) for (let d = 15; d <= 180; d += 15) {
      const e = sH * 60 + sM + d;
      textes.push(C.correctionDuree(sH, sM, Math.floor(e / 60), e % 60));
    }
    for (let den = 2; den <= 10; den++) textes.push(C.correctionFractionComparer1(den, den));
    textes.push(C.correctionConversion(1, "h", "min", 60), C.correctionConversion(1, { s: "semaine", p: "semaines" }, { s: "jour", p: "jours" }, 7));
    for (const t of textes) {
      expect(t, t).not.toMatch(/Il vaut/);
      // « 0 dizaine, c'est 0 », « 0 dizaine, c'est 0 billet » : etape vide
      expect(t, t).not.toMatch(/(?<![\d ])0 (unité|dizaine|centaine|millier), c'est 0\b/);
      // « X, c'est X » (meme nombre des deux cotes)
      expect(t, t).not.toMatch(/(?<![\d ])(\d+) \S+, c'est \1(?![\d ])/);
      const phrases = t.split(/(?<=\.) /);
      for (let i = 1; i < phrases.length; i++) {
        expect(phrases[i], t).not.toBe(phrases[i - 1]);
        // « Donc » qui recopie le calcul de la phrase d'avant
        if (phrases[i].startsWith("Donc ")) {
          const eq = /(\d[\d +−×÷]*= \d+)\.$/.exec(phrases[i]);
          if (eq) expect(phrases[i - 1].endsWith(`${eq[1]}.`), t).toBe(false);
        }
      }
      // une meme idee dite 2 fois d'affilee : « De A à B, ... » repete
      expect(t, t).not.toMatch(/ (?:de|De) (\d+(?: h(?: \d+)?)?) à (\d+(?: h(?: \d+)?)?)[.,].* De \1 à \2,/);
    }
  });
  it("soustraction posee : echange a travers un zero", () => {
    expect(C.correctionSoustractionPosee(5003, 7)).toContain("Il n'y a pas de dizaine en haut : j'échange 1 millier contre 10 centaines, puis 1 centaine contre 10 dizaines, puis 1 dizaine contre 10 unités.");
  });
  it("chaque style : 3 valeurs dont un cas limite, toutes justes", () => {
    for (const e of EXEMPLES) {
      expect(e.cas.length, e.style).toBeGreaterThanOrEqual(3);
      for (const t of e.cas) verifier(t);
    }
    if (process.env.VOIX_WRITE_V2) {
      const out = fileURLToPath(new URL("../../../../tools/tts/data/exemples-corrections-v2.json", import.meta.url));
      writeFileSync(out, JSON.stringify(EXEMPLES, null, 2) + "\n", "utf8");
    }
  });
});

describe("corrections « pourquoi » : toutes les valeurs des generateurs", () => {
  it("tables, commutativite, combien de fois, derives", () => {
    for (let t = 2; t <= 9; t++)
      for (let f = 0; f <= 10; f++) {
        verifier(C.correctionTable(t, f), `${t} × ${f} = ${t * f}`);
        if (f === 0) continue;
        verifier(C.correctionCombienDeFois(t, f), `${f} fois ${t} dans ${t * f}`);
        verifier(C.correctionCommutativite(t, f), `${t * f}`);
        verifier(C.correctionTableDizaines(t, f, "ligne"), `${t * 10} × ${f} = ${t * f * 10}`);
        verifier(C.correctionTableDizaines(t, f, "colonne"), `${t} × ${f * 10} = ${t * f * 10}`);
      }
  });
  it("× 10, × 100, × 20, × 50", () => {
    for (let a = 1; a <= 99; a++)
      for (const f of [10, 100, 20, 50]) {
        const t = C.correctionMulFacteur(a, f);
        verifier(t);
        expect(t).toContain(String(a * f));
      }
  });
  it("doubles, moities, additions de calcul mental", () => {
    for (let n = 1; n <= 100; n++) verifier(C.correctionDouble(n), `le double de ${n}, c'est ${2 * n}`);
    for (let n = 2; n <= 100; n += 2) verifier(C.correctionMoitie(n), `la moitié de ${n}, c'est ${n / 2}`);
    for (let a = 1; a <= 10; a++) {
      verifier(C.correctionDoublePresque(a, a), `${2 * a}`);
      verifier(C.correctionDoublePresque(a, a + 1), `${2 * a + 1}`);
    }
    for (let a = 1; a <= 9; a++)
      for (let b = 1; b <= 9; b++) {
        verifier(C.correctionPlusGrand(a, b), `${a + b}`);
        verifier(C.correctionPassage10(a, b), `${a + b}`);
      }
    for (let s = 11; s <= 18; s++)
      for (let c = 2; c <= 9; c++)
        for (const g of [true, false]) verifier(C.correctionTermeManquant(c, s, g), `${s}`);
    for (let a = 10; a <= 129; a++)
      for (let b = 10; b <= 40; b += 10) {
        verifier(C.correctionDizainesEntieres(a, b, true), `${a} + ${b} = ${a + b}`);
        if (a >= b) verifier(C.correctionDizainesEntieres(a, b, false), `${a} − ${b} = ${a - b}`);
      }
    for (let a = 10; a <= 89; a++) {
      verifier(C.correctionProcheDizaine(a, 9), `${a + 9}`);
      verifier(C.correctionProcheDizaine(a, 19), `${a + 19}`);
      verifier(C.correctionProcheDizaine(a, -9), `${a - 9}`);
    }
    const r10 = (n: number) => Math.round(n / 10) * 10;
    for (let a = 100; a <= 999; a++)
      for (let b = 11; b <= 99; b += 7) {
        verifier(C.correctionOrdreGrandeur(a, b, true), `${r10(a) + r10(b)}`);
        if (r10(a) >= r10(b)) verifier(C.correctionOrdreGrandeur(a, b, false), `${r10(a) - r10(b)}`);
      }
  });
  it("complements", () => {
    for (let n = 1; n <= 9; n++) verifier(C.correctionComplementCible(n, 10), `${10 - n}`);
    for (let n = 1; n <= 99; n++) verifier(C.correctionComplementCible(n, 100), `${n} + ${100 - n} = 100`);
    for (let n = 10; n <= 990; n += 10) verifier(C.correctionComplementCible(n, 1000), `${n} + ${1000 - n} = 1000`);
    for (const [step, lo, hi] of [[10, 41, 98], [100, 410, 990], [1000, 4100, 9900]])
      for (let n = lo; n <= hi; n++) {
        const target = Math.floor(n / step) * step + step;
        verifier(C.correctionComplementRang(n, target, step), `${n} + ${target - n} = ${target}`);
      }
  });
  it("divisions", () => {
    for (let d = 2; d <= 9; d++) for (let q = 1; q <= 10; q++) verifier(C.correctionDivisionExacte(d * q, d), `${d * q} ÷ ${d} = ${q}`);
    // MA.CM.DIV10_100 n1 a n4 : quotient 2 a 99 (÷ 10) et 2 a 99 (÷ 100), donc
    // jusqu'a 9900 (nombres >= 1000).
    for (const d of [10, 100])
      for (let q = 1; q <= 99; q++) {
        const t = C.correctionDivisionExacte(d * q, d);
        verifier(t, `${d * q} ÷ ${d} = ${q}`);
        expect(t, t).toContain(`Ça fait ${q} billet`);
        expect(t, t).toMatch(/^Avec \d+ €, combien de billets de (10|100) € \?/);
        expect(t, t).not.toMatch(/zéro|entière/);
      }
    for (const d of [2, 3, 4, 5, 6, 7, 8, 9, 10, 25, 50, 100])
      for (let n = 0; n <= 999; n++) verifier(C.correctionDivisionReste(n, d), `${n} ÷ ${d} = ${Math.floor(n / d)}, et il reste ${n % d}`);
    for (const d of [10, 100])
      for (let n = 0; n <= 9999; n += 7) {
        const t = C.correctionDivisionReste(n, d);
        verifier(t, `${n} ÷ ${d} = ${Math.floor(n / d)}, et il reste ${n % d}`);
        const r = n % d;
        if (r > 0 && n >= d) expect(t, t).toContain(`Il reste ${r} € : pas assez pour un billet de plus.`);
      }
  });
  it("operations posees", () => {
    const rng = makeRng(2024);
    for (let i = 0; i < 4000; i++) {
      const k = i % 3 === 0 ? 3 : 2;
      const terms = Array.from({ length: k }, () => intBetween(rng, 10, i % 2 ? 9999 : 999));
      verifier(C.correctionAdditionPosee(terms), `${terms.join(" + ")} = ${terms.reduce((s, t) => s + t, 0)}`);
      let a = intBetween(rng, 10, 9999);
      let b = intBetween(rng, 10, 9999);
      if (a < b) [a, b] = [b, a];
      verifier(C.correctionSoustractionPosee(a, b), `${a} − ${b} = ${a - b}`);
    }
    for (const [a, b] of [[5003, 7], [1000, 1], [100, 99], [4444, 4444], [9000, 8999], [10, 10]])
      verifier(C.correctionSoustractionPosee(a, b), `${a} − ${b} = ${a - b}`);
    for (let a = 10; a <= 999; a++) for (let b = 2; b <= 9; b++) verifier(C.correctionMultiplicationPosee(a, b), `${a} × ${b} = ${a * b}`);
  });
  it("numeration", () => {
    for (let n = 1; n <= 9999; n++) {
      verifier(C.correctionEcrire(n, enLettres(n)), `ça s'écrit ${n}`);
      if (n >= 1000) {
        verifier(C.correctionChiffreRang(n, [1, 10, 100, 1000][n % 4]));
        const d = C.correctionDecompositionTrou(n);
        verifier(d);
        expect(C.termesDecomposition(n).reduce((a, b) => a + b, 0), d).toBe(n);
      }
      for (const d of [10, 100]) {
        if (n < d) continue;
        const t = C.correctionCompterRangs(n, d);
        verifier(t, `il y a ${Math.floor(n / d)} ${d === 10 ? "dizaine" : "centaine"}`);
        // somme des billets = quotient ; le reste est dit
        const somme = /\. ([\d +]+) = (\d+)\. /.exec(t);
        if (somme) expect(num(somme[2]), t).toBe(Math.floor(n / d));
        expect(t, t).toContain(n % d ? `Il reste ${n % d} €` : "Il ne reste rien.");
        expect(t, t).not.toMatch(/entière|chiffre des|zéro/);
      }
      if (n >= 100 && n <= 999) verifier(C.correctionDecomposer(n, 3), `${n}, c'est`);
      if (n >= 1000) verifier(C.correctionDecomposer(n, 4), `${n}, c'est`);
      if (n > 100 && n % 100 !== 0) verifier(C.correctionEncadrer(n, 100), `${n - (n % 100)}`);
      if (n > 1000 && n % 1000 !== 0) verifier(C.correctionEncadrer(n, 1000), `${n - (n % 1000)}`);
      verifier(C.correctionVoisin(n, true), `${n + 1}`);
      verifier(C.correctionVoisin(n, false), `${n - 1}`);
      for (const pas of [10, 100, 1000]) {
        if (n + pas <= 10000) verifier(C.correctionBond(n, pas, true), `${n} + ${pas} = ${n + pas}`);
        if (n >= pas) verifier(C.correctionBond(n, pas, false), `${n} − ${pas} = ${n - pas}`);
      }
    }
    for (let a = 0; a <= 120; a++)
      for (let b = 0; b <= 120; b++) {
        const s = a < b ? "<" : a > b ? ">" : "=";
        verifier(C.correctionComparer(a, b), `${a} ${s} ${b}`);
        verifier(C.correctionComparer(a, b, "€"), `${a} € ${s} ${b} €`);
      }
    const rng = makeRng(7);
    for (let i = 0; i < 3000; i++) {
      const a = intBetween(rng, 0, 9999);
      const b = i % 3 ? intBetween(rng, 0, 9999) : a + [-100, -10, -1, 1, 10, 100][i % 6];
      if (b < 0) continue;
      const s = a < b ? "<" : a > b ? ">" : "=";
      verifier(C.correctionComparer(a, b), `${a} ${s} ${b}`);
      const list = [...new Set([intBetween(rng, 1000, 9999), intBetween(rng, 1000, 9999), i % 2 ? intBetween(rng, 1000, 9999) : intBetween(rng, 10, 999)])];
      verifier(C.correctionRanger(list), `le plus grand est ${Math.max(...list)}`);
    }
    for (const [step, from0] of [[100, 0], [100, 300], [1000, 0]])
      for (let k = 1; k <= 9; k++) verifier(C.correctionDroite(from0, step, from0 + k * step), `montre ${from0 + k * step}`);
  });
  it("mesures", () => {
    const paires: [string, string, number][] = [["cm", "mm", 10], ["m", "cm", 100], ["km", "m", 1000], ["kg", "g", 1000], ["L", "cL", 100], ["L", "dL", 10], ["h", "min", 60], ["€", "c", 100]];
    for (const [g, p, f] of paires)
      for (let x = 1; x <= 50; x++) {
        verifier(C.correctionConversion(x, g, p, f), `${x} ${g} = ${x * f} ${p}`);
        verifier(C.correctionConversionInverse(x, g, p, f), `${x * f} ${p} = ${x} ${g}`);
        verifier(C.correctionConversion(x, g, p, f, fmtEspace), `${fmtEspace(x * f)} ${p}`);
        for (let b = 1; b <= 5000; b += 37) {
          const s = x * f < b ? "<" : x * f > b ? ">" : "=";
          verifier(C.correctionComparerMesures(x, g, b, p, f), `${x} ${g} ${s} ${b} ${p}`);
        }
        verifier(C.correctionComparerMesures(x, g, x * f, p, f), `${x} ${g} = ${x * f} ${p}`);
      }
    for (let s = 1; s <= 6; s++) {
      verifier(C.correctionConversion(s, { s: "semaine", p: "semaines" }, { s: "jour", p: "jours" }, 7), `${s * 7} jours`);
      verifier(C.correctionConversionInverse(s, { s: "semaine", p: "semaines" }, { s: "jour", p: "jours" }, 7), `= ${s} semaine`);
    }
    for (const u of ["mm", "cm", "m", "km", "g", "kg", "mL", "cL", "dL", "L"]) verifier(C.correctionUnite("la longueur d'un crayon", u), `en ${u}.`);
    for (let h = 1; h <= 12; h++) for (let m = 0; m <= 59; m++) verifier(C.correctionLireHeure(h, m), `il est ${h} h`);
    for (let h = 13; h <= 18; h++) verifier(C.correctionApresMidi(h, true), `${h - 12} h de l'après-midi`);
    for (let h = 13; h <= 18; h++) verifier(C.correctionApresMidi(h, false), `c'est ${h} h`);
    for (let h = 1; h <= 3; h++) verifier(C.correctionHeuresEtDemie(h), `${h * 60 + 30} min`);
    for (let sH = 7; sH <= 20; sH++)
      for (let sM = 0; sM < 60; sM += 5)
        for (let dur = 5; dur <= 180; dur += 5) {
          const end = sH * 60 + sM + dur;
          if (end <= 23 * 60) verifier(C.correctionDuree(sH, sM, Math.floor(end / 60), end % 60), `il s'écoule ${dur} min`);
          const clock = (h: number) => ((h + 11) % 12) + 1;
          const arr = clock(Math.floor(end / 60));
          const am = end % 60;
          verifier(C.correctionArrivee(clock(sH), sM, dur), `l'horloge indique ${am === 0 ? `${arr} h` : `${arr} h ${String(am).padStart(2, "0")}`}`);
        }
    for (let v = 1; v <= 20; v++) verifier(C.correctionRegle(v), `${v} cm`);
    for (let v = 100; v <= 900; v += 100) verifier(C.correctionBalance(v), `${v} g`);
    for (let v = 10; v <= 90; v += 10) verifier(C.correctionVerre(v), `${v} cL`);
  });
  it("fractions", () => {
    for (const den of [2, 3, 4, 5, 10]) {
      for (let num = 1; num < den; num++) {
        verifier(C.correctionFractionNommer(num, den), `${num}/${den}`);
        verifier(C.correctionFractionColorier(num, den), `${num} part`);
      }
      for (let num = 1; num <= den + 2; num++) verifier(C.correctionFractionComparer1(num, den), `${num}/${den}`);
      for (let k = 2; k <= 12; k++) verifier(C.correctionFractionQuantite("le quart de", den, den * k), `c'est ${k}`);
    }
  });
  it("problemes et monnaie", () => {
    const rng = makeRng(11);
    for (let i = 0; i < 3000; i++) {
      const a = intBetween(rng, 2, 1000);
      const b = intBetween(rng, 1, a - 1);
      for (const t of ["ajout", "reunion", "de_plus", "etat_don"]) verifier(C.correctionProblemeAddSub(t, a, b, fmtEspace), fmtEspace(a + b));
      for (const t of ["retrait", "de_moins", "etat_recu"]) verifier(C.correctionProblemeAddSub(t, a, b, fmtEspace), fmtEspace(a - b));
      const x = intBetween(rng, 2, 10);
      const y = intBetween(rng, 2, 9);
      verifier(C.correctionProblemeMultDiv("groupement", x, y), `${x * y}`);
      verifier(C.correctionProblemeMultDiv("fois_plus", x, y), `${x * y}`);
      verifier(C.correctionProblemeMultDiv("partage", x * y, y), `${x}`);
      verifier(C.correctionProblemeMultDiv("quotition", x * y, y), `${x} paquets`);
      const c = intBetween(rng, 1, 50);
      verifier(C.correctionDeuxEtapes("mul_add", x, y, c), `${x * y + c}`);
      if (c < x * y) verifier(C.correctionDeuxEtapes("mul_sub", x, y, c), `${x * y - c}`);
      verifier(C.correctionDeuxEtapes("mul_rsub", x, y, x * y + c), `${c} €`);
      verifier(C.correctionDeuxEtapes("add_rsub", x, y, x + y + c), `${c} €`);
      verifier(C.correctionDeuxEtapes("add_div", x * y - 1, 1, y), `${x}`);
      if (c < x + y) verifier(C.correctionDeuxEtapes("add_sub", x, y, c), `${x + y - c}`);
      verifier(C.correctionMesureProduit(x, y, "g"), `${x * y} g`);
      verifier(C.correctionMesureAjoutRetrait(x % 5 + 1, "kg", "g", 1000, a, true, fmtEspace), `${fmtEspace((x % 5 + 1) * 1000 + a)} g`);
      verifier(C.correctionRendre(a + b, a), `${b} €`);
    }
    for (let e = 2; e <= 100; e++)
      for (const ct of [0, 10, 20, 50]) {
        const t = C.correctionComposer(e * 100 + ct, euro);
        verifier(t);
        // la somme proposee fait bien la cible
        const ex = t.slice(t.indexOf("Par exemple : ") + 14);
        if (t.includes("Par exemple")) {
          const tot = [...ex.split(" = ")[0].matchAll(/(\d+) (€|c)/g)].reduce((s, m) => s + Number(m[1]) * (m[2] === "€" ? 100 : 1), 0);
          expect(tot, t).toBe(e * 100 + ct);
        }
      }
  });
});

// Textes v3, lot 1 : les corrections reecrites sont verifiees sur des
// exercices REELLEMENT generes (plusieurs graines), avec la reponse attendue
// par le serveur (verif) : la correction conclut toujours sur cette reponse.
describe("textes v3 lot 1 : exercices generes (plusieurs graines)", () => {
  const COMPETENCES = ["MA.CM.DIV10_100", "MA.CM.DIV_RESTE", "MA.NUM.DECOMPOSER", "MA.CM.DOUBLES", "MA.CM.MOITIES", "MA.CM.ADDITION", "MA.CM.COMPL_SUP"];
  const sources = SEED_SOURCES.filter((s) => COMPETENCES.includes(s.competence));
  it("chaque correction est juste et finit par « Donc » + la bonne reponse", () => {
    expect(sources.length).toBeGreaterThanOrEqual(COMPETENCES.length * 4);
    let n = 0;
    for (const src of sources)
      for (let seed = 1; seed <= 150; seed++) {
        const ex = generateExercise(src, seed * 7919 + src.niveau);
        if (!ex.correction || ex.verif?.op === undefined) continue;
        n++;
        // chiffre d'un rang / nombre a trous (10/12) : pas de « Donc », la
        // correction dit la reponse et rien d'autre
        if (/quel est le chiffre des|^\d{4} = .*\[q\]/.test(ex.prompt)) {
          verifier(ex.correction);
          expect(ex.correction, ex.correction).not.toMatch(/Donc|valeur|billet/);
          if (ex.prompt.startsWith("Dans")) expect(ex.correction.endsWith(` est ${ex.answer}.`), ex.correction).toBe(true);
          else expect(ex.correction, ex.correction).toMatch(new RegExp(`[=+] ${ex.answer}( \\+|\\.$)`));
        } else verifier(ex.correction, String(ex.answer));
        if (src.competence === "MA.NUM.DECOMPOSER" && /billets/.test(ex.prompt)) {
          const m = /^Avec (\d+) €, combien de billets de (10|100) € peut-on avoir \?$/.exec(ex.prompt);
          expect(m, ex.prompt).toBeTruthy();
          // reponse inchangee : partie entiere de n / diviseur
          expect(ex.answer).toBe(Math.floor(Number(m![1]) / Number(m![2])));
        }
        if (src.competence === "MA.CM.DIV10_100") expect(ex.correction).toMatch(/billets? de (10|100) €/);
        expect(ex.prompt, ex.prompt).not.toMatch(/entière/);
      }
    expect(n).toBeGreaterThan(1000);
  });
});
