// Une seule fonction front « nombre en lettres » (decision de Manu, phase 3).
// Oracles : copies FIGEES des deux anciennes implementations (generateur
// d'exercices et voix) avant factorisation. Les nouvelles versions, qui
// deleguent a enLettresFr, doivent donner EXACTEMENT les memes ecritures sur
// 0..10000 : aucun enonce, aucune correction, aucun clip de voix ne change.
import { describe, expect, it } from "vitest";
import { enLettres } from "../calcul/generator";
import { nombreEnLettres } from "../../lib/voix/nombres";
import { enLettresFr } from "./lettres";

// --- Oracle 1 : ancien generateur (domain/calcul/generator.ts) ---------------
// =========================================================================
// Nombres en toutes lettres (0..10000), orthographe francaise usuelle.
// =========================================================================
const MOTS_U = [
  "zero", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
  "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept",
  "dix-huit", "dix-neuf",
];
const MOTS_D = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];

function genSousCent(n: number): string {
  if (n < 20) return MOTS_U[n];
  if (n < 70) {
    const d = Math.floor(n / 10);
    const u = n % 10;
    if (u === 0) return MOTS_D[d];
    if (u === 1) return `${MOTS_D[d]}-et-un`;
    return `${MOTS_D[d]}-${MOTS_U[u]}`;
  }
  if (n < 80) {
    if (n === 71) return "soixante-et-onze";
    return `soixante-${MOTS_U[n - 60]}`;
  }
  const u = n - 80;
  if (u === 0) return "quatre-vingts";
  return `quatre-vingt-${MOTS_U[u]}`;
}

function genSousMille(n: number): string {
  if (n < 100) return genSousCent(n);
  const c = Math.floor(n / 100);
  const r = n % 100;
  const cent = c === 1 ? "cent" : `${MOTS_U[c]} cent${r === 0 ? "s" : ""}`;
  return r === 0 ? cent : `${cent} ${genSousCent(r)}`;
}

function ancienEnLettresGenerateur(n: number): string {
  if (n === 10000) return "dix mille";
  if (n < 1000) return genSousMille(n);
  const m = Math.floor(n / 1000);
  const r = n % 1000;
  const mille = m === 1 ? "mille" : `${genSousMille(m)} mille`;
  return r === 0 ? mille : `${mille} ${genSousMille(r)}`;
}

// --- Oracle 2 : ancienne voix (lib/voix/nombres.ts) ---------------------------
const UNITES = [
  "zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf",
  "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize",
  "dix-sept", "dix-huit", "dix-neuf",
];
const DIZAINES: Record<number, string> = {
  2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante", 8: "quatre-vingt",
};

function deuxChiffres(n: number): string {
  if (n < 20) return UNITES[n];
  const d = Math.floor(n / 10);
  const u = n % 10;
  if (d === 7 || d === 9) {
    const base = d === 7 ? "soixante" : "quatre-vingt";
    const reste = 10 + u;
    if (d === 7 && u === 1) return "soixante et onze";
    return `${base}-${UNITES[reste]}`;
  }
  const mot = DIZAINES[d];
  if (u === 0) return d === 8 ? "quatre-vingts" : mot;
  if (u === 1 && d >= 2 && d <= 6) return `${mot} et un`;
  return `${mot}-${UNITES[u]}`;
}

function troisChiffres(n: number): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  if (c === 0) return deuxChiffres(r);
  const cent = c === 1 ? "cent" : `${UNITES[c]} cent`;
  if (r === 0) return cent + (c > 1 ? "s" : "");
  return `${cent} ${deuxChiffres(r)}`;
}

function ancienNombreEnLettresVoix(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 10000) return String(n);
  if (n < 1000) return troisChiffres(n);
  const m = Math.floor(n / 1000);
  const r = n % 1000;
  const mille = m === 1 ? "mille" : `${troisChiffres(m)} mille`;
  return r === 0 ? mille : `${mille} ${troisChiffres(r)}`;
}

describe("nombre en lettres : implementation unique, memes resultats", () => {
  it("generateur d'exercices : identique sur 0..10000", () => {
    for (let n = 0; n <= 10000; n++) expect(enLettres(n), String(n)).toBe(ancienEnLettresGenerateur(n));
  });
  it("voix : identique sur 0..10000 et hors bornes", () => {
    for (let n = 0; n <= 10000; n++) expect(nombreEnLettres(n), String(n)).toBe(ancienNombreEnLettresVoix(n));
    for (const n of [-1, 10001, 2.5, NaN]) expect(nombreEnLettres(n)).toBe(ancienNombreEnLettresVoix(n));
  });
  it("la voix lit exactement l'orthographe traditionnelle de reference", () => {
    for (let n = 0; n <= 10000; n++) expect(nombreEnLettres(n)).toBe(enLettresFr(n, "trad"));
  });
});
