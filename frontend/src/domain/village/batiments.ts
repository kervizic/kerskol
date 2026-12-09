// Les 11 batiments du village dessine (un par matiere ou activite) et ce qu'ils
// ouvrent quand on les touche. Logique PURE (testable sans rendu).
//
// Images : public/village/<theme>/<id>-<etape>.webp (etapes 1 a 4), liste
// figee par theme dans village-images.json (genere par
// scripts/village-detourage.py --theme <theme>).
//
// Themes : un theme = un jeu complet de 44 dessins. Son identifiant reprend
// celui de l'univers (docs/motivation.md, « Les univers ») qu'il habille. Un
// seul theme pour l'instant (village_breton, l'univers par defaut) et AUCUN
// selecteur : THEME_VILLAGE_COURANT est utilise pour tous les enfants. Ajouter
// un theme = deposer ses images + une entree dans le manifeste ; le brancher
// sur profil.univers se fera alors ici (themeVillage).

import { FEATURE_DICTEE_PARENT } from "../featureFlags";
import { classeDansPortee } from "../../lib/types";
import type { Classe, UniversId } from "../../lib/types";
import manifeste from "./village-images.json";

export type BatimentId =
  | "ecole"
  | "epicerie"
  | "phare"
  | "mairie"
  | "bibliotheque"
  | "kiosque"
  | "horloge"
  | "poste"
  | "moulin"
  | "chateau"
  | "port";

export type Usage = "lecture" | "jeux" | "defi" | "dictee";

// D'ou vient l'etape du batiment : la maitrise d'une matiere, ou l'usage
// d'une activite (histoires lues, parties, defis, dictees).
export type SourceEtape =
  | { type: "matiere"; matiere: string }
  | { type: "usage"; usage: Usage };

// Ce que le batiment ouvre. `seance` = une seance de la matiere `matiere`.
export type Destination =
  | { vers: "seance"; matiere: string }
  | { vers: "sciences-parcours" | "histoire" | "geo-parcours" | "bibliotheque" | "maison-jeux" | "defi" | "dictee-maitresse" };

export interface BatimentDef {
  id: BatimentId;
  nom: string; // « L'école »
  libelle: string; // nom de la matiere / activite affiche sous le batiment
  source: SourceEtape;
  enMatiere?: string; // « en français » (phrase « Gagne encore 3 niveaux en français »)
}

// Ordre = ordre du chemin du village (matieres de tous les jours d'abord, puis
// les activites, puis les batiments du CM1).
export const BATIMENTS: readonly BatimentDef[] = [
  { id: "ecole", nom: "L'école", libelle: "Français", source: { type: "matiere", matiere: "FR" }, enMatiere: "en français" },
  { id: "epicerie", nom: "L'épicerie", libelle: "Maths", source: { type: "matiere", matiere: "MA" }, enMatiere: "en maths" },
  { id: "phare", nom: "Le phare", libelle: "Questionner le monde", source: { type: "matiere", matiere: "QM" }, enMatiere: "dans Questionner le monde" },
  { id: "mairie", nom: "La mairie", libelle: "Vivre ensemble", source: { type: "matiere", matiere: "EMC" }, enMatiere: "dans Vivre ensemble" },
  { id: "bibliotheque", nom: "La bibliothèque", libelle: "Bibliothèque", source: { type: "usage", usage: "lecture" } },
  { id: "kiosque", nom: "Le kiosque des jeux", libelle: "Maison des jeux", source: { type: "usage", usage: "jeux" } },
  { id: "horloge", nom: "La tour de l'horloge", libelle: "Défi chrono", source: { type: "usage", usage: "defi" } },
  { id: "poste", nom: "La poste", libelle: "Dictée", source: { type: "usage", usage: "dictee" } },
  { id: "moulin", nom: "Le moulin", libelle: "Sciences", source: { type: "matiere", matiere: "ST" }, enMatiere: "en sciences" },
  { id: "chateau", nom: "Le château", libelle: "Histoire", source: { type: "matiere", matiere: "HIST" }, enMatiere: "en histoire" },
  { id: "port", nom: "Le port", libelle: "Géographie", source: { type: "matiere", matiere: "GEO" }, enMatiere: "en géographie" },
];

export const NB_ETAPES = 4;

// Identifiant d'un theme du village = identifiant de l'univers qu'il habille.
export type ThemeVillageId = UniversId;

export interface ThemeVillage {
  id: ThemeVillageId;
  label: string;
  ids: readonly string[]; // images presentes (« ecole-2 »...)
}

interface ManifesteVillage {
  taille: number;
  themeParDefaut: string;
  themes: Record<string, { label: string; source?: string; ids: string[]; sol?: string[] }>;
}

const MANIFESTE = manifeste as ManifesteVillage;

// Liste des themes connus (ordre du manifeste).
export const THEMES_VILLAGE: readonly ThemeVillage[] = Object.entries(MANIFESTE.themes).map(([id, t]) => ({
  id: id as ThemeVillageId,
  label: t.label,
  ids: t.ids,
}));

