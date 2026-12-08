// Etape (1 a 4) de chaque batiment du village dessine. Logique PURE.
//
// MATIERES (ecole, epicerie, phare, mairie, moulin, chateau, port) : maitrise
// de la matiere, calculee a partir de la progression DEJA renvoyee a l'appli
// (niveau_max_atteint par competence). Chaque competence de la classe de
// l'enfant (et des sous-matieres actives) vaut nb_niveaux « niveaux » a gagner ;
// on compte les niveaux deja gagnes (plus haut niveau atteint).
//   etape 2 : 10 % des niveaux de la matiere gagnes
//   etape 3 : 35 %
//   etape 4 : 70 % (« magnifique » : la matiere est bien maitrisee, pas besoin
//             de 100 %)
//
// ACTIVITES (usage) :
//   bibliotheque : histoires lues      2 / 6 / 15
//   maison des jeux : parties jouees   5 / 20 / 50
//   defi chrono : defis termines       3 / 10 / 25
//   dictee : dictees faites            3 / 10, puis etape 4 = 10 dictees ET la
//            moitie des notions de dictee reussies (l'appli ne retient que les
//            10 dernieres dictees : on ne peut pas compter au-dela).
//
// L'etape NE REDESCEND JAMAIS : voir memoire.ts (on garde la plus haute).

import { classeDansPortee } from "../../lib/types";
import type { Classe, Competence, Progression } from "../../lib/types";
import { BATIMENTS, NB_ETAPES, type BatimentDef, type BatimentId, type Usage } from "./batiments";

export const SEUILS_MATIERE = [0.1, 0.35, 0.7] as const; // etapes 2, 3, 4

export const SEUILS_USAGE: Record<Exclude<Usage, "dictee">, readonly [number, number, number]> = {
  lecture: [2, 6, 15],
  jeux: [5, 20, 50],
  defi: [3, 10, 25],
};
export const SEUILS_DICTEE = [3, 10] as const; // etapes 2, 3 (dictees faites)

export interface Maitrise {
  points: number; // niveaux gagnes
  total: number; // niveaux possibles
}

// Ce qu'il manque pour l'etape suivante (null = etape 4 atteinte).
export type Manque =
  | { quoi: "niveaux"; combien: number; matiere: string } // matiere = « en français »
  | { quoi: "histoires" | "parties" | "defis" | "dictees" | "notions"; combien: number };

export interface EtapeCalculee {
  etape: number; // 1..4
  manque: Manque | null; // relatif a etape + 1
}

// Donnees d'entree, toutes facultatives : une source inconnue (requete en
// echec, hors ligne) donne `null` pour le batiment (on garde alors l'etape
// memorisee, sans fete).
export interface DonneesVillage {
  classe: Classe;
  domainesActifs?: string[] | null;
  competences: Competence[] | null; // toutes matieres (null = inconnu)
  progressions: Progression[] | null;
  histoiresLues: number | null;
  parties: number | null;
  defis: number | null;
  dictee: { faites: number; notionsReussies: number; notions: number } | null;
}

export function maitriseMatiere(
  matiere: string,
  competences: Competence[],
  progressions: Progression[],
  classe: Classe,
  domainesActifs?: string[] | null,
): Maitrise {
  let portee = competences.filter(
    (c) => c.matiere === matiere && c.actif !== false && classeDansPortee(c.classe_min, c.classe_max, classe),
  );
  // Sous-matieres coupees par le parent : elles ne comptent pas (sinon l'etape
  // 4 deviendrait impossible). Si le filtre vide tout, on garde la matiere entiere.
  if (domainesActifs && domainesActifs.length > 0) {
    const filtre = portee.filter((c) => domainesActifs.includes(c.domaine));
    if (filtre.length > 0) portee = filtre;
  }
  const max: Record<string, number> = {};
  for (const p of progressions) max[p.competence] = Math.max(max[p.competence] ?? 0, p.niveau_max_atteint ?? 0);
  let points = 0;
  let total = 0;
  for (const c of portee) {
    const n = Math.max(1, c.nb_niveaux || 4);
    total += n;
    points += Math.min(n, Math.max(0, max[c.code] ?? 0));
  }
  return { points, total };
}

export function etapeMatiere(m: Maitrise, matiere: string): EtapeCalculee {
  if (m.total <= 0) return { etape: 1, manque: null };
  let etape = 1;
  for (const s of SEUILS_MATIERE) if (m.points >= Math.ceil(s * m.total)) etape++;
  return { etape, manque: manqueMatiere(m, etape, matiere) };
}

// Niveaux encore a gagner pour passer de `etape` a etape + 1.
export function manqueMatiere(m: Maitrise, etape: number, matiere: string): Manque | null {
  if (etape >= NB_ETAPES || m.total <= 0) return null;
  const cible = Math.ceil(SEUILS_MATIERE[etape - 1] * m.total);
  return { quoi: "niveaux", combien: Math.max(1, cible - m.points), matiere };
}

const UNITE: Record<Exclude<Usage, "dictee">, "histoires" | "parties" | "defis"> = {
  lecture: "histoires",
  jeux: "parties",
  defi: "defis",
};

export function etapeUsage(usage: Exclude<Usage, "dictee">, n: number): EtapeCalculee {
  const seuils = SEUILS_USAGE[usage];
  let etape = 1;
  for (const s of seuils) if (n >= s) etape++;
  return { etape, manque: manqueUsage(usage, n, etape) };
}

