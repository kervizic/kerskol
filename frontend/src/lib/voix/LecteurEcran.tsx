// Lecteur d'ECRAN partage par la seance avec les composants d'exercice
// (Questionner le monde, Vivre ensemble, lecture, grammaire, donnees, ecriture).
// La seance le fournit ; hors seance (tests, parcours) il vaut null et les
// composants restent muets, comme avant.
//
// Regle d'or inchangee : on ne joue QUE des sons presents dans le manifeste ;
// un morceau sans son est saute (et note dans le journal), jamais de faux son.

import { createContext, useContext, useEffect, useRef } from "react";

export interface LecteurEcran {
  disponible: boolean;
  // true si un son existe pour ce texte exact (affiche le petit haut-parleur).
  proseJouable: (texte: string) => boolean;
  // Lecture sur geste (petit haut-parleur d'un item).
  lire: (texte: string) => void;
  // Explication de la correction : lue tout de suite si la lecture auto est
  // active, et ajoutee a ce que relit « Relire ».
  lireCorrection: (texte: string) => void;
}

export const LecteurEcranContext = createContext<LecteurEcran | null>(null);

export function useLecteurEcran(): LecteurEcran | null {
  return useContext(LecteurEcranContext);
}

// Lit l'explication UNE fois, quand la correction apparait.
export function useLectureCorrection(corrige: boolean, explication: string | null | undefined): void {
  const lecteur = useLecteurEcran();
  const fait = useRef(false);
  useEffect(() => {
    if (!corrige || fait.current || !lecteur || !explication) return;
    fait.current = true;
    lecteur.lireCorrection(explication);
  }, [corrige, explication, lecteur]);
}
