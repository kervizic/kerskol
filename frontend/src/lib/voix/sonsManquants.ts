// Textes AFFICHES et LUS (consigne sans chiffre, mots / phrases a classer,
// choix, explication de la correction) pour lesquels aucun son n'existe dans
// le manifeste. Le lecteur les saute (jamais de faux son) : cette liste sert a
// fabriquer les sons. Source unique pour sonsManquants.test.ts (rapport
// SONS-MANQUANTS.md) et textesV3Lot1.test.ts (liste de fabrication).
import { generateExercise, type GeneratedExercise } from "../../domain/calcul/generator";
import { rowToSource, type RefRow } from "./couverture";
import { clipPourTexte, type VoixManifest } from "./manifest";
import { nettoyer } from "./nettoyage";
import { textesEcran } from "./textesExercice";

export type SonManquant = { texte: string; role: string; type: string; exemple: string };

function ecran(ex: GeneratedExercise): { type: string; explication: string | null } | null {
  if (ex.saisie === "qm" && ex.qm) return { type: `${ex.qm.cle.startsWith("emc") ? "EMC" : "QM"} ${ex.qm.format}`, explication: ex.qm.explication };
  if (ex.saisie === "comprehension" && ex.comp) return { type: `FR lecture ${ex.comp.format}`, explication: ex.comp.explication };
  if (ex.saisie === "grammaire" && ex.gram) return { type: `FR grammaire ${ex.gram.format}`, explication: ex.gram.explication };
  if (ex.saisie === "donnees" && ex.don) return { type: `MA données ${ex.don.format}`, explication: ex.don.explication };
  if (ex.saisie === "ecriture" && ex.ecr) return { type: `FR écriture ${ex.ecr.format}`, explication: ex.ecr.explication };
  return null;
}

/** Enumere les textes lus sans son (texte nettoye, dedup), et le nombre de
 *  textes distincts examines. */
export function listerSonsManquants(
  rows: RefRow[],
  manifest: VoixManifest,
  seeds: number[],
): { manques: SonManquant[]; nbTextes: number } {
  const manques = new Map<string, SonManquant>();
  let nbTextes = 0;
  const vus = new Set<string>();
  const noter = (texte: string, role: string, type: string, exemple: string) => {
    const k = nettoyer(texte);
    if (!k || vus.has(`${role}|${k}`)) return;
    vus.add(`${role}|${k}`);
    nbTextes++;
    if (clipPourTexte(manifest, texte)) return;
    if (!manques.has(k)) manques.set(k, { texte: k, role, type, exemple });
  };
  for (const src of rows.map(rowToSource)) {
    if (!src) continue;
    for (const seed of seeds) {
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
  return { manques: liste, nbTextes };
}