export function manqueUsage(usage: Exclude<Usage, "dictee">, n: number, etape: number): Manque | null {
  if (etape >= NB_ETAPES) return null;
  return { quoi: UNITE[usage], combien: Math.max(1, SEUILS_USAGE[usage][etape - 1] - n) };
}

function notionsPourEtape4(notions: number): number {
  return Math.max(1, Math.ceil(notions / 2));
}

export function etapeDictee(d: { faites: number; notionsReussies: number; notions: number }): EtapeCalculee {
  let etape = 1;
  if (d.faites >= SEUILS_DICTEE[0]) etape = 2;
  if (d.faites >= SEUILS_DICTEE[1]) etape = 3;
  if (etape === 3 && d.notions > 0 && d.notionsReussies >= notionsPourEtape4(d.notions)) etape = 4;
  return { etape, manque: manqueDictee(d, etape) };
}

export function manqueDictee(d: { faites: number; notionsReussies: number; notions: number }, etape: number): Manque | null {
  if (etape >= NB_ETAPES) return null;
  if (etape <= 2) return { quoi: "dictees", combien: Math.max(1, SEUILS_DICTEE[etape - 1] - d.faites) };
  if (d.notions <= 0) return null; // notions inconnues : rien a promettre
  return { quoi: "notions", combien: Math.max(1, notionsPourEtape4(d.notions) - d.notionsReussies) };
}

// Etape calculee d'un batiment (null = donnees indisponibles).
export function etapeBatiment(def: BatimentDef, d: DonneesVillage): EtapeCalculee | null {
  const src = def.source;
  if (src.type === "matiere") {
    if (!d.competences || !d.progressions) return null;
    const m = maitriseMatiere(src.matiere, d.competences, d.progressions, d.classe, d.domainesActifs);
    if (m.total === 0) return null; // referentiel de la matiere inconnu
    return etapeMatiere(m, def.enMatiere ?? `en ${def.libelle.toLowerCase()}`);
  }
  switch (src.usage) {
    case "lecture":
      return d.histoiresLues == null ? null : etapeUsage("lecture", d.histoiresLues);
    case "jeux":
      return d.parties == null ? null : etapeUsage("jeux", d.parties);
    case "defi":
      return d.defis == null ? null : etapeUsage("defi", d.defis);
    case "dictee":
      return d.dictee == null ? null : etapeDictee(d.dictee);
  }
}

// Ce qu'il manque pour passer de `etape` (etape AFFICHEE, peut etre au-dessus
// de la calculee) a etape + 1. null = etape 4 ou donnees inconnues.
export function manqueBatiment(def: BatimentDef, d: DonneesVillage, etape: number): Manque | null {
  if (etape >= NB_ETAPES) return null;
  const src = def.source;
  if (src.type === "matiere") {
    if (!d.competences || !d.progressions) return null;
    const m = maitriseMatiere(src.matiere, d.competences, d.progressions, d.classe, d.domainesActifs);
    return manqueMatiere(m, etape, def.enMatiere ?? `en ${def.libelle.toLowerCase()}`);
  }
  switch (src.usage) {
    case "lecture":
      return d.histoiresLues == null ? null : manqueUsage("lecture", d.histoiresLues, etape);
    case "jeux":
      return d.parties == null ? null : manqueUsage("jeux", d.parties, etape);
    case "defi":
      return d.defis == null ? null : manqueUsage("defi", d.defis, etape);
    case "dictee":
      return d.dictee == null ? null : manqueDictee(d.dictee, etape);
  }
}

export function etapesVillage(d: DonneesVillage): Record<BatimentId, EtapeCalculee | null> {
  const out = {} as Record<BatimentId, EtapeCalculee | null>;
  for (const b of BATIMENTS) out[b.id] = etapeBatiment(b, d);
  return out;
}

// « Encore X pour l'étape suivante », dit simplement pour une enfant de CE2.
// `etapeAffichee` peut etre au-dessus de l'etape calculee (l'etape ne redescend
// jamais) : on recalcule alors le manque vers l'etape affichee + 1.
export function phraseProchaineEtape(def: BatimentDef, etapeAffichee: number, manque: Manque | null): string {
  const nom = def.nom.replace(/^L'/, "l'").replace(/^Le /, "le ").replace(/^La /, "la ");
  if (etapeAffichee >= NB_ETAPES) return `${majuscule(def.nom)} est magnifique ! Tu l'as construit${feminin(def) ? "e" : ""} jusqu'au bout.`;
  if (!manque) return `Continue et ${nom} va grandir !`;
  const n = manque.combien;
  const s = n > 1 ? "s" : "";
  switch (manque.quoi) {
    case "niveaux":
      return `Gagne encore ${n} niveau${n > 1 ? "x" : ""} ${manque.matiere} et ${nom} va grandir !`;
    case "histoires":
      return `Lis encore ${n} histoire${s} et ${nom} va grandir !`;
    case "parties":
      return `Joue encore ${n} partie${s} et ${nom} va grandir !`;
    case "defis":
      return `Fais encore ${n} défi${s} chrono et ${nom} va grandir !`;
    case "dictees":
      return `Fais encore ${n} dictée${s} et ${nom} va grandir !`;
    case "notions":
      return `Réussis encore ${n} règle${s} de dictée et ${nom} va devenir magnifique !`;
  }
}

function majuscule(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function feminin(def: BatimentDef): boolean {
  return /^La /.test(def.nom) || ["ecole", "epicerie", "bibliotheque"].includes(def.id);
}