// Theme utilise partout tant qu'il n'y a pas de choix par enfant.
export const THEME_VILLAGE_COURANT = MANIFESTE.themeParDefaut as ThemeVillageId;

export function imagesDuTheme(theme: ThemeVillageId): ReadonlySet<string> {
  return new Set(MANIFESTE.themes[theme]?.ids ?? []);
}

export const IMAGES_PRESENTES: ReadonlySet<string> = imagesDuTheme(THEME_VILLAGE_COURANT);

// Variante « posee au sol » (scene du village) : meme dessin, sans la galette
// d'herbe ni le gros lisere d'autocollant (scripts/village-detourage.py --sol).
export function imagesSolDuTheme(theme: ThemeVillageId): ReadonlySet<string> {
  return new Set(MANIFESTE.themes[theme]?.sol ?? []);
}

export const IMAGES_SOL_PRESENTES: ReadonlySet<string> = imagesSolDuTheme(THEME_VILLAGE_COURANT);

export function idImage(id: BatimentId, etape: number): string {
  return `${id}-${Math.min(NB_ETAPES, Math.max(1, Math.round(etape)))}`;
}

// Chemin de l'image, ou null si elle n'est pas dans le manifeste (repli dessine
// en CSS : on ne demande jamais une image absente).
export function imageBatiment(
  id: BatimentId,
  etape: number,
  presentes: ReadonlySet<string> = IMAGES_PRESENTES,
  theme: ThemeVillageId = THEME_VILLAGE_COURANT
): string | null {
  const nom = idImage(id, etape);
  return presentes.has(nom) ? `/village/${theme}/${nom}.webp` : null;
}

// Image « au sol » pour la scene ; a defaut, l'image normale (jamais d'image absente).
export function imageBatimentSol(
  id: BatimentId,
  etape: number,
  sol: ReadonlySet<string> = IMAGES_SOL_PRESENTES,
  presentes: ReadonlySet<string> = IMAGES_PRESENTES,
  theme: ThemeVillageId = THEME_VILLAGE_COURANT
): string | null {
  const nom = idImage(id, etape);
  return sol.has(nom) ? `/village/${theme}/sol/${nom}.webp` : imageBatiment(id, etape, presentes, theme);
}

// Texte alternatif : « L'école, étape 2 sur 4 ».
export function texteAlternatif(def: Pick<BatimentDef, "nom">, etape: number): string {
  return `${def.nom}, étape ${etape} sur ${NB_ETAPES}`;
}

export type Cible = { ouvert: true; destination: Destination } | { ouvert: false; raison: string };

// Que se passe-t-il quand on touche le batiment, pour CE profil ? Memes regles
// de visibilite que les anciens boutons du village : Histoire / Geographie /
// Sciences a partir du CM1 ; une matiere de seance seulement si elle est active.
export function cibleBatiment(
  def: BatimentDef,
  profil: { classe: Classe; matieres_actives?: string[] | null },
  dicteeParent: boolean = FEATURE_DICTEE_PARENT,
): Cible {
  const actives = profil.matieres_actives ?? ["MA"];
  const cm1 = classeDansPortee("CM1", undefined, profil.classe);
  const pasOuverte = "Cette matière n'est pas encore ouverte. Demande à un parent de l'ouvrir dans les réglages.";
  const auCm1 = "Ce bâtiment s'ouvrira au CM1.";
  switch (def.id) {
    case "bibliotheque":
      return { ouvert: true, destination: { vers: "bibliotheque" } };
    case "kiosque":
      return { ouvert: true, destination: { vers: "maison-jeux" } };
    case "horloge":
      return { ouvert: true, destination: { vers: "defi" } };
    case "poste":
      if (dicteeParent) return { ouvert: true, destination: { vers: "dictee-maitresse" } };
      // La dictee se fait dans les seances de francais (dictee detective).
      return actives.includes("FR")
        ? { ouvert: true, destination: { vers: "seance", matiere: "FR" } }
        : { ouvert: false, raison: "La dictée se fait avec le français. Demande à un parent de l'ouvrir dans les réglages." };
    case "moulin":
      return cm1 ? { ouvert: true, destination: { vers: "sciences-parcours" } } : { ouvert: false, raison: auCm1 };
    case "chateau":
      return cm1 ? { ouvert: true, destination: { vers: "histoire" } } : { ouvert: false, raison: auCm1 };
    case "port":
      return cm1 ? { ouvert: true, destination: { vers: "geo-parcours" } } : { ouvert: false, raison: auCm1 };
    default: {
      const matiere = def.source.type === "matiere" ? def.source.matiere : "MA";
      return actives.includes(matiere)
        ? { ouvert: true, destination: { vers: "seance", matiere } }
        : { ouvert: false, raison: pasOuverte };
    }
  }
}
