// Memoire des QUESTIONS DEJA POSEES, d'une seance a l'autre (anti-repetition).
//
// Constat (Iris, 08/12) : rien ne retenait les questions vues d'une seance a la
// suivante. Chaque seance retirait au hasard dans la banque de la competence ;
// avec des banques de quelques items, la meme question revenait souvent.
//
// Regle :
//   * une question REUSSIE ne revient pas avant RETOUR_REUSSIE_JOURS jours ;
//   * une question RATEE peut revenir des le lendemain (RETOUR_RATEE_JOURS) :
//     la revoir plus tard est utile pour apprendre (dans la seance meme, le
//     moteur propose deja une question SEMBLABLE, jamais la meme) ;
//   * si la banque est epuisee, on reprend la question vue il y a le plus
//     longtemps plutot que de raccourcir la seance (cf. composer.materialize).
//
// Stockage : localStorage du navigateur, par profil (aucune base, aucune
// migration). Le serveur ne garde pas l'enonce exact des reponses, seulement la
// competence et le niveau : la memoire est donc locale a l'appareil. On ne
// stocke qu'une empreinte courte de l'enonce (hash), jamais le texte.

import { hashSeed } from "./rng";

export const RETOUR_REUSSIE_JOURS = 30;
export const RETOUR_RATEE_JOURS = 1;
// Au-dela, l'entree est oubliee (taille bornee du stockage). Doit rester
// superieur a RETOUR_REUSSIE_JOURS, sinon une reussie serait oubliee trop tot.
const OUBLI_JOURS = 45;
const MAX_ENTREES = 1500;
const JOUR = 86_400_000;

// Empreinte courte et stable d'une signature d'exercice (exerciceSignature).
export function cleQuestion(signature: string): string {
  return hashSeed(signature).toString(36) + hashSeed("k2", signature).toString(36);
}

// [cle, instant ms, 1 = reussie / 0 = ratee]
type Entree = [string, number, 0 | 1];

function lireStockage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export class QuestionsVues {
  private readonly key: string;
  private readonly store: Storage | null;

  constructor(profilId: string, store: Storage | null = lireStockage()) {
    this.key = `kerskol_questions_vues_${profilId}`;
    this.store = store;
  }

  private lire(): Entree[] {
    try {
      const raw = this.store?.getItem(this.key);
      const arr: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      return arr.filter(
        (e): e is Entree =>
          Array.isArray(e) && typeof e[0] === "string" && typeof e[1] === "number" && (e[2] === 0 || e[2] === 1)
      );
    } catch {
      return [];
    }
  }

  private ecrire(entrees: Entree[]): void {
    try {
      this.store?.setItem(this.key, JSON.stringify(entrees));
    } catch {
      /* quota / mode prive : la memoire est un confort, jamais bloquante */
    }
  }

  // Note une question posee (signature complete, cf. exerciceSignature).
  noter(signature: string, reussie: boolean, now: number = Date.now()): void {
    const cle = cleQuestion(signature);
    const garde = this.lire().filter((e) => e[0] !== cle && now - e[1] < OUBLI_JOURS * JOUR);
    garde.push([cle, now, reussie ? 1 : 0]);
    this.ecrire(garde.length > MAX_ENTREES ? garde.slice(garde.length - MAX_ENTREES) : garde);
  }

  // Questions a NE PAS reposer maintenant : cle -> instant de la derniere vue.
  aEviter(now: number = Date.now()): Map<string, number> {
    const out = new Map<string, number>();
    for (const [cle, t, ok] of this.lire()) {
      const delai = (ok ? RETOUR_REUSSIE_JOURS : RETOUR_RATEE_JOURS) * JOUR;
      if (now - t < delai) out.set(cle, t);
    }
    return out;
  }
}
