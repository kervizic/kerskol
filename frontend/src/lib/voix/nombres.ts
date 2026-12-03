// Verbalisation des nombres 0..10000 en francais. Doit rester identique a
// tools/tts/nombres_fr.py (nombre_en_lettres) : sert au decoupage toks() cote
// front (les chiffres doivent devenir les memes mots que ceux synthetises) et au
// futur exercice de lecture. Graphie classique (pas les rectifications 1990).
// Refonte phase 3 : delegue a l'implementation unique enLettresFr (meme
// resultat sur 0..10000, verifie par lettres-unique.test.ts).
import { enLettresFr } from "../../domain/diagnostic/lettres";

export function nombreEnLettres(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 10000) return String(n);
  return enLettresFr(n, "trad");
}
