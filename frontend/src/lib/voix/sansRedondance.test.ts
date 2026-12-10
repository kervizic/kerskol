// Corrections « sans redondance » (06/12, « Dans 7405 il y a de la redondance
// à fond ») : liste des textes a FABRIQUER en son, au format de tools/tts
// (data/voix-corrections-v2.json, champ « lot » = « sans-redondance »). Ce
// fichier est AUSSI la liste de tolerance « en attente de son » du garde-fou de
// couverture (couverture.test.ts) : on ne desactive rien, on declare les textes
// en attente.
//
// Contenu ajoute : les corrections de maths lues (graines du garde-fou) qui
// n'ont pas de clip entier dans le manifest (sans voix, ou lues en briques),
// absentes de la liste. Les entrees deja presentes (autres lots) sont gardees.
// Ecrit uniquement avec VOIX_WRITE_SR=1 (lot « sans-redondance », ou celui de
// VOIX_LOT_SR, ex. « valeur-chiffre-court » le 10/12). Sans cette variable :
// verifie que la liste committee couvre toutes ces corrections.
import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { mesurerCouverture, type RefRow } from "./couverture";
import type { VoixManifest } from "./manifest";

const url = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const rows: RefRow[] = JSON.parse(readFileSync(url("./__fixtures__/referentiel-ce2.json"), "utf8"));
const manifest: VoixManifest = JSON.parse(readFileSync(url("../../../public/voix/manifest.json"), "utf8"));
const LISTE = url("../../../../tools/tts/data/voix-corrections-v2.json");
const SEEDS = Array.from({ length: 16 }, (_, i) => i + 1); // memes graines que le garde-fou

type Entree = { texte: string; cat: string; matiere: string; kind: string; lot?: string };

describe("corrections sans redondance : liste des sons a fabriquer", () => {
  it("la liste couvre toutes les corrections de maths sans clip entier (et l'ecrit si VOIX_WRITE_SR=1)", () => {
    const res = mesurerCouverture(rows, manifest, SEEDS);
    const aFaire: Entree[] = [
      ...res.aGenerer.filter((g) => g.matiere === "MA" && g.kind === "correction")
        .map((g) => ({ texte: g.texte, cat: g.cat, matiere: g.matiere, kind: g.kind })),
      ...res.correctionsEnBriques.filter((c) => c.matiere === "MA")
        .map((c) => ({ texte: c.texte, cat: "enonce", matiere: c.matiere, kind: "correction" })),
    ];
    const liste: Entree[] = JSON.parse(readFileSync(LISTE, "utf8"));
    const connus = new Set(liste.map((e) => e.texte));
    const nouveaux = aFaire.filter((e) => !connus.has(e.texte) && connus.add(e.texte));
    if (process.env.VOIX_WRITE_SR) {
      const ajout = nouveaux.map((e) => ({ ...e, lot: process.env.VOIX_LOT_SR || "sans-redondance" }));
      writeFileSync(LISTE, JSON.stringify([...liste, ...ajout], null, 2) + "\n", "utf8");
      return;
    }
    expect(nouveaux.map((e) => e.texte), "correction de maths sans clip absente de la liste a fabriquer").toEqual([]);
  });
});
