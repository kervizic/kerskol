#!/usr/bin/env node
// Couvertures de la Bibliotheque : genere la liste des images PRESENTES.
//
//   node tools/biblio/couvertures-manifest.mjs [--check]
//
// Lit frontend/public/biblio/couvertures/<id>.webp et ecrit
// frontend/src/components/biblio/couvertures.json ({ "ids": [...] }), importe
// dans l'application : une couverture n'est demandee au serveur QUE si son
// fichier existe (aucune requete 404), sinon la carte affiche un repli propre
// (aplat de couleur + initiale).
//
// Controles (avertissements, jamais bloquants) : id inconnu du catalogue,
// image > 40 Ko, image qui n'est pas un carre 512 x 512.
// --check : n'ecrit rien, sort en erreur si le manifeste n'est pas a jour.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const dossier = resolve(root, "frontend/public/biblio/couvertures");
const sortie = resolve(root, "frontend/src/components/biblio/couvertures.json");
const catalogue = resolve(root, "frontend/src/domain/francais/bibliotheque.ts");
const POIDS_MAX = 40 * 1024;
const TAILLE = 512;

/** Dimensions d'un WebP (VP8, VP8L, VP8X), ou null si illisible. */
export function dimensionsWebp(buf) {
  if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const type = buf.toString("ascii", 12, 16);
  if (type === "VP8X") return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (type === "VP8 ") return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
  if (type === "VP8L") {
    const b = buf.readUInt32LE(21);
    return { w: (b & 0x3fff) + 1, h: ((b >> 14) & 0x3fff) + 1 };
  }
  return null;
}

export function genererManifeste() {
  const idsCatalogue = new Set([...readFileSync(catalogue, "utf8").matchAll(/\bid:\s*"([a-z0-9-]+)"/g)].map((m) => m[1]));
  const fichiers = existsSync(dossier) ? readdirSync(dossier).filter((f) => f.endsWith(".webp")) : [];
  const ids = [];
  const avertissements = [];
  for (const f of fichiers.sort()) {
    const id = f.slice(0, -".webp".length);
    const chemin = resolve(dossier, f);
    if (!idsCatalogue.has(id)) {
      avertissements.push(`${f} : id inconnu du catalogue, ignoré`);
      continue;
    }
    const poids = statSync(chemin).size;
    if (poids > POIDS_MAX) avertissements.push(`${f} : ${Math.round(poids / 1024)} Ko (> 40 Ko)`);
    const dim = dimensionsWebp(readFileSync(chemin));
    if (!dim) avertissements.push(`${f} : WebP illisible`);
    else if (dim.w !== TAILLE || dim.h !== TAILLE) avertissements.push(`${f} : ${dim.w}x${dim.h} (attendu ${TAILLE}x${TAILLE})`);
    ids.push(id);
  }
  return { ids, avertissements };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { ids, avertissements } = genererManifeste();
  for (const a of avertissements) console.warn(`attention : ${a}`);
  const contenu = JSON.stringify({ ids }, null, 2) + "\n";
  if (process.argv.includes("--check")) {
    const actuel = existsSync(sortie) ? readFileSync(sortie, "utf8") : "";
    if (actuel !== contenu) {
      console.error("couvertures.json n'est pas à jour : lancer node tools/biblio/couvertures-manifest.mjs");
      process.exit(1);
    }
    console.log(`couvertures : manifeste à jour (${ids.length})`);
  } else {
    writeFileSync(sortie, contenu);
    console.log(`couvertures : ${ids.length} image(s) listée(s) dans ${sortie}`);
  }
}
