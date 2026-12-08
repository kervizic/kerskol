// Donnees du village dessine : rassemble ce que l'appli connait DEJA (progression,
// referentiel, histoires lues sur l'appareil, defis, parties, dictees), calcule
// l'etape de chaque batiment, applique la memoire « ne redescend jamais » et
// prepare les fetes de passage d'etape. Chaque source est facultative : une
// requete en echec laisse le batiment a son etape memorisee (sans fete).

import { useEffect, useState } from "react";
import { compterPartiesJeux, getCompetencesVillage, getDefiResume, getDicteeContexte } from "../../lib/api";
import { isDemo } from "../../lib/demo";
import type { Competence, Profil, Progression } from "../../lib/types";
import { lireTextesLus } from "../biblio/biblio";
import { BATIMENTS, cibleBatiment, type BatimentDef, type BatimentId, type Cible } from "../../domain/village/batiments";
import { etapesVillage, manqueBatiment, type DonneesVillage, type Manque } from "../../domain/village/etapes";
import { ecrireMemoire, fusionnerEtapes, lireMemoire, type Fusion } from "../../domain/village/memoire";
import { donneesDemoVillage, MATIERES_DEMO_VILLAGE, scenarioVillage } from "../../domain/village/demoVillage";

export interface BatimentVue {
  def: BatimentDef;
  etape: number;
  manque: Manque | null;
  cible: Cible;
}

export interface EtatVillage {
  batiments: BatimentVue[];
  passages: Fusion["passages"];
}

// Requete facultative : toute erreur (y compris une fonction absente d'un mock
// de test) donne null.
async function essai<T>(f: () => Promise<T> | T): Promise<T | null> {
  try {
    return await f();
  } catch {
    return null;
  }
}

// Competences FR / ST / HIST / GEO : chargees une fois par ouverture de l'appli.
let competencesCache: Promise<Competence[] | null> | null = null;
function competencesVillage(): Promise<Competence[] | null> {
  if (!competencesCache) {
    competencesCache = essai(() => getCompetencesVillage()).then((c) => {
      if (c == null) competencesCache = null; // on retentera a la prochaine visite
      return c;
    });
  }
  return competencesCache;
}

async function chargerDonnees(profil: Profil, referentiel: Competence[], progression: Progression[]): Promise<DonneesVillage> {
  const [autres, defis, parties, dictee] = await Promise.all([
    competencesVillage(),
    essai(() => getDefiResume(profil.id)),
    essai(() => compterPartiesJeux(profil.id)),
    essai(() => getDicteeContexte(profil.id)),
  ]);
  const lus = await essai(() => lireTextesLus(profil.id).size);
  return {
    classe: profil.classe,
    domainesActifs: profil.domaines_actifs,
    // Referentiel (MA, QM, EMC) + autres matieres. Sans les autres, les
    // batiments FR / ST / HIST / GEO restent a leur etape memorisee.
    competences: [...referentiel, ...(autres ?? [])],
    progressions: progression,
    histoiresLues: lus,
    parties,
    defis: defis == null ? null : defis.reduce((n, d) => n + d.nb, 0),
    dictee:
      dictee == null
        ? null
        : {
            faites: dictee.vus.length,
            notions: dictee.ordre.length,
            notionsReussies: Object.values(dictee.maitrise).filter(Boolean).length,
          },
  };
}

export function useVillage(
  profil: Profil,
  referentiel: Competence[],
  progression: Progression[] | null,
): EtatVillage | null {
  const [etat, setEtat] = useState<EtatVillage | null>(null);

  useEffect(() => {
    if (progression === null) return;
    let alive = true;
    const scenario = isDemo() ? scenarioVillage() : null;
    const vu: Profil = scenario ? { ...profil, classe: "CM1", matieres_actives: MATIERES_DEMO_VILLAGE } : profil;
    const charge = scenario
      ? Promise.resolve(donneesDemoVillage(scenario, profil.id))
      : chargerDonnees(profil, referentiel, progression).catch(
          // Echec inattendu : village affiche quand meme, aux etapes memorisees.
          (): DonneesVillage => ({
            classe: profil.classe,
            competences: null,
            progressions: null,
            histoiresLues: null,
            parties: null,
            defis: null,
            dictee: null,
          }),
        );
    void charge.then((donnees) => {
      if (!alive) return;
      const calc = etapesVillage(donnees);
      const calculees: Partial<Record<BatimentId, number | null>> = {};
      for (const b of BATIMENTS) calculees[b.id] = calc[b.id]?.etape ?? null;
      const fusion = fusionnerEtapes(lireMemoire(profil.id), calculees);
      // Ecrite tout de suite : une fete n'est jouee qu'UNE fois par passage.
      ecrireMemoire(profil.id, fusion.memoire);
      setEtat({
        passages: fusion.passages,
        batiments: BATIMENTS.map((def) => {
          const etape = fusion.etapes[def.id];
          return { def, etape, manque: manqueBatiment(def, donnees, etape), cible: cibleBatiment(def, vu) };
        }),
      });
    });
    return () => {
      alive = false;
    };
    // Recalcul quand la progression (ou les reglages de matieres) changent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profil.id, profil.classe, profil.matieres_actives, profil.domaines_actifs, progression, referentiel]);

  return etat;
}
