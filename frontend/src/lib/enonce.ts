// Hierarchie de lecture des exercices : l'ENONCE est le texte le plus visible,
// les choix de reponse sont plus petits (tokens --kk-enonce-* / --kk-choix-*
// dans styles/app.css). Un seul systeme de tailles pour tous les types
// d'exercice (seance, defi, parcours Histoire / Geographie / Sciences) :
//   - « calcul » : expression courte (« 7 × 3 = ? », « La moitié de 16 = ? ») ;
//   - « phrase » : consigne ou probleme redige, sur plusieurs lignes.
// Seule la presentation change : le texte (lu par la voix) n'est jamais touche.

/** Classe commune de l'enonce (taille « calcul », la plus grande). */
export const CLASSE_ENONCE = "kk-enonce";

/** Enonce redige (consigne, question, probleme) : meme classe, taille « phrase ». */
export const CLASSE_ENONCE_PHRASE = "kk-enonce kk-enonce--phrase";

// Au-dela, l'enonce ne tient plus sur une ou deux lignes en taille « calcul »
// sur un telephone de 390 px.
const LONGUEUR_MAX_CALCUL = 40;

/**
 * Classe d'un enonce selon sa forme : expression courte -> taille « calcul »,
 * phrase longue ou plusieurs phrases -> taille « phrase ».
 */
export function classeEnonce(enonce: string): string {
  const texte = enonce.trim();
  const plusieursPhrases = /[.!?…]\s+\S/u.test(texte);
  return texte.length > LONGUEUR_MAX_CALCUL || plusieursPhrases ? CLASSE_ENONCE_PHRASE : CLASSE_ENONCE;
}
