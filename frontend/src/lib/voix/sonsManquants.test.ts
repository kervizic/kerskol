// Correctif 2 : liste des textes AFFICHES et desormais LUS (consigne, mots /
// phrases a classer, choix, explication de la correction) pour lesquels aucun
// son n'existe encore. Le lecteur les SAUTE (jamais de faux son) ; cette liste
// sert a fabriquer les sons. Ecrite dans .livrables-phase3/SONS-MANQUANTS.md
// quand SONS_MANQUANTS_MD=<chemin> est fourni ; sinon simple mesure.
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { generateExercise, type GeneratedExercise } from "../../domain/calcul/generator";
import { rowToSource, type RefRow } from "./couverture";
import { clipPourTexte, type VoixManifest } from "./manifest";
import { nettoyer } from "./nettoyage";
import { textesEcran } from "./textesExercice";

const url = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const rows: RefRow[] = JSON.parse(readFileSync(url("./__fixtures__/referentiel-ce2.json"), "utf8"));
const manifest: VoixManifest = JSON.parse(readFileSync(url("../../../public/voix/manifest.json"), "utf8"));
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

// Meme regle que tools/tts (catalogue.cle_texte / nettoyage.clip_id).
const cleTexte = (t: string) =>
  "txt:" + createHash("sha1").update(`${manifest.voice}\x1f${nettoyer(t)}`, "utf8").digest("hex").slice(0, 16);

type Manque = { cle: string; texte: string; role: string; type: string; exemple: string };

function ecran(ex: GeneratedExercise): { type: string; explication: string | null } | null {
  if (ex.saisie === "qm" && ex.qm) return { type: `${ex.qm.cle.startsWith("emc") ? "EMC" : "QM"} ${ex.qm.format}`, explication: ex.qm.explication };
  if (ex.saisie === "comprehension" && ex.comp) return { type: `FR lecture ${ex.comp.format}`, explication: ex.comp.explication };
  if (ex.saisie === "grammaire" && ex.gram) return { type: `FR grammaire ${ex.gram.format}`, explication: ex.gram.explication };
  if (ex.saisie === "donnees" && ex.don) return { type: `MA données ${ex.don.format}`, explication: ex.don.explication };
  if (ex.saisie === "ecriture" && ex.ecr) return { type: `FR écriture ${ex.ecr.format}`, explication: ex.ecr.explication };
  return null;
}

describe("Sons manquants des textes lus par le correctif 2", () => {
  it("enumere et (optionnellement) ecrit la liste", () => {
    const manques = new Map<string, Manque>();
    let nbTextes = 0;
    const vus = new Set<string>();
    const noter = (texte: string, role: string, type: string, exemple: string) => {
      const k = nettoyer(texte);
      if (!k || vus.has(`${role}|${k}`)) return;
      vus.add(`${role}|${k}`);
      nbTextes++;
      if (clipPourTexte(manifest, texte)) return;
      if (!manques.has(k)) manques.set(k, { cle: cleTexte(texte), texte: k, role, type, exemple });
    };
    for (const src of rows.map(rowToSource)) {
      if (!src) continue;
      for (const seed of SEEDS) {
        let ex: GeneratedExercise;
        try {
          ex = generateExercise(src, seed * 7919 + src.niveau);
        } catch {
          continue;
        }
        const e = ecran(ex);
        if (!e) continue;
        const cleItem = ex.qm?.cle ?? ex.comp?.cle ?? ex.gram?.cle ?? ex.don?.cle ?? ex.ecr?.cle ?? "";
        const textes = textesEcran(ex);
        // Consigne : seulement si elle n'est lue par AUCUNE voie (pas de clip
        // entier) ET qu'elle est sans chiffre (les enonces chiffres sont lus en
        // briques, chantier separe).
        if (textes[0] && !/\d/.test(textes[0])) noter(textes[0], "consigne", e.type, cleItem);
        textes.slice(1).forEach((t) => noter(t, "item à classer / choix", e.type, cleItem));
        if (e.explication) noter(e.explication, "explication (correction)", e.type, cleItem);
      }
    }
    const liste = [...manques.values()].sort((a, b) => (a.type + a.role + a.texte).localeCompare(b.type + b.role + b.texte));
    expect(nbTextes).toBeGreaterThan(100);

    const sortie = process.env.SONS_MANQUANTS_MD;
    if (sortie) {
      const L: string[] = [];
      L.push("# SONS MANQUANTS - textes affichés et lus par le correctif 2, sans son");
      L.push("");
      L.push(`Manifeste \`${manifest.voice}\` (${Object.keys(manifest.clips).length} clips). Énumération : référentiel CE2, ${SEEDS.length} graines.`);
      L.push(`Textes concernés (consigne sans chiffre, mots/phrases à classer, choix, explication) : ${nbTextes} distincts ; **sans son : ${liste.length}**.`);
      L.push("");
      L.push("Le lecteur saute ces morceaux (jamais de faux son). Clé = `txt:` + sha1(voix + texte nettoyé), même règle que tools/tts (`catalogue.cle_texte`).");
      L.push("Les énoncés de maths lus en nombres seuls et les phrases de français non lues ne sont PAS dans cette liste (chantier séparé, cf. AUDIT.md).");
      L.push("");
      L.push("| Clé | Texte | Rôle | Type d'exercice | Exemple d'item |");
      L.push("|---|---|---|---|---|");
      for (const m of liste) L.push(`| \`${m.cle}\` | ${m.texte.replace(/\|/g, "\\|")} | ${m.role} | ${m.type} | ${m.exemple} |`);
      writeFileSync(sortie, L.join("\n") + "\n", "utf8");
    }
  });
});
