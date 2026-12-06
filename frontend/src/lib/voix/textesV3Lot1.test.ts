// Textes v3, lot 1 (06/12) : liste des textes a FABRIQUER en son, au format de
// tools/tts (data/voix-corrections-v2.json, lu par catalogue.py sous
// KERSKOL_PAROLE_V2). Ce fichier est AUSSI la liste de tolerance « en attente
// de son » du garde-fou de couverture (couverture.test.ts) : on ne desactive
// rien, on declare les textes en attente.
//
// Contenu (chaque entree porte un champ « lot ») :
//   v3-lot1        : textes affiches qui ont change et n'ont pas de son
//                    (meme calcul que VOIX_WRITE_V2 de couverture.test.ts), plus
//                    ÷ 10 / ÷ 100 (MA.CM.DIV10_100, absent du referentiel CE2
//                    du garde-fou) sur les memes graines ;
//   sons-manquants : les textes lus sans son de SONS-MANQUANTS.md (correctif 2),
//                    hors ceux du lot 1.
// Ecrit uniquement avec VOIX_WRITE_V3=1. Sans cette variable : verifie que la
// liste committee couvre tous les textes ÷ 10 / ÷ 100 sans son.
import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generateExercise } from "../../domain/calcul/generator";
import { SEED_SOURCES } from "../../domain/calcul/seedSources";
import { mesurerCouverture, type RefRow } from "./couverture";
import { clipPourTexte, type VoixManifest } from "./manifest";
import { nettoyer } from "./nettoyage";
import { listerSonsManquants } from "./sonsManquants";
import { textesLus, type ChampKind } from "./textesExercice";

const url = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const rows: RefRow[] = JSON.parse(readFileSync(url("./__fixtures__/referentiel-ce2.json"), "utf8"));
const manifest: VoixManifest = JSON.parse(readFileSync(url("../../../public/voix/manifest.json"), "utf8"));
const LISTE = url("../../../../tools/tts/data/voix-corrections-v2.json");
const SEEDS = Array.from({ length: 16 }, (_, i) => i + 1); // memes graines que le garde-fou

type Entree = { texte: string; cat: string; matiere: string; kind: ChampKind | string; lot: string };
const catPour = (k: string) => (k === "indice" ? "indice" : k === "message" ? "message" : "enonce");

/** ÷ 10 / ÷ 100 : textes lus (correction, indice) sans son, memes graines. */
function textesDiv10100(): Entree[] {
  const out = new Map<string, Entree>();
  for (const src of SEED_SOURCES.filter((s) => s.competence === "MA.CM.DIV10_100"))
    for (const seed of SEEDS) {
      const ex = generateExercise(src, seed * 7919 + src.niveau);
      for (const t of textesLus(ex)) {
        if (t.kind !== "correction" && t.kind !== "indice") continue;
        if (clipPourTexte(manifest, t.texte)) continue;
        const k = nettoyer(t.texte);
        if (!out.has(k)) out.set(k, { texte: k, cat: catPour(t.kind), matiere: "MA", kind: t.kind, lot: "v3-lot1" });
      }
    }
  return [...out.values()];
}

describe("textes v3 lot 1 : liste des sons a fabriquer", () => {
  it("la liste couvre tous les textes ÷ 10 / ÷ 100 sans son (et l'ecrit si VOIX_WRITE_V3=1)", () => {
    const div = textesDiv10100();
    if (process.env.VOIX_WRITE_V3) {
      // avant fabrication seulement : une fois les sons en ligne (06/12), il n'en reste aucun
      expect(div.length).toBeGreaterThan(20);
      const res = mesurerCouverture(rows, manifest, SEEDS);
      const lot1: Entree[] = [
        ...res.aGenerer.map((g) => ({ texte: g.texte, cat: g.cat, matiere: g.matiere, kind: g.kind, lot: "v3-lot1" })),
        ...res.correctionsEnBriques.filter((c) => c.matiere === "MA")
          .map((c) => ({ texte: c.texte, cat: "enonce", matiere: c.matiere, kind: "correction", lot: "v3-lot1" })),
        ...div,
      ];
      const manquants: Entree[] = listerSonsManquants(rows, manifest, Array.from({ length: 40 }, (_, i) => i + 1)).manques
        .map((m) => ({ texte: m.texte, cat: "enonce", matiere: m.type.split(" ")[0], kind: m.role, lot: "sons-manquants" }));
      const vus = new Set<string>();
      const tout = [...lot1, ...manquants].filter((e) => !vus.has(nettoyer(e.texte)) && vus.add(nettoyer(e.texte)));
      writeFileSync(LISTE, JSON.stringify(tout, null, 2) + "\n", "utf8");
    }
    const liste = new Set((JSON.parse(readFileSync(LISTE, "utf8")) as Entree[]).map((e) => nettoyer(e.texte)));
    const oublies = div.filter((e) => !liste.has(e.texte)).map((e) => e.texte);
    expect(oublies, "texte ÷ 10 / ÷ 100 sans son absent de la liste a fabriquer").toEqual([]);
  });
});
