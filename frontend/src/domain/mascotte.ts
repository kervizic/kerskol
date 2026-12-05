// Mascotte de Kerskol : une HERMINE (symbole breton), dessinee en style kawaii.
// Images generees avec Qwen-Image (licence Apache 2.0) et un modele de
// mascotte entraine maison, detourees par tools/mascotte/detourer.py (fond ->
// transparent, sans retouche du dessin). Credits : docs/credits-images.md et
// page /credits.
//
// Regles d'usage (bienveillance) :
//   * bonne reponse : joie / bravo en ALTERNANCE (jamais toujours la meme) ;
//   * erreur de l'enfant : TOUJOURS « encourage », JAMAIS triste / fachee / peur ;
//   * indice ouvert : reflechit ; fin de seance : bravo / rit ;
//   * pause ou fin de journee : fatiguee ;
//   * triste / peur / fachee / surprise : reserves aux exercices EMC sur les
//     emotions (l'hermine MONTRE une emotion a reconnaitre).

export type ExpressionMascotte =
  | "joie"
  | "bravo"
  | "surprise"
  | "reflechit"
  | "encourage"
  | "rit"
  | "triste"
  | "peur"
  | "fachee"
  | "fatiguee"
  | "coucou"
  | "ballon"
  | "lecture"
  | "gateau"
  | "peint";

interface FicheMascotte {
  fichier: string; // nom de base dans /img/mascotte (sans taille ni extension)
  alt: string; // texte alternatif en francais simple
}

export const MASCOTTE: Record<ExpressionMascotte, FicheMascotte> = {
  joie: { fichier: "hermine-joie", alt: "L'hermine sourit, toute contente." },
  bravo: { fichier: "hermine-bravo", alt: "L'hermine lève les bras : bravo !" },
  surprise: { fichier: "hermine-surprise", alt: "L'hermine est surprise, la bouche ouverte." },
  reflechit: { fichier: "hermine-reflechit", alt: "L'hermine réfléchit avec toi." },
  encourage: { fichier: "hermine-encourage", alt: "L'hermine t'encourage : tu vas y arriver !" },
  rit: { fichier: "hermine-rit", alt: "L'hermine rit de bon cœur." },
  triste: { fichier: "hermine-triste", alt: "L'hermine est triste, une larme coule." },
  peur: { fichier: "hermine-peur", alt: "L'hermine a peur." },
  fachee: { fichier: "hermine-fachee", alt: "L'hermine est fâchée, les bras croisés." },
  fatiguee: { fichier: "hermine-fatiguee", alt: "L'hermine bâille : c'est l'heure de se reposer." },
  coucou: { fichier: "hermine-ballon-coucou", alt: "L'hermine te dit coucou avec un ballon." },
  ballon: { fichier: "hermine-ballon-crayon", alt: "L'hermine joue avec un ballon." },
  lecture: { fichier: "hermine-lecture", alt: "L'hermine lit un livre." },
  gateau: { fichier: "hermine-mange-gateau", alt: "L'hermine mange un gâteau." },
  peint: { fichier: "hermine-peint", alt: "L'hermine peint un tableau." },
};

// Expressions JAMAIS montrees apres une erreur de l'enfant.
export const EXPRESSIONS_NEGATIVES: readonly ExpressionMascotte[] = ["triste", "peur", "fachee"];

export const TAILLES_MASCOTTE = [256, 512] as const;

export function srcMascotte(e: ExpressionMascotte, taille: 256 | 512, ext: "webp" | "png"): string {
  return `/img/mascotte/${MASCOTTE[e].fichier}-${taille}.${ext}`;
}

// Bonne reponse numero n (0, 1, 2...) : alterne joie / bravo.
export function expressionBonneReponse(n: number): ExpressionMascotte {
  return Math.abs(Math.trunc(n)) % 2 === 0 ? "joie" : "bravo";
}

// Erreur de l'enfant : toujours un encouragement.
export function expressionErreur(): ExpressionMascotte {
  return "encourage";
}

// Fin de seance : fatiguee si le temps du jour est atteint, sinon bravo / rit
// en alternance (selon le nombre de reponses, pour varier d'une seance a l'autre).
export function expressionFinSeance(reponses: number, tempsAtteint: boolean): ExpressionMascotte {
  if (tempsAtteint) return "fatiguee";
  return Math.abs(Math.trunc(reponses)) % 2 === 0 ? "bravo" : "rit";
}

// Titre de fin de seance (audit final B6) : on recompense TOUJOURS l'effort,
// mais le titre ne doit pas sonner faux (« Belle seance » avec 0 sur 18).
// Formulations neutres (pas d'accord masculin / feminin a deviner).
export function titreFinSeance(surnom: string, correctes: number, reponses: number): string {
  if (reponses <= 0) return `À bientôt, ${surnom} !`;
  const taux = correctes / reponses;
  if (taux >= 0.7) return `Belle séance, ${surnom} !`;
  if (taux >= 0.4) return `Bon travail, ${surnom} !`;
  return `Merci pour tes efforts, ${surnom} !`;
}

// Phrase sous le titre de fin de seance.
export function sousTitreFinSeance(reponses: number): string {
  return reponses <= 0
    ? "Reviens quand tu veux : ton village t’attend."
    : "Ton village grandit : de nouvelles pierres sont posées.";
}
