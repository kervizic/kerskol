// Questions-plus, lot 1 (09/12) : liste des textes a FABRIQUER en son pour les
// 64 nouvelles questions de EMC.REPUBLIQUE.DROITS et QM.VIVANT.CHAINES (enonces,
// choix / etiquettes, explications ; l'indice reste celui, deja en son, de la
// notion). Meme format que tools/tts (data/voix-corrections-v2.json, entrees
// « lot: questions-plus-lot1 »). Ce fichier est AUSSI la liste de tolerance
// « en attente de son » du garde-fou de couverture (couverture.test.ts) : on ne
// desactive rien, on declare les textes en attente.
//
// Enumere TOUTES les questions des deux notions (pas un echantillon de graines :
// chaque question doit avoir ses sons). Les textes qui ont deja un son
// (« oui », « l'herbe »...) sont repris tels quels, sans nouveau son.
// Ecrit uniquement avec VOIX_WRITE_QP1=1. Sans cette variable : verifie que la
// liste committee contient tous les textes sans son de ces questions.
import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BANQUE_QM, type QmItem } from "../../domain/qm";
import { BANQUE_EMC } from "../../domain/emc";
import { indicePour } from "../../domain/indices";
import { clipPourTexte, type VoixManifest } from "./manifest";
import { nettoyer } from "./nettoyage";

const url = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const manifest: VoixManifest = JSON.parse(readFileSync(url("../../../public/voix/manifest.json"), "utf8"));
const LISTE = url("../../../../tools/tts/data/voix-corrections-v2.json");
const LOT = "questions-plus-lot1";
const COMPETENCES: Record<string, string> = { "EMC.REPUBLIQUE.DROITS": "EMC", "QM.VIVANT.CHAINES": "QM" };

type Entree = { texte: string; cat: string; matiere: string; kind: string; lot: string };

const items: QmItem[] = [...BANQUE_EMC, ...BANQUE_QM].filter((i) => i.competence in COMPETENCES);

/** Textes lus d'une question (memes champs que textesLus pour un bloc qm). */
function textesItem(i: QmItem): { kind: string; texte: string }[] {
  return [
    { kind: "consigne", texte: i.consigne },
    ...(i.options ?? []).map((o) => ({ kind: "choix", texte: o })),
    { kind: "correction", texte: i.explication },
  ];
}

function aFabriquer(): Entree[] {
  const out = new Map<string, Entree>();
  for (const i of items)
    for (const t of textesItem(i)) {
      if (clipPourTexte(manifest, t.texte)) continue;
      const k = nettoyer(t.texte);
      if (!out.has(k)) out.set(k, { texte: k, cat: "enonce", matiere: COMPETENCES[i.competence], kind: t.kind, lot: LOT });
    }
  return [...out.values()];
}

describe("questions-plus lot 1 : liste des sons a fabriquer", () => {
  it("les deux notions ont 10 questions par niveau, et l'indice commun a deja son son", () => {
    for (const c of Object.keys(COMPETENCES))
      for (let n = 1; n <= 4; n++) {
        expect(items.filter((i) => i.competence === c && i.niveau === n).length, `${c} N${n}`).toBe(10);
        const ind = indicePour(c, n);
        if (ind) expect(clipPourTexte(manifest, ind), `indice ${c} N${n}`).not.toBeNull();
      }
  });

  it("la liste couvre tous les textes sans son du lot (et l'ecrit si VOIX_WRITE_QP1=1)", () => {
    const manque = aFabriquer();
    if (process.env.VOIX_WRITE_QP1) {
      const autres = (JSON.parse(readFileSync(LISTE, "utf8")) as Entree[]).filter((e) => e.lot !== LOT);
      const deja = new Set(autres.map((e) => nettoyer(e.texte)));
      writeFileSync(LISTE, JSON.stringify([...autres, ...manque.filter((e) => !deja.has(e.texte))], null, 2) + "\n", "utf8");
    }
    const liste = new Set((JSON.parse(readFileSync(LISTE, "utf8")) as Entree[]).map((e) => nettoyer(e.texte)));
    const oublies = manque.filter((e) => !liste.has(e.texte)).map((e) => e.texte);
    expect(oublies, "texte du lot questions-plus 1 sans son, absent de la liste a fabriquer").toEqual([]);
  });
});
