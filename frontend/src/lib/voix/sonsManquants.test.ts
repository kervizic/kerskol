// Correctif 2 : liste des textes AFFICHES et desormais LUS (consigne, mots /
// phrases a classer, choix, explication de la correction) pour lesquels aucun
// son n'existe encore. Le lecteur les SAUTE (jamais de faux son) ; cette liste
// sert a fabriquer les sons. Ecrite dans .livrables-phase3/SONS-MANQUANTS.md
// quand SONS_MANQUANTS_MD=<chemin> est fourni ; sinon simple mesure.
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { listerSonsManquants } from "./sonsManquants";
import { type RefRow } from "./couverture";
import { type VoixManifest } from "./manifest";
import { nettoyer } from "./nettoyage";

const url = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const rows: RefRow[] = JSON.parse(readFileSync(url("./__fixtures__/referentiel-ce2.json"), "utf8"));
const manifest: VoixManifest = JSON.parse(readFileSync(url("../../../public/voix/manifest.json"), "utf8"));
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

// Meme regle que tools/tts (catalogue.cle_texte / nettoyage.clip_id).
const cleTexte = (t: string) =>
  "txt:" + createHash("sha1").update(`${manifest.voice}\x1f${nettoyer(t)}`, "utf8").digest("hex").slice(0, 16);

describe("Sons manquants des textes lus par le correctif 2", () => {
  it("enumere et (optionnellement) ecrit la liste", () => {
    const { manques, nbTextes } = listerSonsManquants(rows, manifest, SEEDS);
    const liste = manques.map((m) => ({ ...m, cle: cleTexte(m.texte) }));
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
