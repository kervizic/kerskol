#!/usr/bin/env node
// analyse-opensource.mjs - etude des packs de niveaux de clones open source de
// « Relie les fruits » (Numberlink / type Flow) : progression (taille, paires,
// longueur des chemins) + passage au verificateur « sans raccourci ».
//
// Usage : node tools/jeux/analyse-opensource.mjs <dossier> <format>
//   format "craftoonix" : fichiers sizeS/pairsP.txt, une grille par ligne :
//       W H x1 y1 x2 y2 ... (bouts seulement) — depot MIT, importable.
//   format "chemins"   : lignes "w,h,...#r,c;r,c|r,c;..." (chemins complets) —
//       ANALYSE STATISTIQUE SEULEMENT (packs derives du jeu commercial : on
//       n'en reprend jamais une grille).
// Option --export <fichier.json> : grilles craftoonix qui passent (solution
// couvrante + sans raccourci), au format de nos grilles (sans fruits).
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { compterSolutionsRelache, solutionRelache } from "./verifier.mjs";

const [dir, format] = process.argv.slice(2);
const exportIdx = process.argv.indexOf("--export");
const exportFile = exportIdx > 0 ? process.argv[exportIdx + 1] : null;

const stats = {}; // cle "WxH/P" -> { n, passe, couvre, longueurs: [] }
const exportes = [];
const cle = (w, h, p) => `${w}x${h}/${p}`;
function st(k) { return (stats[k] ??= { n: 0, passe: 0, nonCouvrant: 0, multi: 0, impossible: 0, cap: 0, longMoy: [] }); }

for (const f of readdirSync(dir).filter((x) => x.endsWith(".txt")).sort()) {
  const lignes = readFileSync(resolve(dir, f), "utf8").split("\n").map((l) => l.trim()).filter(Boolean);
  for (const l of lignes) {
    if (format === "craftoonix") {
      const v = l.split(/\s+/).map(Number);
      const [w, h] = v;
      const ep = [];
      for (let i = 2; i + 3 < v.length; i += 4) ep.push([v[i + 1] * w + v[i], v[i + 3] * w + v[i + 2]]);
      const s = st(cle(w, h, ep.length));
      s.n++;
      const r = compterSolutionsRelache(w, h, ep, 2);
      if (r === 0) { s.impossible++; continue; }
      if (r === -1) { s.cap++; continue; }
      if (r >= 2) { s.multi++; continue; }
      const sol = solutionRelache(w, h, ep);
      if (!sol || !sol.couvre) { s.nonCouvrant++; continue; }
      s.passe++;
      s.longMoy.push(sol.chemins.reduce((a, c) => a + c.length, 0) / sol.chemins.length);
      exportes.push({ source: `${f}:${lignes.indexOf(l) + 1}`, w, h, chemins: sol.chemins.map((c) => c.map((x) => [Math.floor(x / w), x % w])) });
    } else if (format === "chemins") {
      if (l.startsWith("@") || !l.includes("#")) continue;
      const [tete, corps] = l.split("#");
      const [w, h] = tete.split(",").map(Number);
      const chemins = corps.split("|").map((p) => p.split(";").map((c) => c.split(",").map(Number)));
      const s = st(cle(w, h, chemins.length));
      s.n++;
      s.longMoy.push(chemins.reduce((a, c) => a + c.length, 0) / chemins.length);
      const ep = chemins.map((c) => [c[0][0] * w + c[0][1], c.at(-1)[0] * w + c.at(-1)[1]]);
      const r = compterSolutionsRelache(w, h, ep, 2);
      if (r === 1) s.passe++; else if (r === -1) s.cap++; else if (r >= 2) s.multi++; else s.impossible++;
    }
  }
}

const moy = (xs) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : "-");
console.log("taille/paires\tgrilles\tsans_raccourci\tmulti\tnon_couvrant\timpossible\tnon_prouve\tlong_moy_chemin");
for (const [k, s] of Object.entries(stats).sort((a, b) => {
  const [wa, pa] = a[0].split("/").map((x) => parseInt(x, 10));
  const [wb, pb] = b[0].split("/").map((x) => parseInt(x, 10));
  return wa - wb || pa - pb;
})) {
  console.log(`${k}\t${s.n}\t${s.passe}\t${s.multi}\t${s.nonCouvrant}\t${s.impossible}\t${s.cap}\t${moy(s.longMoy)}`);
}
if (exportFile) {
  writeFileSync(exportFile, JSON.stringify(exportes));
  console.log(`export : ${exportes.length} grilles -> ${exportFile}`);
}
