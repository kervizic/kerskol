// Banc d'essai du village dessine, en MODE DEMO LOCAL uniquement (isDemo() est
// toujours faux en production). `?demo=1&village=debut|encours|fin` remplace
// les donnees par des progressions SIMULEES (aucune donnee reelle), pour les
// captures de maquette : le vrai calcul d'etape tourne dessus.
// Le profil de demo est vu comme un CM1 avec toutes les matieres (sinon les
// batiments du CM1 seraient fermes sur la maquette), sauf le scenario « ce2 » :
// un enfant de CE2 (moulin, chateau et port fermes, cadenas).

import type { Classe, Competence, Progression } from "../../lib/types";
import { TOUTES_MATIERES } from "../matieres";
import { BATIMENTS, type BatimentId } from "./batiments";
import type { DonneesVillage } from "./etapes";

export type ScenarioVillage = "debut" | "encours" | "fin" | "ce2";

const SCENARIOS: Record<ScenarioVillage, Record<BatimentId, number>> = {
  debut: { ecole: 1, epicerie: 1, phare: 1, mairie: 1, bibliotheque: 1, kiosque: 1, horloge: 1, poste: 1, moulin: 1, chateau: 1, port: 1 },
  encours: { ecole: 3, epicerie: 4, phare: 2, mairie: 2, bibliotheque: 3, kiosque: 4, horloge: 2, poste: 1, moulin: 2, chateau: 1, port: 3 },
  ce2: { ecole: 2, epicerie: 3, phare: 2, mairie: 1, bibliotheque: 2, kiosque: 3, horloge: 1, poste: 2, moulin: 1, chateau: 1, port: 1 },
  fin: { ecole: 4, epicerie: 4, phare: 4, mairie: 4, bibliotheque: 4, kiosque: 4, horloge: 4, poste: 4, moulin: 4, chateau: 4, port: 4 },
};

export function scenarioVillage(search: string = lireSearch()): ScenarioVillage | null {
  const v = new URLSearchParams(search).get("village");
  return v === "debut" || v === "encours" || v === "fin" || v === "ce2" ? v : null;
}

// 10 competences a 4 niveaux par matiere (40 niveaux) ; points selon l'etape visee.
const POINTS = [0, 2, 8, 20, 34];
const LECTURE = [0, 1, 4, 10, 16];
const JEUX = [0, 2, 12, 35, 60];
const DEFIS = [0, 1, 6, 18, 30];
const DICTEES = [0, 1, 5, 10, 10];
const NOTIONS = [0, 0, 0, 2, 4];

export function donneesDemoVillage(scenario: ScenarioVillage, profilId = "demo"): DonneesVillage {
  const cible = SCENARIOS[scenario];
  const competences: Competence[] = [];
  const progressions: Progression[] = [];
  for (const b of BATIMENTS) {
    if (b.source.type !== "matiere") continue;
    let reste = POINTS[cible[b.id]];
    for (let i = 0; i < 10; i++) {
      const code = `${b.source.matiere}.DEMO.${i}`;
      competences.push({ code, matiere: b.source.matiere, domaine: "demo", libelle: code, ordre: i, nb_niveaux: 4, actif: true });
      const n = Math.min(4, reste);
      reste -= n;
      if (n > 0) progressions.push({ profil_id: profilId, competence: code, niveau: n, niveau_max_atteint: n, placement_termine: true });
    }
  }
  return {
    classe: profilDemoVillage(scenario).classe,
    domainesActifs: null,
    competences,
    progressions,
    histoiresLues: LECTURE[cible.bibliotheque],
    parties: JEUX[cible.kiosque],
    defis: DEFIS[cible.horloge],
    dictee: { faites: DICTEES[cible.poste], notionsReussies: NOTIONS[cible.poste], notions: 6 },
  };
}

export const MATIERES_DEMO_VILLAGE = TOUTES_MATIERES;

// Classe et matieres ouvertes du profil de demo selon le scenario.
export function profilDemoVillage(scenario: ScenarioVillage): { classe: Classe; matieres_actives: string[] } {
  return scenario === "ce2"
    ? { classe: "CE2", matieres_actives: ["MA", "FR", "QM", "EMC"] }
    : { classe: "CM1", matieres_actives: [...MATIERES_DEMO_VILLAGE] };
}

function lireSearch(): string {
  try {
    return window.location.search;
  } catch {
    return "";
  }
}
