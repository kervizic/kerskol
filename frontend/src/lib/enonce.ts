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
 * Classe d'un enonce selon sa forme : EGALITE courte (« 7 × 3 = ? »,
 * « La moitié de 16 = ? ») -> taille « calcul » ; toute question en mots
 * (« Quelle heure indique l'horloge ? », « Combien de fois 5 dans 35 ? »),
 * phrase longue ou plusieurs phrases -> taille « phrase » (plafonnee).
 * Retour d'Iris (08/12, iPad) : une question courte SANS egalite prenait la
 * taille calcul (54 a 64 px) et ecrasait l'horloge et les reponses.
 */
export function classeEnonce(enonce: string): string {
  const texte = enonce.trim();
  const plusieursPhrases = /[.!?…]\s+\S/u.test(texte);
  const egalite = texte.includes("=");
  return !egalite || texte.length > LONGUEUR_MAX_CALCUL || plusieursPhrases ? CLASSE_ENONCE_PHRASE : CLASSE_ENONCE;
}

// Reponses toutes courtes (« 12 h 30 », « 7 », « regarde ») : 2 colonnes meme
// sur telephone, pour que la figure, les reponses et « Indice » tiennent a l'ecran.
const LONGUEUR_MAX_CHOIX_COURT = 10;

/** Classe de la grille de reponses : « courte » si chaque reponse tient en 10 caracteres. */
export function classeQcm(labels: readonly string[]): string {
  const courts = labels.length >= 2 && labels.every((l) => l.trim().length <= LONGUEUR_MAX_CHOIX_COURT);
  return courts ? "kk-qcm kk-qcm--court" : "kk-qcm";
}
