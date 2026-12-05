// Typographie d'AFFICHAGE (audit final A2, C3) : evite les retours a la ligne
// qui cassent la lecture d'une enfant (« … deux ⏎ : 1 + 1 = 2 », « 19 ⏎ min »,
// « XVIe-⏎XVIIe siècle »).
//
// IMPORTANT : a utiliser UNIQUEMENT sur le texte affiche. La chaine lue par la
// voix reste la chaine d'origine (on ne passe jamais le resultat a la voix) :
// seuls des espaces deviennent insecables et un trait d'union devient
// insecable, aucun caractere prononce ne change.

const NBSP = " ";
const NB_HYPHEN = "‑";

// Unites courantes au CE2-CM2 (le \b final evite « 2 mangues »).
const UNITE = /(\d) (min|h|s|ms|mm|cm|dm|m|km|g|kg|mg|L|l|cL|dL|mL|€|%|°C|°)(?![\p{L}\d])/gu;
// Operateurs entre deux nombres : « 1 + 1 = 2 » reste sur une ligne.
const OPERATION = /(\d) ([+\-−×÷=<>≤≥:]) (?=\d)/gu;
// Ponctuation haute francaise : jamais en debut de ligne.
const PONCT_HAUTE = / ([:;!?»])/g;
const GUILLEMET_OUVRANT = /« /g;
// Siecles en chiffres romains : « XVIe-XVIIe ».
const SIECLES = /\b([IVXL]+e)-([IVXL]+e)\b/g;

/** Rend un texte francais insecable aux bons endroits, pour l'affichage. */
export function typoAffichage(texte: string): string {
  if (!texte) return texte;
  let s = texte.replace(SIECLES, `$1${NB_HYPHEN}$2`);
  // Deux passes : « 1 + 1 = 2 » a deux operateurs qui se chevauchent.
  s = s.replace(OPERATION, `$1${NBSP}$2${NBSP}`).replace(OPERATION, `$1${NBSP}$2${NBSP}`);
  s = s.replace(UNITE, `$1${NBSP}$2`);
  s = s.replace(PONCT_HAUTE, `${NBSP}$1`).replace(GUILLEMET_OUVRANT, `«${NBSP}`);
  return s;
}

/** Meme texte, une fois les espaces insecables ramenes a des espaces simples
 *  (utile aux tests : l'affichage ne change aucun caractere prononce). */
export function sansInsecables(texte: string): string {
  return texte.replace(/ /g, " ").replace(/‑/g, "-");
}
